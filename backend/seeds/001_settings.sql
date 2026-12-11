-- 001_settings: roles, permissions, platform settings, milestone templates, master data, AMC plans, banners, templates
-- Safe to re-run. Values marked PLACEHOLDER are NOT confirmed by the client (workflow PDF section 11) - edit in Admin > Platform Config.
SET NAMES utf8mb4;

INSERT INTO roles (id, code, name, is_admin) VALUES
 (1,'customer','Customer',0),
 (2,'vendor','Vendor / Business',0),
 (3,'marketplace_admin','Marketplace Admin',1),
 (4,'finance_admin','Finance Admin',1),
 (5,'super_admin','Super Admin',1),
 (6,'financing_partner','Financing Partner',0),
 (7,'developer','Developer / Land Bank',0)
ON DUPLICATE KEY UPDATE name = VALUES(name), is_admin = VALUES(is_admin);

INSERT INTO permissions (code, module, description) VALUES
 ('dashboard.view','dashboard','View admin dashboard'),
 ('customers.manage','customers','List / suspend customers'),
 ('vendors.kyc.review','vendors','Approve / reject vendor KYC'),
 ('requirements.review','requirements','Approve / edit / cancel requirements'),
 ('bids.verify','bids','Verify or reject bids'),
 ('projects.manage','projects','View projects, reassign vendor'),
 ('payments.verify','payments','Verify payment proofs, refunds'),
 ('settlements.release','payments','Release vendor settlements'),
 ('issues.manage','issues','Mediate issues and disputes'),
 ('dlp.manage','dlp','Review escalated DLP / AMC'),
 ('landbank.manage','landbank','Approve land parcels'),
 ('b2b.manage','b2b','Verify businesses, moderate board'),
 ('financing.manage','financing','Financing partners and applications'),
 ('ads.manage','ads','Ad slots and campaigns'),
 ('reports.view','reports','View and export reports'),
 ('config.manage','config','Platform configuration, banners, templates'),
 ('roles.manage','roles','Roles, permissions, admin users'),
 ('audit.view','audit','View audit logs')
ON DUPLICATE KEY UPDATE description = VALUES(description);

-- Marketplace Admin (3)
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT 3, id FROM permissions WHERE code IN ('dashboard.view','customers.manage','vendors.kyc.review','requirements.review','bids.verify','projects.manage','issues.manage','dlp.manage','landbank.manage','b2b.manage','reports.view');
-- Finance Admin (4)
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT 4, id FROM permissions WHERE code IN ('dashboard.view','payments.verify','settlements.release','reports.view');
-- Super Admin (5): everything
INSERT IGNORE INTO role_permissions (role_id, permission_id) SELECT 5, id FROM permissions;
-- Financing Partner (6) / Developer (7): own-data screens, enforced by ownership checks not by permission codes
INSERT IGNORE INTO role_permissions (role_id, permission_id) SELECT 6, id FROM permissions WHERE code = 'financing.manage';

-- ---- platform settings (all editable in Admin) ----
INSERT INTO platform_settings (setting_key, setting_value, value_type, group_name, description, is_public) VALUES
 ('bid_unlock_fee','200','number','fees','Rs. fee to unlock all bids on a requirement (proposal: Rs.200, subject to confirmation)',1),
 ('capacity_estimation_fee','0','number','fees','PLACEHOLDER 0 - Path B capacity estimation fee. Confirm with client.',1),
 ('landbank_access_fee','0','number','fees','PLACEHOLDER 0 - fee to reveal developer contact. Confirm with client.',1),
 ('platform_fee_per_kw','0','number','fees','PLACEHOLDER 0 - flat platform fee per kW, charged after finalization. Confirm with client.',0),
 ('gst_percent','18','number','fees','GST % applied on platform fees / invoices (confirm with CA)',0),
 ('listing_expiry_days','7','number','b2b','B2B open board post expiry (days). Proposal default 7.',1),
 ('dlp_months','12','number','after_sales','Defect Liability Period length in months',1),
 ('dlp_vendor_response_hours','48','number','after_sales','PLACEHOLDER - hours vendor has to respond to a DLP request before escalation',0),
 ('review_edit_window_days','7','number','after_sales','PLACEHOLDER - days a customer can edit a review',0),
 ('default_bidding_days','7','number','bidding','PLACEHOLDER - default bidding window (days) when admin approves a requirement',0),
 ('otp_length','4','number','otp','OTP digits. Existing frontend uses 4 boxes (OTPVerification.jsx, VendorProjectDetails OTP_LENGTH=4). Proposal suggests 6.',1),
 ('otp_expiry_minutes','5','number','otp','OTP validity',0),
 ('otp_max_attempts','5','number','otp','Wrong attempts allowed per OTP',0),
 ('otp_resend_cooldown_seconds','30','number','otp','Wait before resend',0),
 ('completion_otp_expiry_hours','24','number','otp','PLACEHOLDER - validity of project completion OTP',0),
 ('vendor_reassignment_mode','manual','string','projects','manual | auto (auto = next best bid). Rule to be confirmed with client.',0)
