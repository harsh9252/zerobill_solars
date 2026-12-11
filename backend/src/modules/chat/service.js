import { query, queryOne, withTransaction } from '../../config/db.js';
import { badRequest, notFound, forbidden } from '../../utils/response.js';
import { relPath } from '../../middlewares/upload.js';
import { notify } from '../../services/notify.js';

const NOTIFY_COOLDOWN_MINUTES = 5;

async function safeNotify(fn) {
  try {
    await fn();
  } catch (err) {
    console.error('[chat.notify]', err.message);
  }
}

async function isAdminWithProjectReadPerm(userId) {
  const row = await queryOne(
    `SELECT 1 FROM user_roles ur
     JOIN roles r ON ur.role_id = r.id
     LEFT JOIN role_permissions rp ON r.id = rp.role_id
     LEFT JOIN permissions p ON rp.permission_id = p.id
     WHERE ur.user_id = ? AND r.is_admin = 1 AND (r.code = 'super_admin' OR p.code = 'projects.manage')
     LIMIT 1`,
    [userId]
  );
  return Boolean(row);
}

async function getThreadContext(threadId) {
  return queryOne(
    `SELECT ct.*,
            v.user_id AS vendor_user_id, v.company_name AS vendor_company_name, v.initials AS vendor_initials,
            v.city AS vendor_city, v.state AS vendor_state, v.logo_path AS vendor_logo_path,
            cu.full_name AS customer_name, cu.avatar_path AS customer_avatar_path,
            p.project_code, p.title AS project_title, p.status AS project_status, p.capacity_kw,
            p.property_type, p.system_type, p.total_amount, p.panel_brand, p.inverter_brand,
            p.cable_brand, p.warranty_years, p.install_weeks,
            b.subsidy_estimate, b.emi_available
     FROM chat_threads ct
     JOIN vendors v ON ct.vendor_id = v.id
     JOIN users cu ON ct.customer_id = cu.id
     LEFT JOIN projects p ON ct.project_id = p.id
     LEFT JOIN bids b ON ct.bid_id = b.id
     WHERE ct.id = ?
     LIMIT 1`,
    [threadId]
  );
}

function formatThreadRow(row, viewerUserId, viewerRole, lastMsg, unreadCount) {
  const isVendorViewer = viewerRole === 'vendor' || (viewerRole !== 'customer' && row.vendor_user_id === viewerUserId);
  const partnerName = isVendorViewer ? row.customer_name || 'Customer' : row.vendor_company_name || 'Vendor';
  const partnerInitials = isVendorViewer
    ? (row.customer_name || 'CU')
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'CU'
    : row.vendor_initials || (row.vendor_company_name || 'ZB').slice(0, 2).toUpperCase();

  let statusCategory = 'awaiting';
  if (row.project_id) {
    statusCategory = row.project_status === 'completed' ? 'completed' : 'ongoing';
  }

  return {
    id: row.id,
    projectId: row.project_id || null,
    projectCode: row.project_code || null,
    requirementId: row.requirement_id || null,
    bidId: row.bid_id || null,
    projectTitle: row.project_title || 'Solar Project',
    projectStatus: row.project_status || null,
    statusCategory,
    capacityKw: row.capacity_kw !== null && row.capacity_kw !== undefined ? Number(row.capacity_kw) : null,
    propertyType: row.property_type || null,
    systemType: row.system_type || null,
    totalAmount: row.total_amount !== null && row.total_amount !== undefined ? Number(row.total_amount) : null,
    subsidyEstimate:
      row.subsidy_estimate !== null && row.subsidy_estimate !== undefined ? Number(row.subsidy_estimate) : null,
    panelBrand: row.panel_brand || null,
    inverterBrand: row.inverter_brand || null,
    cableBrand: row.cable_brand || null,
    warrantyYears: row.warranty_years !== null && row.warranty_years !== undefined ? Number(row.warranty_years) : null,
    installWeeks: row.install_weeks !== null && row.install_weeks !== undefined ? Number(row.install_weeks) : null,
    emiAvailable: Boolean(row.emi_available),
    customer: {
      id: row.customer_id,
      name: row.customer_name || 'Customer',
      avatarPath: row.customer_avatar_path || null,
    },
    vendor: {
      id: row.vendor_id,
      userId: row.vendor_user_id,
      companyName: row.vendor_company_name || 'Vendor',
      initials: row.vendor_initials || 'ZB',
      logoPath: row.vendor_logo_path || null,
      city: row.vendor_city || null,
      state: row.vendor_state || null,
    },
    partner: {
      name: partnerName,
      initials: partnerInitials,
      avatarPath: isVendorViewer ? row.customer_avatar_path || null : row.vendor_logo_path || null,
      city: isVendorViewer ? null : row.vendor_city || null,
      state: isVendorViewer ? null : row.vendor_state || null,
    },
    lastMessage: lastMsg
      ? {
          id: lastMsg.id,
          senderId: lastMsg.sender_id,
          isMine: lastMsg.sender_id === viewerUserId,
          body: lastMsg.body,
          hasAttachment: Boolean(lastMsg.attachment_name),
          attachmentName: lastMsg.attachment_name || null,
          createdAt: lastMsg.created_at,
        }
      : null,
    lastMessageAt: row.last_message_at || row.created_at,
    unreadCount: Number(unreadCount || 0),
    createdAt: row.created_at,
  };
}

