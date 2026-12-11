import { query, queryOne, withTransaction } from '../../config/db.js';
import { badRequest, notFound, forbidden, conflict } from '../../utils/response.js';
import { relPath } from '../../middlewares/upload.js';
import { getNumber } from '../../services/settings.js';
import { notify } from '../../services/notify.js';

const round2 = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;

function maskPersonName(name) {
  const s = String(name || '').trim();
  if (!s) return 'Customer';
  if (s.length <= 2) return `${s.charAt(0)}***`;
  return `${s.charAt(0)}${'*'.repeat(Math.min(5, s.length - 2))}${s.charAt(s.length - 1)}`;
}

function projectWhereByCodeOrId(codeOrId, alias = 'p') {
  const s = String(codeOrId).trim();
  if (/^\d+$/.test(s)) {
    return { clause: `(${alias}.project_code = ? OR ${alias}.id = ?)`, params: [s, Number(s)] };
  }
  return { clause: `${alias}.project_code = ?`, params: [s] };
}

async function safeNotify(fn) {
  try {
    await fn();
  } catch (err) {
    console.error('[reviews.notify]', err.message);
  }
}

/**
 * Recompute vendor rating average, count, completed count, and ranking score inside an open transaction.
 */
export async function recomputeVendorPerformance(conn, vendorId) {
  const [[revAgg]] = await conn.query(
    `SELECT COUNT(*) AS cnt, COALESCE(AVG(rating_overall), 0) AS avg_rating
     FROM reviews
     WHERE vendor_id = ?`,
    [vendorId]
  );

  const [[projAgg]] = await conn.query(
    `SELECT
       SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_cnt,
       SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_cnt
     FROM projects
     WHERE vendor_id = ?`,
    [vendorId]
  );

  const [[vendorRow]] = await conn.query(
    'SELECT rating_avg, rating_count, projects_completed FROM vendors WHERE id = ? FOR UPDATE',
    [vendorId]
  );

  const reviewCount = Number(revAgg?.cnt || 0);
  const avgRating = reviewCount > 0 ? round2(Number(revAgg.avg_rating || 0)) : 0;
  const completedProjects = Number(projAgg?.completed_cnt || 0);
  const cancelledProjects = Number(projAgg?.cancelled_cnt || 0);

  // Sync vendors summary fields if real reviews exist (or keep seeded count if 0 real reviews and seed > 0? Wait: update accurately when reviews > 0)
  const nextCompleted = Math.max(completedProjects, Number(vendorRow?.projects_completed || 0));
  if (reviewCount > 0) {
    await conn.query(
      'UPDATE vendors SET rating_avg = ?, rating_count = ?, projects_completed = ? WHERE id = ?',
      [avgRating, reviewCount, nextCompleted, vendorId]
    );
  } else {
    await conn.query(
      'UPDATE vendors SET projects_completed = ? WHERE id = ?',
      [nextCompleted, vendorId]
    );
  }

  // Ranking score (0..100): 60% rating quality + 30% completed volume + 10% review volume - cancellation penalty
  const ratingScore = (avgRating / 5) * 60;
  const completionScore = Math.min(completedProjects, 20) * 1.5;
  const volumeScore = Math.min(reviewCount, 20) * 0.5;
  const penalty = cancelledProjects * 5;
  const rankingScore = round2(Math.max(0, Math.min(100, ratingScore + completionScore + volumeScore - penalty)));

  await conn.query(
    `INSERT INTO vendor_performance (vendor_id, ranking_score, rating_avg, rating_count, completed_projects, cancelled_projects)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       ranking_score = VALUES(ranking_score),
       rating_avg = VALUES(rating_avg),
       rating_count = VALUES(rating_count),
       completed_projects = VALUES(completed_projects),
       cancelled_projects = VALUES(cancelled_projects),
       updated_at = NOW()`,
    [vendorId, rankingScore, avgRating, reviewCount, completedProjects, cancelledProjects]
  );

  return {
    vendorId,
    ratingAvg: avgRating,
    ratingCount: reviewCount,
    completedProjects,
    cancelledProjects,
    rankingScore,
  };
}

