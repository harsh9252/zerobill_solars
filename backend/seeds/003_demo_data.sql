-- 003_demo_data: DEMO ONLY. Mirrors the frontend mock data (SunGrid Power, EcoPower Solutions, 'Solar Roof -5kW', Chandigarh ...).
-- Do NOT run on production (npm run seed -- 001 002 only runs the real seeds; or delete this file before go-live).
-- Demo logins (phone + OTP; in dev the OTP is printed in the server console):
--   customer 9999900001 | vendors 9999900011 / 9999900012 / 9999900013
SET NAMES utf8mb4;

INSERT INTO users (id, phone, email, full_name, account_type, status, phone_verified_at, profile_completed) VALUES
 (1001,'9999900001','akash@example.com','Akash Sangwan','individual','active',NOW(),1),
 (2001,'9999900011','sungrid@example.com','SunGrid Power','company','active',NOW(),1),
 (2002,'9999900012','ecopower@example.com','EcoPower Solutions','company','active',NOW(),1),
 (2003,'9999900013','greentech@example.com','GreenTech Solution','company','active',NOW(),1)
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name);

INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (1001,1),(2001,2),(2002,2),(2003,2);

INSERT INTO customer_profiles (user_id, profile_type, city, state, pincode) VALUES
 (1001,'individual','Chandigarh','Chandigarh','160017')
ON DUPLICATE KEY UPDATE city = VALUES(city);

INSERT INTO vendors (id, user_id, vendor_type, company_name, gst_number, business_email, address, city, state, pincode, initials, experience_years, projects_completed, kyc_status, verified_at, rating_avg, rating_count) VALUES
 (1,2001,'epc','SunGrid Power','04AAAAA0000A1Z5','sungrid@example.com','Sector 17','Chandigarh','Chandigarh','160017','SG',8,340,'approved',NOW(),4.80,126),
 (2,2002,'epc','EcoPower Solutions','04AAAAA0000A1Z6','ecopower@example.com','Sector 22','Chandigarh','Chandigarh','160022','EP',6,210,'approved',NOW(),4.60,98),
 (3,2003,'dealer','GreenTech Solution','04AAAAA0000A1Z7','greentech@example.com','Phase 7','Mohali','Punjab','160055','GT',6,150,'approved',NOW(),4.60,98)
ON DUPLICATE KEY UPDATE company_name = VALUES(company_name), kyc_status = VALUES(kyc_status);

INSERT INTO vendor_wallets (vendor_id, balance) VALUES (1,0),(2,0),(3,0) ON DUPLICATE KEY UPDATE balance = balance;
INSERT INTO vendor_performance (vendor_id, ranking_score) VALUES (1,92),(2,85),(3,80) ON DUPLICATE KEY UPDATE ranking_score = VALUES(ranking_score);

INSERT INTO vendor_service_areas (id, vendor_id, state, city, min_kw, max_kw) VALUES
 (1,1,'Chandigarh','Chandigarh',1,500),
 (2,2,'Chandigarh','Chandigarh',1,500),
 (3,3,'Punjab','Mohali',1,200),
 (4,3,'Chandigarh','Chandigarh',1,200)
ON DUPLICATE KEY UPDATE city = VALUES(city);

INSERT INTO vendor_brands (vendor_id, brand_type, brand_name) VALUES
 (1,'panel','Adani 545W'),(1,'inverter','Growaat'),(1,'cable','Polycab'),
 (2,'panel','Waaree 540W'),(2,'inverter','Havells'),(2,'cable','KEI')
ON DUPLICATE KEY UPDATE brand_name = VALUES(brand_name);

-- Requirement 3001: 'Solar Roof -5kW', Residential, Chandigarh, bidding with 3 verified bids
INSERT INTO requirements (id, requirement_code, type, customer_id, title, property_type, solution_types, includes_battery, capacity_path, capacity_kw,
  location_text, city, state, pincode, notes, system_type, status, bidding_deadline, approved_at) VALUES
 (3001,'REQ-1024','new',1001,'Solar Roof -5kW','residential',JSON_ARRAY('rooftop-solar'),0,'A',5,
  'Chandigarh','Chandigarh','Chandigarh','160017','Single family household setup','on_grid','bidding',DATE_ADD(NOW(), INTERVAL 7 DAY),NOW()),
 (3002,'REQ-1025','new',1001,'Solar Panel System','commercial',JSON_ARRAY('rooftop-solar','battery-storage'),1,'B',NULL,
  'Mumbai','Mumbai','Maharashtra','400001','Capacity to be estimated by ZBE',NULL,'under_review',NULL,NULL)
ON DUPLICATE KEY UPDATE title = VALUES(title), status = VALUES(status);

INSERT INTO requirement_status_history (id, requirement_id, to_status, title, description) VALUES
 (1,3001,'submitted','Requirement Submitted','Your system installation requirement was captured successfully.'),
 (2,3001,'under_review','Admin Review','Requirement reviewed by ZBE specialists.'),
 (3,3001,'approved','Published','Requirement published to eligible vendors.'),
 (4,3002,'submitted','Requirement Submitted','Your system installation requirement was captured successfully.'),
 (5,3002,'under_review','Admin Review','Average energy bill calculations in progress.')
ON DUPLICATE KEY UPDATE title = VALUES(title);

INSERT INTO capacity_estimations (requirement_id, fee_amount, status) VALUES (3002,0,'requested')
ON DUPLICATE KEY UPDATE status = VALUES(status);

INSERT INTO requirement_vendor_eligibility (requirement_id, vendor_id) VALUES (3001,1),(3001,2),(3001,3)
ON DUPLICATE KEY UPDATE vendor_id = VALUES(vendor_id);

INSERT INTO bids (id, requirement_id, vendor_id, status, total_price, subsidy_estimate, panel_brand, inverter_brand, cable_brand,
  warranty_years, install_weeks, emi_available, verified_at) VALUES
 (4001,3001,1,'verified',272000,78000,'Adani 545W','Growaat','Polycab',25,3,1,NOW()),
 (4002,3001,2,'verified',285000,78000,'Waaree 540W','Havells','KEI',10,4,1,NOW()),
 (4003,3001,3,'verified',301000,78000,'Tata 450W','Luminous','Havells',10,2,0,NOW())
ON DUPLICATE KEY UPDATE total_price = VALUES(total_price), status = VALUES(status);
