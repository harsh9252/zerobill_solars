import { query, queryOne, withTransaction } from '../../config/db.js';
import { badRequest, forbidden, notFound } from '../../utils/response.js';
import { relPath } from '../../middlewares/upload.js';
import { getNumber } from '../../services/settings.js';
import { notify } from '../../services/notify.js';

function parseJson(val, fallback = []) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function relativeTimeLabel(ts) {
  if (!ts) return 'Recent';
  const diffMs = Date.now() - new Date(ts).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 60000) return 'Just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} Hours Ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return '1 Day Ago';
  return `${days} Days Ago`;
}

function formatDateLabel(ts) {
  if (!ts) return '—';
  try {
    return new Date(ts).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return '—';
  }
}

function formatLakhLabel(amount) {
  const n = Number(amount || 0);
  if (!Number.isFinite(n) || n <= 0) return '₹0';
  if (n >= 100000) return `${parseFloat((n / 100000).toFixed(2))} Lakh`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

function formatInrShort(amount) {
  const n = Number(amount || 0);
  if (!Number.isFinite(n) || n <= 0) return '₹0';
  if (n >= 100000) return `₹${(n / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

function maskName(name) {
  const trimmed = String(name || 'Vendor').trim();
  if (trimmed.length <= 2) return `${trimmed[0] || 'V'}*`;
  return `${trimmed[0]}${'*'.repeat(Math.min(5, trimmed.length - 2))}${trimmed[trimmed.length - 1]}`;
}

export async function ensureBusiness(vendor) {
  const existing = await queryOne('SELECT * FROM b2b_businesses WHERE vendor_id = ?', [vendor.id]);
  if (existing) return existing;

  const category = ['manufacturer', 'distributor', 'dealer', 'epc'].includes(vendor.vendor_type)
    ? vendor.vendor_type
    : 'dealer';

  const res = await query(
    `INSERT INTO b2b_businesses (vendor_id, category, registration_number, status, verified_at)
     VALUES (?, ?, ?, 'approved', NOW())`,
    [vendor.id, category, vendor.gst_number || null]
  );
  return queryOne('SELECT * FROM b2b_businesses WHERE id = ?', [res.insertId]);
}

export async function getB2bProfileService(vendor) {
  const business = await ensureBusiness(vendor);
  return {
    businessId: business.id,
    vendorId: vendor.id,
    category: business.category,
    companyName: vendor.company_name || 'Vendor Account',
    initials: vendor.initials || (vendor.company_name || 'ZB').slice(0, 2).toUpperCase(),
    logoPath: vendor.logo_path || null,
    rating: Number(vendor.rating_avg || 0),
    reviews: Number(vendor.rating_count || 0),
    experienceYears: Number(vendor.experience_years || 0),
    city: vendor.city || '',
    state: vendor.state || '',
  };
}

export async function listListingsService(vendor, { tab = 'all', type, limit = 50 }) {
  const business = await ensureBusiness(vendor);

  let where = 'l.removed_at IS NULL AND l.expires_at > NOW()';
  const params = [];

  if (tab === 'mine') {
    where += ' AND l.business_id = ?';
    params.push(business.id);
  }
  if (type) {
    where += ' AND l.listing_type = ?';
    params.push(type);
  }

  const rows = await query(
    `SELECT l.*, v.company_name, v.logo_path
     FROM b2b_listings l
     JOIN b2b_businesses b ON l.business_id = b.id
     JOIN vendors v ON b.vendor_id = v.id
     WHERE ${where}
     ORDER BY l.created_at DESC
     LIMIT ?`,
    [...params, Number(limit)]
  );

  const counts = await queryOne(
    `SELECT
       COUNT(*) AS totalAll,
       SUM(CASE WHEN business_id = ? THEN 1 ELSE 0 END) AS totalMine
     FROM b2b_listings
     WHERE removed_at IS NULL AND expires_at > NOW()`,
    [business.id]
  );

  return {
    items: rows.map((r) => ({
      id: r.id,
      type: r.listing_type,
      mine: r.business_id === business.id,
      title: r.title,
      time: relativeTimeLabel(r.created_at),
      city: r.city || '',
      avatar: r.logo_path || '',
      posterName: r.company_name || 'Vendor',
      chips: parseJson(r.chips, []),
      desc: r.description || '',
      image: r.image_path || '',
      expiresAt: r.expires_at,
      createdAt: r.created_at,
    })),
    totalAll: Number(counts?.totalAll || 0),
    totalMine: Number(counts?.totalMine || 0),
  };
}

export async function createListingService(vendor, userId, body, file) {
  const business = await ensureBusiness(vendor);
  const expiryDays = await getNumber('listing_expiry_days', 7);
  const expiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000);

  let chips = [];
  if (Array.isArray(body.chips)) chips = body.chips;
  else if (typeof body.chips === 'string' && body.chips.trim()) {
    chips = parseJson(body.chips, body.chips.split(',').map((s) => s.trim()).filter(Boolean));
  }
  if (!chips.length) {
    chips = [body.listingType === 'available' ? 'Available Stock' : 'Requirement Wanted'];
  }

  const title = body.title?.trim() || `${body.listingType === 'available' ? 'Available' : 'Wanted'} in ${body.city}`;
  const imagePath = file ? relPath(file) : null;

  const res = await query(
    `INSERT INTO b2b_listings (business_id, posted_by, listing_type, title, chips, city, description, image_path, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [business.id, userId, body.listingType, title, JSON.stringify(chips), body.city, body.description || '', imagePath, expiresAt]
  );

  return { id: res.insertId, title };
}

export async function updateListingService(vendor, id, body, file) {
  const business = await ensureBusiness(vendor);
  const existing = await queryOne('SELECT * FROM b2b_listings WHERE id = ? AND removed_at IS NULL', [id]);
  if (!existing) throw notFound('Listing not found');
  if (existing.business_id !== business.id) throw forbidden('You can only edit your own listings');

  const updates = [];
  const params = [];
  if (body.listingType) { updates.push('listing_type = ?'); params.push(body.listingType); }
  if (body.title) { updates.push('title = ?'); params.push(body.title); }
  if (body.city) { updates.push('city = ?'); params.push(body.city); }
  if (body.description !== undefined) { updates.push('description = ?'); params.push(body.description); }
  if (body.chips !== undefined) {
    const chips = Array.isArray(body.chips) ? body.chips : parseJson(body.chips, []);
    updates.push('chips = ?');
    params.push(JSON.stringify(chips));
  }
  if (file) { updates.push('image_path = ?'); params.push(relPath(file)); }

  if (updates.length) {
    params.push(id);
    await query(`UPDATE b2b_listings SET ${updates.join(', ')} WHERE id = ?`, params);
  }
  return { id };
}

export async function deleteListingService(vendor, id) {
  const business = await ensureBusiness(vendor);
  const existing = await queryOne('SELECT * FROM b2b_listings WHERE id = ? AND removed_at IS NULL', [id]);
  if (!existing) throw notFound('Listing not found');
  if (existing.business_id !== business.id) throw forbidden('You can only delete your own listings');
  await query('UPDATE b2b_listings SET removed_at = NOW() WHERE id = ?', [id]);
  return { id };
}

export async function listRequirementsService(vendor, { scope = 'opportunities', limit = 50 }) {
  const business = await ensureBusiness(vendor);

  if (scope === 'mine') {
    const rows = await query(
      `SELECT r.*,
              o.id AS order_id, o.order_code, o.status AS order_status, o.payment_method, o.txn_id, o.completed_at, o.total_amount AS order_total,
              (SELECT COUNT(*) FROM b2b_bids bb WHERE bb.requirement_id = r.id AND bb.status != 'withdrawn') AS bidsCount,
              (SELECT MIN(bb.total_price) FROM b2b_bids bb WHERE bb.requirement_id = r.id AND bb.status != 'withdrawn') AS minBidPrice
       FROM b2b_requirements r
       LEFT JOIN b2b_orders o ON o.requirement_id = r.id
       WHERE r.business_id = ?
       ORDER BY r.created_at DESC
       LIMIT ?`,
      [business.id, Number(limit)]
    );

    const items = await Promise.all(rows.map(async (r) => {
      const parsedItems = parseJson(r.items, []);
      const bidders = await query(
        `SELECT v.company_name AS name, v.logo_path AS avatar
         FROM b2b_bids bb
         JOIN b2b_businesses b ON bb.business_id = b.id
         JOIN vendors v ON b.vendor_id = v.id
         WHERE bb.requirement_id = ? AND bb.status != 'withdrawn'
         LIMIT 2`,
        [r.id]
      );

      let uiStatus = 'awaiting';
      if (r.status === 'cancelled' || r.order_status === 'cancelled') uiStatus = 'cancelled';
      else if (r.order_id || r.status === 'finalized') uiStatus = 'completed';

      return {
        id: r.id,
        orderId: r.order_id || null,
        refId: r.order_code || `B2B-${String(r.id).padStart(5, '0')}`,
        status: uiStatus,
        rawStatus: r.status,
        title: r.title,
        specs: `${parsedItems.length} Unit • ${r.city || 'India'}`,
        category: r.category || r.property_type || 'Solar Equipment',
        propertyType: r.property_type || '',
        city: r.city || '',
        time: relativeTimeLabel(r.created_at),
        postedOn: formatDateLabel(r.created_at),
        completedOn: formatDateLabel(r.completed_at || r.created_at),
        cancelledOn: formatDateLabel(r.created_at),
        method: r.payment_method || 'platform',
        txnId: r.txn_id || '',
        price: r.order_total ? `₹${Number(r.order_total).toLocaleString('en-IN')}` : r.minBidPrice ? `₹${Number(r.minBidPrice).toLocaleString('en-IN')}` : '—',
        items: parsedItems.map((it) => `${it.product} (${it.qty})`),
        rawItems: parsedItems,
        bids: Number(r.bidsCount || 0),
        bidders,
      };
    }));

    return { items };
  }

  // scope === 'opportunities' (posted by other businesses)
  const rows = await query(
    `SELECT r.*,
            mb.id AS myBidId, mb.status AS myBidStatus, mb.total_price AS myBidPrice,
            (SELECT COUNT(*) FROM b2b_bids bb WHERE bb.requirement_id = r.id AND bb.status != 'withdrawn') AS bidsCount,
            EXISTS(SELECT 1 FROM b2b_saved_requirements sr WHERE sr.business_id = ? AND sr.requirement_id = r.id) AS isSaved
     FROM b2b_requirements r
     LEFT JOIN b2b_bids mb ON mb.requirement_id = r.id AND mb.business_id = ? AND mb.status != 'withdrawn'
     WHERE r.business_id != ? AND r.status IN ('open','finalized')
     ORDER BY r.created_at DESC
     LIMIT ?`,
    [business.id, business.id, business.id, Number(limit)]
  );

  const items = await Promise.all(rows.map(async (r) => {
    const parsedItems = parseJson(r.items, []);
    const bidders = await query(
      `SELECT v.company_name AS name, v.logo_path AS avatar
       FROM b2b_bids bb
       JOIN b2b_businesses b ON bb.business_id = b.id
       JOIN vendors v ON b.vendor_id = v.id
       WHERE bb.requirement_id = ? AND bb.status != 'withdrawn'
       LIMIT 2`,
      [r.id]
    );

    let uiStatus = 'new';
    if (r.myBidStatus === 'won') uiStatus = 'won';
    else if (r.myBidStatus === 'lost') uiStatus = 'lost';
    else if (r.myBidStatus === 'pending') uiStatus = 'pending';
    else if (r.status === 'finalized') return null; // unbid finalized requirements aren't open opportunities

    return {
      id: r.id,
      myBidId: r.myBidId || null,
      status: uiStatus,
      title: r.title,
      specs: `${parsedItems.length} Unit • ${r.city || 'India'}`,
      category: r.category || r.property_type || 'Solar Equipment',
      city: r.city || '',
      time: relativeTimeLabel(r.created_at),
      items: parsedItems.map((it) => `${it.product} (${it.qty})`),
      bids: Number(r.bidsCount || 0),
      bidders,
      yourBid: r.myBidPrice ? formatLakhLabel(r.myBidPrice) : undefined,
      amount: r.myBidPrice ? formatLakhLabel(r.myBidPrice) : undefined,
      isSaved: Boolean(r.isSaved),
    };
  }));

  return { items: items.filter(Boolean) };
}

export async function getRequirementDetailService(vendor, id) {
  const business = await ensureBusiness(vendor);
  const reqRow = await queryOne(
    `SELECT r.*, v.company_name AS poster_company, v.created_at AS poster_since, v.logo_path AS poster_avatar,
            v.city AS poster_city, v.state AS poster_state,
            EXISTS(SELECT 1 FROM b2b_saved_requirements sr WHERE sr.business_id = ? AND sr.requirement_id = r.id) AS isSaved
     FROM b2b_requirements r
     JOIN b2b_businesses b ON r.business_id = b.id
     JOIN vendors v ON b.vendor_id = v.id
     WHERE r.id = ?`,
    [business.id, id]
  );
  if (!reqRow) throw notFound('B2B requirement not found');

  const isOwner = reqRow.business_id === business.id;
  const parsedItems = parseJson(reqRow.items, []);
  const docs = parseJson(reqRow.docs, []);

  const myBidRow = !isOwner
    ? await queryOne(
        `SELECT * FROM b2b_bids WHERE requirement_id = ? AND business_id = ? AND status != 'withdrawn' LIMIT 1`,
        [id, business.id]
      )
    : null;

  const receivedBidsRows = isOwner
    ? await query(
        `SELECT bb.*, v.company_name AS vendorName, v.initials, v.rating_avg, v.rating_count,
                v.experience_years, v.city AS vendorCity, u.phone AS vendorPhone
         FROM b2b_bids bb
         JOIN b2b_businesses b ON bb.business_id = b.id
         JOIN vendors v ON b.vendor_id = v.id
         JOIN users u ON v.user_id = u.id
         WHERE bb.requirement_id = ? AND bb.status != 'withdrawn'
         ORDER BY bb.total_price ASC, bb.created_at ASC`,
        [id]
      )
    : [];

  const orderRow = await queryOne(
    `SELECT o.*, sv.company_name AS sellerName, sv.initials AS sellerInitials, sv.rating_avg AS sellerRating,
            sv.rating_count AS sellerReviews, sv.experience_years AS sellerExp, sv.city AS sellerCity,
            bv.company_name AS buyerName, bv.initials AS buyerInitials, bv.rating_avg AS buyerRating,
            bv.rating_count AS buyerReviews, bv.experience_years AS buyerExp, bv.city AS buyerCity
     FROM b2b_orders o
     JOIN b2b_businesses sb ON o.seller_business_id = sb.id
     JOIN vendors sv ON sb.vendor_id = sv.id
     JOIN b2b_businesses bb ON o.buyer_business_id = bb.id
     JOIN vendors bv ON bb.vendor_id = bv.id
     WHERE o.requirement_id = ?`,
    [id]
  );

  const formatBidDetail = (bRow) => {
    const bidItems = parseJson(bRow.items, []);
    const bidDocs = parseJson(bRow.docs, []);
    return {
      id: bRow.id,
      status: bRow.status,
      amountNum: Number(bRow.total_price || 0),
      amount: formatInrShort(bRow.total_price),
      deliveryDays: Number(bRow.delivery_days || 21),
      weeks: Math.max(1, Math.round(Number(bRow.delivery_days || 21) / 7)),
      level: 1,
      chips: parsedItems.map((it) => `${it.product} (${it.qty})`),
      lines: bidItems.map((li) => ({
        name: li.name,
        qty: `x ${String(li.qty).padStart(2, '0')}`,
        brand: li.brand,
        unit: `₹${Number(li.unitPrice || 0).toLocaleString('en-IN')}`,
        total: `₹${Number(li.total || (li.qty * li.unitPrice) || 0).toLocaleString('en-IN')}`,
      })),
      requiredDocs: bidDocs,
      notes: bRow.notes || '',
      editInitial: bidItems.map((li) => ({ brand: li.brand, price: String(li.unitPrice || '') })),
    };
  };

  return {
    id: reqRow.id,
    isOwner,
    isSaved: Boolean(reqRow.isSaved),
    status: reqRow.status,
    title: reqRow.title,
    category: reqRow.category || reqRow.property_type || 'Solar Equipment',
    propertyType: reqRow.property_type || '',
    city: reqRow.city || '',
    postedOn: formatDateLabel(reqRow.created_at),
    postedBy: {
      name: isOwner ? reqRow.poster_company : maskName(reqRow.poster_company),
      since: reqRow.poster_since ? new Date(reqRow.poster_since).getFullYear() : new Date().getFullYear(),
      avatar: reqRow.poster_avatar || '',
    },
    location: {
      title: reqRow.city || 'India',
      region: reqRow.poster_state || reqRow.city || '',
    },
    requirement: [
      ...parsedItems.map((it) => ({ title: it.product, sub: `${it.qty} ${it.unit || 'Unit'}` })),
      ...(reqRow.property_type ? [{ title: reqRow.property_type, sub: reqRow.category || 'B2B Setup' }] : []),
    ],
    products: parsedItems.map((it) => ({
      name: it.product,
      qty: Number(it.qty || 1),
      unit: it.unit || 'Unit',
    })),
    docs,
    notes: reqRow.notes || '',
    myBid: myBidRow ? formatBidDetail(myBidRow) : null,
    receivedBids: receivedBidsRows.map((b, idx) => {
      const detail = formatBidDetail(b);
      return {
        ...detail,
        vendor: b.vendorName || 'Vendor',
        initials: b.initials || 'ZB',
        rating: Number(b.rating_avg || 0),
        reviews: Number(b.rating_count || 0),
        exp: Number(b.experience_years || 0),
        city: b.vendorCity || '',
        contact: b.vendorPhone ? `+91${b.vendorPhone}` : '',
        order: idx + 1,
        rank: idx + 1,
        chips: detail.lines.slice(0, 3).map((l) => `${l.name} ${l.qty} ~${l.unit}`),
        moreChips: Math.max(0, detail.lines.length - 3),
        perks: [
          { icon: 'clock', text: `${detail.weeks} week delivery` },
          { icon: 'shield', text: 'ZBE Verified Vendor' },
        ],
        secondary: 'view',
      };
    }),
    order: orderRow
      ? {
          id: orderRow.id,
          orderCode: orderRow.order_code,
          status: orderRow.status,
          method: orderRow.payment_method,
          totalAmount: Number(orderRow.total_amount || 0),
          discountAmount: Number(orderRow.discount_amount || 0),
          paidAmount: orderRow.paid_amount !== null ? Number(orderRow.paid_amount) : Number(orderRow.total_amount || 0),
          txnId: orderRow.txn_id || '',
          completedOn: formatDateLabel(orderRow.completed_at || orderRow.created_at),
          seller: {
            vendor: orderRow.sellerName,
            initials: orderRow.sellerInitials || 'ZB',
            rating: Number(orderRow.sellerRating || 0),
            reviews: Number(orderRow.sellerReviews || 0),
            exp: Number(orderRow.sellerExp || 0),
            city: orderRow.sellerCity || '',
          },
          buyer: {
            vendor: orderRow.buyerName,
            initials: orderRow.buyerInitials || 'ZB',
            rating: Number(orderRow.buyerRating || 0),
            reviews: Number(orderRow.buyerReviews || 0),
            exp: Number(orderRow.buyerExp || 0),
            city: orderRow.buyerCity || '',
          },
        }
      : null,
  };
}

export async function createRequirementService(vendor, userId, body, files) {
  const business = await ensureBusiness(vendor);
  const items = Array.isArray(body.items) ? body.items : parseJson(body.items, []);
  if (!items.length) throw badRequest('At least one product item is required');

  const docs = (files || []).map((f) => relPath(f));
  const defaultDays = await getNumber('default_bidding_days', 7);
  const deadline = new Date(Date.now() + defaultDays * 24 * 60 * 60 * 1000);
  const category = body.category?.trim() || items[0].product;

  const res = await query(
    `INSERT INTO b2b_requirements (business_id, posted_by, title, category, property_type, city, items, notes, docs, status, bidding_deadline)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`,
    [
      business.id,
      userId,
      body.title.trim(),
      category,
      body.propertyType,
      body.city.trim(),
      JSON.stringify(items),
      body.notes || '',
      JSON.stringify(docs),
      deadline,
    ]
  );

  return { id: res.insertId };
}

export async function toggleSaveRequirementService(vendor, requirementId, save) {
  const business = await ensureBusiness(vendor);
  if (save) {
    await query(
      `INSERT IGNORE INTO b2b_saved_requirements (business_id, requirement_id) VALUES (?, ?)`,
      [business.id, requirementId]
    );
  } else {
    await query(
      `DELETE FROM b2b_saved_requirements WHERE business_id = ? AND requirement_id = ?`,
      [business.id, requirementId]
    );
  }
  return { saved: save };
}

export async function submitBidService(vendor, requirementId, body, files) {
  const business = await ensureBusiness(vendor);
  const reqRow = await queryOne('SELECT * FROM b2b_requirements WHERE id = ?', [requirementId]);
  if (!reqRow) throw notFound('B2B requirement not found');
  if (reqRow.business_id === business.id) throw forbidden('Cannot bid on your own requirement');
  if (reqRow.status !== 'open') throw badRequest('Requirement is not open for bidding');

  const items = (Array.isArray(body.items) ? body.items : parseJson(body.items, [])).map((it) => {
    const qty = Number(it.qty || 0);
    const unitPrice = Number(it.unitPrice || 0);
    return {
      name: it.name,
      qty,
      unit: it.unit || 'Unit',
      brand: it.brand,
      unitPrice,
      total: qty * unitPrice,
    };
  });
  if (!items.length) throw badRequest('Bid items are required');

  const totalPrice = items.reduce((s, it) => s + it.total, 0);
  const docs = (files || []).map((f) => relPath(f));

  const existing = await queryOne(
    'SELECT id, status FROM b2b_bids WHERE requirement_id = ? AND business_id = ?',
    [requirementId, business.id]
  );

  if (existing && existing.status !== 'withdrawn') {
    throw badRequest('You have already submitted a bid for this requirement');
  }

  let bidId;
  if (existing) {
    await query(
      `UPDATE b2b_bids
       SET total_price = ?, delivery_days = ?, notes = ?, items = ?, docs = ?, status = 'pending'
       WHERE id = ?`,
      [totalPrice, body.deliveryDays || 21, body.notes || '', JSON.stringify(items), JSON.stringify(docs), existing.id]
    );
    bidId = existing.id;
  } else {
    const res = await query(
      `INSERT INTO b2b_bids (requirement_id, business_id, total_price, delivery_days, notes, items, docs, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [requirementId, business.id, totalPrice, body.deliveryDays || 21, body.notes || '', JSON.stringify(items), JSON.stringify(docs)]
    );
    bidId = res.insertId;
  }

  return { id: bidId, totalPrice };
}

export async function updateBidService(vendor, bidId, body, files) {
  const business = await ensureBusiness(vendor);
  const existing = await queryOne('SELECT * FROM b2b_bids WHERE id = ?', [bidId]);
  if (!existing) throw notFound('Bid not found');
  if (existing.business_id !== business.id) throw forbidden('You can only edit your own bid');
  if (existing.status !== 'pending') throw badRequest('Only pending bids can be edited');

  const items = (Array.isArray(body.items) ? body.items : parseJson(body.items, [])).map((it) => {
    const qty = Number(it.qty || 0);
    const unitPrice = Number(it.unitPrice || 0);
    return {
      name: it.name,
      qty,
      unit: it.unit || 'Unit',
      brand: it.brand,
      unitPrice,
      total: qty * unitPrice,
    };
  });
  const totalPrice = items.reduce((s, it) => s + it.total, 0);
  const existingDocs = parseJson(existing.docs, []);
  const newDocs = (files || []).map((f) => relPath(f));
  const docs = newDocs.length ? [...existingDocs, ...newDocs] : existingDocs;

  await query(
    `UPDATE b2b_bids SET total_price = ?, delivery_days = ?, notes = ?, items = ?, docs = ? WHERE id = ?`,
    [
      totalPrice,
      body.deliveryDays || existing.delivery_days || 21,
      body.notes !== undefined ? body.notes : existing.notes,
      JSON.stringify(items),
      JSON.stringify(docs),
      bidId,
    ]
  );

  return { id: bidId, totalPrice };
}

export async function deleteBidService(vendor, bidId) {
  const business = await ensureBusiness(vendor);
  const existing = await queryOne('SELECT * FROM b2b_bids WHERE id = ?', [bidId]);
  if (!existing) throw notFound('Bid not found');
  if (existing.business_id !== business.id) throw forbidden('You can only withdraw your own bid');
  if (existing.status !== 'pending') throw badRequest('Only pending bids can be withdrawn');

  await query("UPDATE b2b_bids SET status = 'withdrawn' WHERE id = ?", [bidId]);
  return { id: bidId };
}

export async function finalizeRequirementService(vendor, requirementId, { bidId, method = 'platform' }) {
  const buyerBusiness = await ensureBusiness(vendor);
  const discountPct = await getNumber('b2b_platform_discount_percent', 5);

  const result = await withTransaction(async (conn) => {
    const [[reqRow]] = await conn.query(
      'SELECT * FROM b2b_requirements WHERE id = ? FOR UPDATE',
      [requirementId]
    );
    if (!reqRow) throw notFound('B2B requirement not found');
    if (reqRow.business_id !== buyerBusiness.id) throw forbidden('Not authorized to finalize this requirement');
    if (reqRow.status !== 'open') throw badRequest('Requirement is already finalized or closed');

    const [[bidRow]] = await conn.query(
      `SELECT bb.*, v.user_id AS seller_user_id, u.phone AS seller_phone, v.company_name AS seller_name
       FROM b2b_bids bb
       JOIN b2b_businesses b ON bb.business_id = b.id
       JOIN vendors v ON b.vendor_id = v.id
       JOIN users u ON v.user_id = u.id
       WHERE bb.id = ? AND bb.requirement_id = ? AND bb.status = 'pending'
       FOR UPDATE`,
      [bidId, requirementId]
    );
    if (!bidRow) throw notFound('Selected bid not found');

    const totalAmount = Number(bidRow.total_price || 0);
    const discountAmount = method === 'platform' ? Math.round((totalAmount * discountPct) / 100) : 0;
    const payableAmount = totalAmount - discountAmount;
    const orderCode = `ZBE-B2B-${String(requirementId).padStart(5, '0')}`;
    const status = method === 'outside' ? 'completed' : 'in_progress';

    await conn.query("UPDATE b2b_bids SET status = 'won' WHERE id = ?", [bidId]);
    await conn.query(
      "UPDATE b2b_bids SET status = 'lost' WHERE requirement_id = ? AND id != ? AND status = 'pending'",
      [requirementId, bidId]
    );
    await conn.query("UPDATE b2b_requirements SET status = 'finalized' WHERE id = ?", [requirementId]);

    const [orderRes] = await conn.query(
      `INSERT INTO b2b_orders (order_code, requirement_id, bid_id, buyer_business_id, seller_business_id, total_amount, status, payment_method, discount_amount, paid_amount, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderCode,
        requirementId,
        bidId,
        buyerBusiness.id,
        bidRow.business_id,
        totalAmount,
        status,
        method,
        discountAmount,
        method === 'outside' ? totalAmount : null,
        method === 'outside' ? new Date() : null,
      ]
    );

    return {
      orderId: orderRes.insertId,
      orderCode,
      method,
      totalAmount,
      discountAmount,
      payableAmount,
      sellerPhone: bidRow.seller_phone,
      sellerName: bidRow.seller_name,
      sellerUserId: bidRow.seller_user_id,
      reqTitle: reqRow.title,
    };
  });

  try {
    await notify({
      userId: result.sellerUserId,
      templateKey: 'project.finalized_winner',
      title: 'B2B order awarded',
      body: `You won B2B order ${result.orderCode} ("${result.reqTitle}").`,
      data: { orderId: result.orderId, orderCode: result.orderCode },
      channels: ['in_app'],
    });
  } catch {
    // non-fatal
  }

  return result;
}