async function formatReviewList(rows, { maskCustomer = false } = {}) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(',');

  const [photos, replies] = await Promise.all([
    query(`SELECT id, review_id, file_path FROM review_photos WHERE review_id IN (${placeholders}) ORDER BY id ASC`, ids),
    query(
      `SELECT rr.*, v.company_name AS vendor_name
       FROM review_replies rr
       JOIN vendors v ON rr.vendor_id = v.id
       WHERE rr.review_id IN (${placeholders})`,
      ids
    ),
  ]);

  const photosByRev = {};
  for (const p of photos) {
    if (!photosByRev[p.review_id]) photosByRev[p.review_id] = [];
    photosByRev[p.review_id].push({ id: p.id, filePath: p.file_path });
  }

  const replyByRev = {};
  for (const rep of replies) {
    replyByRev[rep.review_id] = {
      id: rep.id,
      vendorId: rep.vendor_id,
      vendorName: rep.vendor_name,
      reply: rep.reply,
      createdAt: rep.created_at,
    };
  }

  return rows.map((r) => {
    const canEdit = Boolean(r.editable_until && new Date(r.editable_until) >= new Date());
    const fullName = r.customer_name || 'Customer';
    return {
      id: r.id,
      projectId: r.project_id,
      projectCode: r.project_code || null,
      projectTitle: r.project_title || null,
      customerId: r.customer_id,
      customerName: maskCustomer ? maskPersonName(fullName) : fullName,
      vendorId: r.vendor_id,
      vendorName: r.vendor_name || null,
      overall: Number(r.rating_overall),
      vendorRating: r.rating_vendor !== null && r.rating_vendor !== undefined ? Number(r.rating_vendor) : Number(r.rating_overall),
      installationQuality: r.rating_quality !== null && r.rating_quality !== undefined ? Number(r.rating_quality) : null,
      professionalism: r.rating_professionalism !== null && r.rating_professionalism !== undefined ? Number(r.rating_professionalism) : null,
      timeline: r.rating_timeline !== null && r.rating_timeline !== undefined ? Number(r.rating_timeline) : null,
      platformRating: r.rating_platform !== null && r.rating_platform !== undefined ? Number(r.rating_platform) : null,
      comment: r.feedback || '',
      feedback: r.feedback || '',
      photos: photosByRev[r.id] || [],
      reply: replyByRev[r.id] || null,
      editableUntil: r.editable_until,
      canEdit,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  });
}

async function getFormattedReviewById(reviewId, opts = {}) {
  const row = await queryOne(
    `SELECT rev.*, p.project_code, p.title AS project_title,
            u.full_name AS customer_name, v.company_name AS vendor_name
     FROM reviews rev
     JOIN projects p ON rev.project_id = p.id
     JOIN users u ON rev.customer_id = u.id
     JOIN vendors v ON rev.vendor_id = v.id
     WHERE rev.id = ?
     LIMIT 1`,
    [reviewId]
  );
  if (!row) return null;
  const list = await formatReviewList([row], opts);
  return list[0] || null;
}