export async function listMyThreads(user, { status = 'all', search } = {}) {
  let where;
  const params = [];

  if (user.activeRole === 'vendor') {
    const vendor = await queryOne('SELECT id FROM vendors WHERE user_id = ? LIMIT 1', [user.id]);
    if (!vendor) throw forbidden('Vendor profile not found');
    where = 'ct.vendor_id = ?';
    params.push(vendor.id);
  } else if (user.activeRole === 'customer') {
    where = 'ct.customer_id = ?';
    params.push(user.id);
  } else {
    where = '(ct.customer_id = ? OR v.user_id = ?)';
    params.push(user.id, user.id);
  }

  // Only project threads (pre-finalization stays in bid_info_requests)
  where += ' AND ct.project_id IS NOT NULL';

  if (status === 'completed') {
    where += " AND p.status = 'completed'";
  } else if (status === 'ongoing') {
    where += " AND p.status != 'completed'";
  } else if (status === 'awaiting') {
    where += ' AND ct.project_id IS NULL';
  }

  if (search) {
    const like = `%${search.trim()}%`;
    where += ' AND (p.title LIKE ? OR p.project_code LIKE ? OR v.company_name LIKE ? OR cu.full_name LIKE ?)';
    params.push(like, like, like, like);
  }

  const rows = await query(
    `SELECT ct.*,
            v.user_id AS vendor_user_id, v.company_name AS vendor_company_name, v.initials AS vendor_initials,
            v.city AS vendor_city, v.state AS vendor_state, v.logo_path AS vendor_logo_path,
            cu.full_name AS customer_name, cu.avatar_path AS customer_avatar_path,
            p.project_code, p.title AS project_title, p.status AS project_status, p.capacity_kw,
            p.property_type, p.system_type, p.total_amount, p.panel_brand, p.inverter_brand,
            p.cable_brand, p.warranty_years, p.install_weeks,
            b.subsidy_estimate, b.emi_available,
            COALESCE(crs.last_read_message_id, 0) AS my_last_read_id,
            (SELECT COUNT(*)
             FROM chat_messages cm
             WHERE cm.thread_id = ct.id
               AND cm.id > COALESCE(crs.last_read_message_id, 0)
               AND cm.sender_id != ?) AS unread_count
     FROM chat_threads ct
     JOIN vendors v ON ct.vendor_id = v.id
     JOIN users cu ON ct.customer_id = cu.id
     LEFT JOIN projects p ON ct.project_id = p.id
     LEFT JOIN bids b ON ct.bid_id = b.id
     LEFT JOIN chat_read_state crs ON crs.thread_id = ct.id AND crs.user_id = ?
     WHERE ${where}
     ORDER BY COALESCE(ct.last_message_at, ct.created_at) DESC, ct.id DESC`,
    [user.id, user.id, ...params]
  );

  if (rows.length === 0) return [];

  const threadIds = rows.map((r) => r.id);
  const lastMsgs = await query(
    `SELECT cm.*,
            (SELECT ca.original_name FROM chat_attachments ca WHERE ca.message_id = cm.id ORDER BY ca.id ASC LIMIT 1) AS attachment_name
     FROM chat_messages cm
     INNER JOIN (
       SELECT thread_id, MAX(id) AS max_id
       FROM chat_messages
       WHERE thread_id IN (${threadIds.map(() => '?').join(',')})
       GROUP BY thread_id
     ) latest ON latest.max_id = cm.id`,
    threadIds
  );

  const lastMsgMap = {};
  for (const m of lastMsgs) {
    lastMsgMap[m.thread_id] = m;
  }

  return rows.map((r) => formatThreadRow(r, user.id, user.activeRole, lastMsgMap[r.id] || null, r.unread_count));
}

