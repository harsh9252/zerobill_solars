-- 005_b2b_demo: DEMO ONLY. Seeds B2B businesses, listings, requirements, bids, and orders for demo vendors 1..3.
SET NAMES utf8mb4;

INSERT INTO b2b_businesses (id, vendor_id, category, registration_number, procurement_details, status, verified_at) VALUES
  (1, 1, 'epc', '04AAAAA0000A1Z5', 'Turnkey EPC & bulk module procurement', 'approved', NOW()),
  (2, 2, 'epc', '04AAAAA0000A1Z6', 'Solar equipment procurement & installation', 'approved', NOW()),
  (3, 3, 'dealer', '04AAAAA0000A1Z7', 'Regional distributor & dealer supply', 'approved', NOW())
ON DUPLICATE KEY UPDATE status = VALUES(status);

INSERT INTO b2b_listings (id, business_id, posted_by, listing_type, title, chips, city, description, expires_at) VALUES
  (101, 2, 2002, 'wanted', 'Mono PERC Solar', JSON_ARRAY('Solar Panels (500 Units)', '500W Mono PERC'), 'Ahmedabad',
   'Looking for Tier 1 solar panels with competitive pricing, standard warranty, and delivery within 2-3 weeks.',
   DATE_ADD(NOW(), INTERVAL 7 DAY)),
  (102, 1, 2001, 'available', 'Mono PERC 545W Lot', JSON_ARRAY('Solar Panels (300 Units)', '545W Mono PERC'), 'Chandigarh',
   'Ready stock of Tier 1 545W Mono PERC modules with immediate dispatch from Chandigarh warehouse.',
   DATE_ADD(NOW(), INTERVAL 7 DAY)),
  (103, 1, 2001, 'wanted', 'String Inverters 10kW', JSON_ARRAY('Inverter (25 Units)', '3-Phase On-Grid'), 'Chandigarh',
   'Seeking 3-phase string inverters with 10 year OEM warranty for upcoming commercial rooftop projects.',
   DATE_ADD(NOW(), INTERVAL 7 DAY)),
  (104, 3, 2003, 'available', 'Polycab Solar DC Cable', JSON_ARRAY('Cabling (20 Coils)', '4 sq mm UV'), 'Mohali',
   'TUV certified DC solar cables available in bulk coils for immediate pickup or courier.',
   DATE_ADD(NOW(), INTERVAL 7 DAY))
ON DUPLICATE KEY UPDATE expires_at = DATE_ADD(NOW(), INTERVAL 7 DAY), removed_at = NULL;

INSERT INTO b2b_requirements (id, business_id, posted_by, title, category, property_type, city, items, notes, status, bidding_deadline) VALUES
  (501, 2, 2002, 'Solar Array - 10 kW', 'Rooftop Solar', 'Commercial Property', 'Chandigarh',
   JSON_ARRAY(JSON_OBJECT('product','Solar Panels','qty',20,'unit','Unit'), JSON_OBJECT('product','Inverter','qty',2,'unit','Unit'), JSON_OBJECT('product','Cabling','qty',4,'unit','Unit')),
   'Bulk B2B requirement for commercial rooftop setup in Chandigarh.', 'open', DATE_ADD(NOW(), INTERVAL 7 DAY)),
  (502, 3, 2003, 'Commercial Battery & Inverter Lot', 'Battery', 'Industrial Property', 'Mohali',
   JSON_ARRAY(JSON_OBJECT('product','Battery','qty',10,'unit','Unit'), JSON_OBJECT('product','Inverter','qty',5,'unit','Unit')),
   'Looking for industrial lithium storage and hybrid inverters.', 'open', DATE_ADD(NOW(), INTERVAL 7 DAY)),
  (503, 1, 2001, 'Solar Array - 10 kW', 'Rooftop Solar', 'Residential Property', 'Chandigarh',
   JSON_ARRAY(JSON_OBJECT('product','Solar Panels','qty',10,'unit','Unit'), JSON_OBJECT('product','Inverter','qty',6,'unit','Unit')),
   'Procurement for residential cluster installation in Chandigarh.', 'open', DATE_ADD(NOW(), INTERVAL 7 DAY)),
  (504, 1, 2001, 'Commercial Inverter Lot - 50 kW', 'Inverter', 'Commercial Property', 'Chandigarh',
   JSON_ARRAY(JSON_OBJECT('product','Inverter','qty',10,'unit','Unit'), JSON_OBJECT('product','Cabling','qty',10,'unit','Unit')),
   'Completed B2B order for commercial complex.', 'finalized', DATE_ADD(NOW(), INTERVAL 7 DAY))
ON DUPLICATE KEY UPDATE title = VALUES(title), status = VALUES(status);

INSERT INTO b2b_bids (id, requirement_id, business_id, total_price, delivery_days, notes, items, status) VALUES
  (601, 503, 2, 272000, 21, 'Tier-1 equipment with full warranty and fast dispatch.',
   JSON_ARRAY(
     JSON_OBJECT('name','Solar Panels','qty',10,'unit','Unit','brand','Waaree Energies','unitPrice',18000,'total',180000),
     JSON_OBJECT('name','Inverter','qty',6,'unit','Unit','brand','Luminous','unitPrice',15333,'total',92000)
   ), 'pending'),
  (602, 503, 3, 255000, 28, 'Competitive dealer pricing with 2-week dispatch.',
   JSON_ARRAY(
     JSON_OBJECT('name','Solar Panels','qty',10,'unit','Unit','brand','Adani Solar','unitPrice',16500,'total',165000),
     JSON_OBJECT('name','Inverter','qty',6,'unit','Unit','brand','Tata Power Solar','unitPrice',15000,'total',90000)
   ), 'pending'),
  (603, 504, 2, 272000, 14, 'Delivered and commissioned on schedule.',
   JSON_ARRAY(
     JSON_OBJECT('name','Inverter','qty',10,'unit','Unit','brand','Waaree Energies','unitPrice',20000,'total',200000),
     JSON_OBJECT('name','Cabling','qty',10,'unit','Unit','brand','Adani Solar','unitPrice',7200,'total',72000)
   ), 'won'),
  (604, 502, 1, 450000, 21, 'Full industrial warranty included.',
   JSON_ARRAY(
     JSON_OBJECT('name','Battery','qty',10,'unit','Unit','brand','Luminous','unitPrice',30000,'total',300000),
     JSON_OBJECT('name','Inverter','qty',5,'unit','Unit','brand','Adani Solar','unitPrice',30000,'total',150000)
   ), 'pending')
ON DUPLICATE KEY UPDATE total_price = VALUES(total_price), status = VALUES(status);

INSERT INTO b2b_orders (id, order_code, requirement_id, bid_id, buyer_business_id, seller_business_id, total_amount, status, payment_method, discount_amount, paid_amount, txn_id, completed_at) VALUES
  (701, 'ZBE-B2B-99203', 504, 603, 1, 2, 272000, 'completed', 'platform', 13600, 258400, '#T5646546489', NOW())
ON DUPLICATE KEY UPDATE status = VALUES(status);