export async function listOrdersService(vendor, { scope = 'opps' }) {
  const business = await ensureBusiness(vendor);
  const col = scope === 'requested' ? 'o.buyer_business_id' : 'o.seller_business_id';

  const rows = await query(
    `SELECT o.*, r.title, r.category, r.property_type, r.city, r.items,
            sv.company_name AS sellerName, sv.initials AS sellerInitials, sv.rating_avg AS sellerRating,
            sv.rating_count AS sellerReviews, sv.experience_years AS sellerExp, sv.city AS sellerCity,
            bv.company_name AS buyerName, bv.initials AS buyerInitials, bv.rating_avg AS buyerRating,
            bv.rating_count AS buyerReviews, bv.experience_years AS buyerExp, bv.city AS buyerCity
     FROM b2b_orders o
     JOIN b2b_requirements r ON o.requirement_id = r.id
     JOIN b2b_businesses sb ON o.seller_business_id = sb.id
     JOIN vendors sv ON sb.vendor_id = sv.id
     JOIN b2b_businesses bb ON o.buyer_business_id = bb.id
     JOIN vendors bv ON bb.vendor_id = bv.id
     WHERE ${col} = ?
     ORDER BY o.created_at DESC`,
    [business.id]
  );

  return {
    items: rows.map((o) => {
      const parsedItems = parseJson(o.items, []);
      return {
        id: o.id,
        requirementId: o.requirement_id,
        orderCode: o.order_code,
        refId: o.order_code,
        title: o.title,
        specs: `${parsedItems.length} Unit • ${o.city || 'India'}`,
        category: o.category || o.property_type || 'Solar Equipment',
        city: o.city || '',
        items: parsedItems.map((it) => `${it.product} (${it.qty})`),
        time: relativeTimeLabel(o.created_at),
        status: o.status,
        method: o.payment_method || 'platform',
        txnId: o.txn_id || '',
        totalAmount: Number(o.total_amount || 0),
        discountAmount: Number(o.discount_amount || 0),
        paidAmount: o.paid_amount !== null ? Number(o.paid_amount) : Number(o.total_amount || 0),
        completedOn: formatDateLabel(o.completed_at || o.created_at),
      };
    }),
  };
}