async function loadMessagesForThread(thread, viewerUserId, { after, limit = 50 } = {}) {
  let where = 'cm.thread_id = ?';
  const params = [thread.id];

  if (after !== undefined && after !== null) {
    where += ' AND cm.id > ?';
    params.push(Number(after));
  }

  const rows = await query(
    `SELECT cm.*, u.full_name AS sender_name
     FROM chat_messages cm
     JOIN users u ON cm.sender_id = u.id
     WHERE ${where}
     ORDER BY cm.id ASC
     LIMIT ?`,
    [...params, Number(limit)]
  );

  let attachmentsByMsg = {};
  if (rows.length > 0) {
    const msgIds = rows.map((r) => r.id);
    const atts = await query(
      `SELECT * FROM chat_attachments WHERE message_id IN (${msgIds.map(() => '?').join(',')}) ORDER BY id ASC`,
      msgIds
    );
    for (const a of atts) {
      if (!attachmentsByMsg[a.message_id]) attachmentsByMsg[a.message_id] = [];
      attachmentsByMsg[a.message_id].push({
        id: a.id,
        filePath: a.file_path,
        originalName: a.original_name,
        mimeType: a.mime_type,
        sizeBytes: a.size_bytes !== null && a.size_bytes !== undefined ? Number(a.size_bytes) : null,
      });
    }
  }

  return rows.map((m) => {
    const senderRole =
      m.sender_id === thread.customer_id
        ? 'customer'
        : m.sender_id === thread.vendor_user_id
          ? 'vendor'
          : 'user';
    return {
      id: m.id,
      threadId: m.thread_id,
      senderId: m.sender_id,
      senderName:
        m.sender_name || (senderRole === 'vendor' ? thread.vendor_company_name : thread.customer_name) || 'User',
      senderRole,
      isMine: m.sender_id === viewerUserId,
      body: m.body,
      attachments: attachmentsByMsg[m.id] || [],
      createdAt: m.created_at,
    };
  });
}

export async function getThreadMessages(user, threadId, { after, limit = 50 } = {}) {
  const thread = await getThreadContext(threadId);
  if (!thread) throw notFound('Chat thread not found');

  const isParticipant = thread.customer_id === user.id || thread.vendor_user_id === user.id;
  let isAdminReadOnly = false;
  if (!isParticipant) {
    isAdminReadOnly = await isAdminWithProjectReadPerm(user.id);
    if (!isAdminReadOnly) {
      throw forbidden('You do not have access to this chat thread');
    }
  }

  const messages = await loadMessagesForThread(thread, user.id, { after, limit });
  const readStates = await query('SELECT user_id, last_read_message_id FROM chat_read_state WHERE thread_id = ?', [
    thread.id,
  ]);

  return {
    thread: formatThreadRow(thread, user.id, user.activeRole, null, 0),
    readOnly: isAdminReadOnly && !isParticipant,
    readStates: readStates.map((rs) => ({
      userId: rs.user_id,
      lastReadMessageId: Number(rs.last_read_message_id || 0),
    })),
    messages,
  };
}

export async function getAdminProjectChat(codeOrId, adminUser) {
  const s = String(codeOrId).trim();
  const isNum = /^\d+$/.test(s);
  const project = await queryOne(
    `SELECT id, project_code FROM projects WHERE ${isNum ? '(project_code = ? OR id = ?)' : 'project_code = ?'} LIMIT 1`,
    isNum ? [s, Number(s)] : [s]
  );
  if (!project) throw notFound('Project not found');

  const threadRow = await queryOne('SELECT id FROM chat_threads WHERE project_id = ? LIMIT 1', [project.id]);
  if (!threadRow) {
    return { thread: null, readOnly: true, readStates: [], messages: [] };
  }
  return getThreadMessages(adminUser, threadRow.id, { limit: 100 });
}