ON DUPLICATE KEY UPDATE description = VALUES(description), is_public = VALUES(is_public);

-- ---- milestone templates (percentages from proposal; titles for the 5-step template are PLACEHOLDER) ----
INSERT INTO milestone_templates (id, code, name, property_type, min_kw, max_kw, is_vendor_defined) VALUES
 (1,'residential','Residential','residential',NULL,NULL,0),
 (2,'commercial_upto_100','Commercial up to 100 kWp','commercial',0,100,0),
 (3,'commercial_above_100','Commercial above 100 kWp','commercial',100.01,NULL,0),
 (4,'industrial','Industrial (vendor-defined terms)','industrial',NULL,NULL,1)
ON DUPLICATE KEY UPDATE name = VALUES(name), min_kw = VALUES(min_kw), max_kw = VALUES(max_kw), is_vendor_defined = VALUES(is_vendor_defined);

INSERT INTO milestone_template_items (template_id, seq, title, description, percent, is_final) VALUES
 (1,1,'Advance','Due on completion of current stage',50,0),
 (1,2,'Material Delivery','Due on completion of current stage',40,0),
 (1,3,'Installation Complete','Due on completion of current stage',5,0),
 (1,4,'Final approval','Released after your OTP handover',5,1),
 (2,1,'Advance','Due on completion of current stage',50,0),
 (2,2,'Material Delivery','Due on completion of current stage',40,0),
 (2,3,'Installation Complete','Due on completion of current stage',5,0),
 (2,4,'Final approval','Released after your OTP handover',5,1),
 (3,1,'Advance','Due on completion of current stage',20,0),
 (3,2,'Material Delivery','PLACEHOLDER title - confirm with client',20,0),
 (3,3,'Installation','PLACEHOLDER title - confirm with client',40,0),
 (3,4,'Installation Complete','PLACEHOLDER title - confirm with client',5,0),
 (3,5,'Final approval','Released after your OTP handover',5,1)
ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description), percent = VALUES(percent), is_final = VALUES(is_final);

-- ---- AMC plans (visits from proposal; rate per kWp per year is PLACEHOLDER 0) ----
INSERT INTO amc_plans (code, name, visits_per_year, rate_per_kwp_year, coverage) VALUES
 ('basic','Basic Plan',4,0,JSON_ARRAY('Panel Cleaning')),
 ('standard','Standard Plan',6,0,JSON_ARRAY('Panel Cleaning','Inverter Check')),
 ('premium','Premium Plan',9,0,JSON_ARRAY('Panel Cleaning','Inverter Check','Performance Report'))
ON DUPLICATE KEY UPDATE name = VALUES(name), visits_per_year = VALUES(visits_per_year);

-- ---- master data taken from the frontend dropdowns ----
INSERT INTO master_categories (category, code, label, sort_order) VALUES
 ('property_type','residential','Residential',1),('property_type','commercial','Commercial',2),('property_type','industrial','Industrial',3),
 ('solution_type','rooftop-solar','Rooftop solar',1),('solution_type','solar-heater','Solar heater',2),('solution_type','solar-pump','Solar pump',3),
 ('solution_type','wind-turbine','Wind Turbine',4),('solution_type','bos','BOS(balance of system)',5),
 ('solution_type','battery-storage','Battery energy storage',6),('solution_type','solar-battery','Solar + battery energy storage',7),
 ('panel_brand','adani-545','Adani 545W',1),('panel_brand','waaree-540','Waaree 540W',2),('panel_brand','tata-450','Tata 450W',3),
 ('inverter_brand','growatt','Growaat',1),('inverter_brand','havells','Havells',2),('inverter_brand','luminous','Luminous',3),
 ('cable_brand','polycab','Polycab',1),('cable_brand','havells','Havells',2),('cable_brand','kei','KEI',3),
 ('warranty','1','1 Year',1),('warranty','2','2 Years',2),('warranty','5','5 Years',3),('warranty','10','10 Years',4),('warranty','25','25 Years',5),
 ('install_time','1','1 Week',1),('install_time','2','2 Weeks',2),('install_time','3','3 Weeks',3),('install_time','4','4 Weeks',4),('install_time','6','6 Weeks',5),
 ('dlp_reason','defective-panel','Defective Panel',1),('dlp_reason','inverter-issue','Inverter Issue',2),('dlp_reason','wiring-problem','Wiring Problem',3),
 ('dlp_reason','performance-drop','Performance Drop',4),('dlp_reason','not-working','Not Working Properly',5),('dlp_reason','other','Other',6),
 ('amc_duration','6','6 Months',1),('amc_duration','12','1 Year',2),('amc_duration','24','2 Years',3),('amc_duration','36','3 Years',4),
 ('amc_visit_reason','routine','Routine Maintenance',1),('amc_visit_reason','panel-cleaning','Panel Cleaning',2),('amc_visit_reason','inverter-check','Inverter Check',3),
 ('amc_visit_reason','performance','Performance Issue',4),('amc_visit_reason','other','Other',5),
 ('report_reason','spam','Fake / spam project',1),('report_reason','incorrect','Incorrect details',2),('report_reason','inappropriate','Inappropriate content',3),('report_reason','other','Other',4),
 ('b2b_product','solar-panels','Solar Panels',1),('b2b_product','inverter','Inverter',2),('b2b_product','battery','Battery',3),
 ('b2b_product','cabling','Cabling',4),('b2b_product','windmill','Windmill',5),('b2b_product','mounting','Mounting Structure',6),
 ('b2b_property','residential','Residential Property',1),('b2b_property','commercial','Commercial Property',2),
 ('b2b_property','industrial','Industrial Property',3),('b2b_property','agricultural','Agricultural Land',4)