export async function createReview(customerId, data, uploadedPhotos = []) {
  const editWindowDays = await getNumber('review_edit_window_days', 7);
  const editableUntil = new Date(Date.now() + Math.max(0, editWindowDays) * 86400 * 1000);

  const overall = Number(data.overall ?? data.ratingOverall ?? data.vendorRating);
  const vendorRating = Number(data.vendorRating ?? overall);
  const quality = data.installationQuality ?? data.ratingQuality ?? null;
  const professionalism = data.professionalism ?? data.ratingProfessionalism ?? null;
  const timeline = data.timeline ?? data.ratingTimeline ?? null;
  const platformRating = data.platformRating ?? data.ratingPlatform ?? null;
  const comment = (data.comment ?? data.feedback ?? '').trim() || null;

  const out = await withTransaction(async (conn) => {
    const selector = data.projectCode || data.projectId;
    const { clause, params } = projectWhereByCodeOrId(selector, 'p');
    const [[project]] = await conn.query(
      `SELECT p.*, v.user_id AS vendor_user_id, v.company_name AS vendor_name
       FROM projects p
       JOIN vendors v ON p.vendor_id = v.id
       WHERE ${clause}
       FOR UPDATE`,
      params
    );

    if (!project) throw notFound('Project not found');
    if (project.customer_id !== customerId) throw forbidden('You do not have access to review this project');

    // Review only after completion -> 409 Conflict
    if (project.status !== 'completed') {
      throw conflict('Reviews can only be submitted after the project is completed');
    }

    const [[existing]] = await conn.query('SELECT id FROM reviews WHERE project_id = ? LIMIT 1 FOR UPDATE', [
      project.id,
    ]);
    if (existing) {
      throw conflict('You have already submitted a review for this project');
    }

    const [ins] = await conn.query(
      `INSERT INTO reviews (
        project_id, customer_id, vendor_id,
        rating_overall, rating_vendor, rating_platform, rating_quality, rating_professionalism, rating_timeline,
        feedback, editable_until
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))`,
      [
        project.id,
        customerId,
        project.vendor_id,
        overall,
        vendorRating,
        platformRating,
        quality,
        professionalism,
        timeline,
        comment,
        Math.max(0, editWindowDays),
      ]
    );
    const reviewId = ins.insertId;

    for (const file of uploadedPhotos || []) {
      await conn.query('INSERT INTO review_photos (review_id, file_path) VALUES (?, ?)', [reviewId, relPath(file)]);
    }

    const perf = await recomputeVendorPerformance(conn, project.vendor_id);

    return {
      reviewId,
      projectId: project.id,
      projectCode: project.project_code,
      title: project.title,
      vendorUserId: project.vendor_user_id,
      overall,
      perf,
    };
  });

  await safeNotify(() =>
    notify({
      userId: out.vendorUserId,
      templateKey: 'review.submitted',
      channels: ['in_app'],
      substitutions: {
        rating: String(out.overall),
        projectCode: out.projectCode,
        title: out.title,
      },
      data: { reviewId: out.reviewId, projectId: out.projectId, projectCode: out.projectCode },
    })
  );

  const review = await getFormattedReviewById(out.reviewId);
  return {
    ...review,
    vendorPerformance: out.perf,
  };
}