export async function sendThreadMessage(user, threadId, data = {}, uploadedFiles = []) {
  const textBody = (data.body ?? data.message ?? '').trim();
  if (!textBody && uploadedFiles.length === 0) {
    throw badRequest('Message text or attachment is required');
  }

  const thread = await getThreadContext(threadId);
  if (!thread) throw notFound('Chat thread not found');

  const isCustomer = thread.customer_id === user.id;
  const isVendor = thread.vendor_user_id === user.id;
  if (!isCustomer && !isVendor) {
    throw forbidden('Only chat participants can send messages');
  }

  const createdMsg = await withTransaction(async (conn) => {
    const [ins] = await conn.query(
      `INSERT INTO chat_messages (thread_id, sender_id, body)
       VALUES (?, ?, ?)`,
      [thread.id, user.id, textBody || null]
    );
    const messageId = ins.insertId;

    const savedAttachments = [];
    for (const file of uploadedFiles) {
      const filePath = relPath(file);
      const [attIns] = await conn.query(
        `INSERT INTO chat_attachments (message_id, file_path, original_name, mime_type, size_bytes)
         VALUES (?, ?, ?, ?, ?)`,
        [messageId, filePath, file.originalname, file.mimetype, file.size ?? null]
      );
      savedAttachments.push({
        id: attIns.insertId,
        filePath,
        originalName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size ?? null,
      });
    }

    await conn.query('UPDATE chat_threads SET last_message_at = NOW() WHERE id = ?', [thread.id]);
    await conn.query(
      `INSERT INTO chat_read_state (thread_id, user_id, last_read_message_id)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE last_read_message_id = GREATEST(last_read_message_id, VALUES(last_read_message_id))`,
      [thread.id, user.id, messageId]
    );

    const [[row]] = await conn.query(
      `SELECT cm.*, u.full_name AS sender_name
       FROM chat_messages cm
       JOIN users u ON cm.sender_id = u.id
       WHERE cm.id = ?`,
      [messageId]
    );

    return {
      id: row.id,
      threadId: row.thread_id,
      senderId: row.sender_id,
      senderName:
        row.sender_name || (isVendor ? thread.vendor_company_name : thread.customer_name) || 'User',
      senderRole: isVendor ? 'vendor' : 'customer',
      isMine: true,
      body: row.body,
      attachments: savedAttachments,
      createdAt: row.created_at,
    };
  });

  // Notify other participant, rate-limited to max 1 notification per thread per 5 minutes
  const recipientUserId = isCustomer ? thread.vendor_user_id : thread.customer_id;
  if (recipientUserId && recipientUserId !== user.id) {
    await safeNotify(async () => {
      const recent = await queryOne(
        `SELECT id FROM notifications
         WHERE user_id = ?
           AND template_key = 'chat.new_message'
           AND CAST(JSON_UNQUOTE(JSON_EXTRACT(data, '$.threadId')) AS UNSIGNED) = ?
           AND created_at > DATE_SUB(NOW(), INTERVAL ? MINUTE)
         LIMIT 1`,
        [recipientUserId, thread.id, NOTIFY_COOLDOWN_MINUTES]
      );
      if (recent) return;

      const senderLabel = isVendor ? thread.vendor_company_name : thread.customer_name || 'Customer';
      const preview = textBody
        ? textBody.slice(0, 80)
        : `Sent ${uploadedFiles.length} attachment${uploadedFiles.length > 1 ? 's' : ''}`;

      await notify({
        userId: recipientUserId,
        templateKey: 'chat.new_message',
        channels: ['in_app'],
        substitutions: {
          projectCode: thread.project_code || `Thread #${thread.id}`,
          senderName: senderLabel,
          preview,
        },
        data: {
          threadId: thread.id,
          projectId: thread.project_id,
          projectCode: thread.project_code,
          messageId: createdMsg.id,
        },
      });
    });
  }

  return createdMsg;
}

export async function markThreadRead(user, threadId, lastReadMessageId) {
  const thread = await getThreadContext(threadId);
  if (!thread) throw notFound('Chat thread not found');

  const isParticipant = thread.customer_id === user.id || thread.vendor_user_id === user.id;
  if (!isParticipant) {
    throw forbidden('Only chat participants can mark messages as read');
  }

  let targetId = lastReadMessageId;
  if (targetId === undefined || targetId === null) {
    const latest = await queryOne('SELECT COALESCE(MAX(id), 0) AS max_id FROM chat_messages WHERE thread_id = ?', [
      thread.id,
    ]);
    targetId = Number(latest?.max_id || 0);
  }

  await query(
    `INSERT INTO chat_read_state (thread_id, user_id, last_read_message_id)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE last_read_message_id = GREATEST(last_read_message_id, VALUES(last_read_message_id))`,
    [thread.id, user.id, targetId]
  );

  return {
    threadId: thread.id,
    lastReadMessageId: Number(targetId),
    unreadCount: 0,
  };
}