ON DUPLICATE KEY UPDATE label = VALUES(label), sort_order = VALUES(sort_order);

-- ---- banners / learn more / cms ----
INSERT INTO banners (id, placement, title, body, audience, is_dismissible, is_active) VALUES
 (1,'subsidy','Government subsidy','PLACEHOLDER - edit the subsidy message in Admin > Banners.','customer',1,1)
ON DUPLICATE KEY UPDATE title = VALUES(title);

INSERT INTO learn_more_content (system_type, title, body) VALUES
 ('on_grid','On-Grid Solar','PLACEHOLDER - explainer text, editable in Admin.'),
 ('off_grid','Off-Grid Solar','PLACEHOLDER - explainer text, editable in Admin.'),
 ('hybrid','Hybrid Solar','PLACEHOLDER - explainer text, editable in Admin.')
ON DUPLICATE KEY UPDATE title = VALUES(title);

INSERT INTO cms_pages (slug, title, body) VALUES
 ('terms','Terms & Conditions','PLACEHOLDER - move the text currently hardcoded in TermsConditions.jsx here.')
ON DUPLICATE KEY UPDATE title = VALUES(title);

-- ---- notification templates (in-app) for events built in later phases ----
INSERT INTO notification_templates (template_key, channel, subject, body) VALUES
 ('requirement.submitted','in_app','Requirement submitted','Your requirement "{{title}}" was submitted and is under review.'),
 ('requirement.approved','in_app','Requirement approved','Your requirement "{{title}}" is live. Vendors can now bid.'),
 ('opportunity.new','in_app','New opportunity','A new project matches your service area: {{title}}.'),
 ('bid.verified','in_app','Bids ready','New verified bids are available for "{{title}}".'),
 ('bid.rejected','in_app','Bid not approved','Your bid on "{{title}}" was not approved: {{reason}}'),
 ('project.finalized_winner','in_app','You won the project','Project {{projectCode}} is yours. Please review the agreement.'),
 ('project.finalized_loser','in_app','Project awarded','"{{title}}" was awarded to another vendor.'),
 ('payment.verified','in_app','Payment verified','Your payment of Rs. {{amount}} for {{projectCode}} was verified.'),
 ('settlement.released','in_app','Settlement released','Rs. {{amount}} for {{projectCode}} has been released to you.'),
 ('vendor.kyc_status','in_app','KYC update','Your KYC status is now: {{status}}.'),
 ('vendor.kyc_status','sms','KYC update','ZeroBills KYC update: Your KYC status is now {{status}}.'),
 ('dlp.expiring','in_app','DLP ending soon','Your defect liability period for {{projectCode}} ends on {{date}}.'),
 ('amc.renewal','in_app','AMC renewal','Your AMC {{contractCode}} expires on {{date}}.')
ON DUPLICATE KEY UPDATE subject = VALUES(subject), body = VALUES(body);

INSERT INTO ad_slots (code, name, placement, price_per_day, is_active) VALUES
 ('customer_dashboard_banner','Customer dashboard banner','customer_dashboard',0,1),
 ('vendor_dashboard_banner','Vendor dashboard banner','vendor_dashboard',0,1)
ON DUPLICATE KEY UPDATE name = VALUES(name);