export async function updateReview(customerId, reviewId, data, uploadedPhotos = []) {
  const editWindowDays = await getNumber('review_edit_window_days', 7);
  const out = await withTransaction(async (conn) => {
    const [[existing]] = await conn.query(
      `SELECT *,
              (editable_until IS NULL OR editable_until < NOW()) AS window_expired,
              TIMESTAMPDIFF(SECOND, created_at, NOW()) AS age_seconds
       FROM reviews
       WHERE id = ? FOR UPDATE`,
      [reviewId]
    );
    if (!existing) throw notFound('Review not found');
    if (existing.customer_id !== customerId) throw forbidden('You do not own this review');

    const maxAgeSeconds = Math.max(0, editWindowDays) * 86400;
    if (existing.window_expired || Number(existing.age_seconds || 0) > maxAgeSeconds) {
      throw forbidden('Review edit window has expired');
    }

    const overall = data.overall ?? data.ratingOverall ?? existing.rating_overall;
    const vendorRating = data.vendorRating ?? existing.rating_vendor ?? overall;
    const quality = data.installationQuality ?? data.ratingQuality ?? existing.rating_quality;
    const professionalism = data.professionalism ?? data.ratingProfessionalism ?? existing.rating_professionalism;
    const timeline = data.timeline ?? data.ratingTimeline ?? existing.rating_timeline;
    const platformRating = data.platformRating ?? data.ratingPlatform ?? existing.rating_platform;
    const comment =
      data.comment !== undefined
        ? data.comment.trim() || null
        : data.feedback !== undefined
          ? data.feedback.trim() || null
          : existing.feedback;

    await conn.query(
      `UPDATE reviews
       SET rating_overall = ?,
           rating_vendor = ?,
           rating_platform = ?,
           rating_quality = ?,
           rating_professionalism = ?,
           rating_timeline = ?,
           feedback = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [overall, vendorRating, platformRating, quality, professionalism, timeline, comment, reviewId]
    );

    if (Array.isArray(data.removePhotoIds) && data.removePhotoIds.length > 0) {
      const ph = data.removePhotoIds.map(() => '?').join(',');
      await conn.query(`DELETE FROM review_photos WHERE review_id = ? AND id IN (${ph})`, [
        reviewId,
        ...data.removePhotoIds,
      ]);
    }

    for (const file of uploadedPhotos || []) {
      await conn.query('INSERT INTO review_photos (review_id, file_path) VALUES (?, ?)', [reviewId, relPath(file)]);
    }

    const perf = await recomputeVendorPerformance(conn, existing.vendor_id);
    return { reviewId, perf };
  });

  const review = await getFormattedReviewById(out.reviewId);
  return {
    ...review,
    vendorPerformance: out.perf,
  };
}

export async function getVendorReviews(vendorId, { page = 1, limit = 20 } = {}) {
  const vendor = await queryOne(
    `SELECT v.id, v.company_name, v.rating_avg, v.rating_count, v.projects_completed,
            COALESCE(vp.ranking_score, 0) AS ranking_score,
            COALESCE(vp.rating_avg, v.rating_avg) AS perf_rating_avg,
            COALESCE(vp.rating_count, v.rating_count) AS perf_rating_count
     FROM vendors v
     LEFT JOIN vendor_performance vp ON vp.vendor_id = v.id
     WHERE v.id = ?
     LIMIT 1`,
    [vendorId]
  );
  if (!vendor) throw notFound('Vendor not found');

  const offset = (page - 1) * limit;
  const [countRow, rows, distRows, subAgg] = await Promise.all([
    queryOne('SELECT COUNT(*) AS total FROM reviews WHERE vendor_id = ?', [vendorId]),
    query(
      `SELECT rev.*, p.project_code, p.title AS project_title,
              u.full_name AS customer_name, v.company_name AS vendor_name
       FROM reviews rev
       JOIN projects p ON rev.project_id = p.id
       JOIN users u ON rev.customer_id = u.id
       JOIN vendors v ON rev.vendor_id = v.id
       WHERE rev.vendor_id = ?
       ORDER BY rev.created_at DESC, rev.id DESC
       LIMIT ? OFFSET ?`,
      [vendorId, limit, offset]
    ),
    query(
      `SELECT rating_overall AS stars, COUNT(*) AS cnt
       FROM reviews WHERE vendor_id = ?
       GROUP BY rating_overall`,
      [vendorId]
    ),
    queryOne(
      `SELECT
         AVG(rating_quality) AS avg_quality,
         AVG(rating_professionalism) AS avg_professionalism,
         AVG(rating_timeline) AS avg_timeline,
         AVG(rating_platform) AS avg_platform
       FROM reviews WHERE vendor_id = ?`,
      [vendorId]
    ),
  ]);

  const distMap = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const d of distRows) {
    if (distMap[d.stars] !== undefined) distMap[d.stars] = Number(d.cnt || 0);
  }
  const distTotal = Object.values(distMap).reduce((a, b) => a + b, 0);

  const items = await formatReviewList(rows, { maskCustomer: true });

  return {
    vendorId: Number(vendorId),
    companyName: vendor.company_name,
    ratingAvg: Number(vendor.rating_avg || 0),
    ratingCount: Number(vendor.rating_count || 0),
    rankingScore: Number(vendor.ranking_score || 0),
    completedProjects: Number(vendor.projects_completed || 0),
    subRatings: {
      installationQuality: subAgg?.avg_quality ? round2(subAgg.avg_quality) : null,
      professionalism: subAgg?.avg_professionalism ? round2(subAgg.avg_professionalism) : null,
      timeline: subAgg?.avg_timeline ? round2(subAgg.avg_timeline) : null,
      platformRating: subAgg?.avg_platform ? round2(subAgg.avg_platform) : null,
    },
    ratingDistribution: [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: distMap[stars],
      percent: distTotal > 0 ? Math.round((distMap[stars] / distTotal) * 100) : 0,
    })),
    reviews: items,
    total: Number(countRow?.total || 0),
  };
}

export async function getProjectReview(user, codeOrId) {
  const { clause, params } = projectWhereByCodeOrId(codeOrId, 'p');
  const project = await queryOne(
    `SELECT p.id, p.project_code, p.customer_id, p.status, v.user_id AS vendor_user_id
     FROM projects p
     JOIN vendors v ON p.vendor_id = v.id
     WHERE ${clause}
     LIMIT 1`,
    params
  );
  if (!project) throw notFound('Project not found');

  const isMember = project.customer_id === user.id || project.vendor_user_id === user.id;
  if (!isMember) {
    const isAdmin = await queryOne(
      `SELECT 1 FROM user_roles ur JOIN roles r ON ur.role_id = r.id WHERE ur.user_id = ? AND r.is_admin = 1 LIMIT 1`,
      [user.id]
    );
    if (!isAdmin) throw forbidden('You do not have access to this project review');
  }

  const row = await queryOne(
    `SELECT rev.*, p.project_code, p.title AS project_title,
            u.full_name AS customer_name, v.company_name AS vendor_name
     FROM reviews rev
     JOIN projects p ON rev.project_id = p.id
     JOIN users u ON rev.customer_id = u.id
     JOIN vendors v ON rev.vendor_id = v.id
     WHERE rev.project_id = ?
     LIMIT 1`,
    [project.id]
  );

  const formatted = row ? (await formatReviewList([row], { maskCustomer: false }))[0] : null;
  return {
    projectCode: project.project_code,
    projectStatus: project.status,
    canReview: project.customer_id === user.id && project.status === 'completed' && !formatted,
    review: formatted,
  };
}

export async function listCustomerReviews(customerId) {
  const rows = await query(
    `SELECT rev.*, p.project_code, p.title AS project_title,
            u.full_name AS customer_name, v.company_name AS vendor_name
     FROM reviews rev
     JOIN projects p ON rev.project_id = p.id
     JOIN users u ON rev.customer_id = u.id
     JOIN vendors v ON rev.vendor_id = v.id
     WHERE rev.customer_id = ?
     ORDER BY rev.created_at DESC`,
    [customerId]
  );
  const items = await formatReviewList(rows, { maskCustomer: false });
  return { items, total: items.length };
}

export async function replyToReview(vendorId, reviewId, { reply }) {
  const out = await withTransaction(async (conn) => {
    const [[rev]] = await conn.query(
      `SELECT rev.*, p.project_code, v.company_name AS vendor_name
       FROM reviews rev
       JOIN projects p ON rev.project_id = p.id
       JOIN vendors v ON rev.vendor_id = v.id
       WHERE rev.id = ?
       FOR UPDATE`,
      [reviewId]
    );
    if (!rev) throw notFound('Review not found');
    if (rev.vendor_id !== vendorId) throw forbidden('You can only reply to reviews on your own projects');

    const [[existingReply]] = await conn.query('SELECT id FROM review_replies WHERE review_id = ? LIMIT 1 FOR UPDATE', [
      reviewId,
    ]);
    if (existingReply) {
      throw conflict('You have already replied to this review');
    }

    await conn.query('INSERT INTO review_replies (review_id, vendor_id, reply) VALUES (?, ?, ?)', [
      reviewId,
      vendorId,
      reply,
    ]);

    return {
      reviewId,
      customerId: rev.customer_id,
      projectCode: rev.project_code,
      vendorName: rev.vendor_name,
    };
  });

  await safeNotify(() =>
    notify({
      userId: out.customerId,
      templateKey: 'review.reply',
      channels: ['in_app'],
      substitutions: {
        vendorName: out.vendorName,
        projectCode: out.projectCode,
      },
      data: { reviewId: out.reviewId, projectCode: out.projectCode },
    })
  );

  return getFormattedReviewById(reviewId);
}