export async function payOrderService(vendor, orderId, body) {
  const buyerBusiness = await ensureBusiness(vendor);
  const discountPct = await getNumber('b2b_platform_discount_percent', 5);

  return withTransaction(async (conn) => {
    const [[order]] = await conn.query('SELECT * FROM b2b_orders WHERE id = ? FOR UPDATE', [orderId]);
    if (!order) throw notFound('B2B order not found');
    if (order.buyer_business_id !== buyerBusiness.id) throw forbidden('Only the buyer can pay for this order');
    if (order.status === 'completed') throw badRequest('Order is already paid and completed');

    const total = Number(order.total_amount || 0);
    const discount = Math.round((total * discountPct) / 100);
    const paid = total - discount;
    const txnId = body?.reference?.trim() || `#B2B${Date.now().toString().slice(-8)}`;

    await conn.query(
      `UPDATE b2b_orders
       SET status = 'completed', payment_method = 'platform', discount_amount = ?, paid_amount = ?, txn_id = ?, completed_at = NOW()
       WHERE id = ?`,
      [discount, paid, txnId, orderId]
    );

    return { orderId, status: 'completed', paidAmount: paid, discountAmount: discount, txnId };
  });
}

export async function disputeOrderService(vendor, orderId, body, files) {
  const business = await ensureBusiness(vendor);
  const order = await queryOne('SELECT * FROM b2b_orders WHERE id = ?', [orderId]);
  if (!order) throw notFound('B2B order not found');
  if (order.buyer_business_id !== business.id && order.seller_business_id !== business.id) {
    throw forbidden('Not authorized to raise a dispute on this order');
  }

  const filePaths = (files || []).map((f) => relPath(f));

  const res = await withTransaction(async (conn) => {
    const [ins] = await conn.query(
      `INSERT INTO b2b_disputes (order_id, raised_by_business_id, reason, description, files)
       VALUES (?, ?, ?, ?, ?)`,
      [orderId, business.id, body.reason, body.description || '', JSON.stringify(filePaths)]
    );
    await conn.query("UPDATE b2b_orders SET status = 'disputed' WHERE id = ?", [orderId]);
    return ins.insertId;
  });

  return { id: res, orderId, status: 'disputed' };
}

export async function reportB2bService(userId, body) {
  const res = await query(
    `INSERT INTO b2b_reports (target_type, target_id, reporter_id, reason, details)
     VALUES (?, ?, ?, ?, ?)`,
    [body.targetType, body.targetId, userId, body.reason, body.details || '']
  );
  return { id: res.insertId };
}
