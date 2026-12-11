-- 013: foreign keys that point forward to tables created in later migrations
SET NAMES utf8mb4;

ALTER TABLE requirements ADD CONSTRAINT fk_req_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL;
ALTER TABLE capacity_estimations ADD CONSTRAINT fk_ce_payment FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE SET NULL;
ALTER TABLE bid_unlocks ADD CONSTRAINT fk_unlock_payment FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE SET NULL;
ALTER TABLE land_access_payments ADD CONSTRAINT fk_land_payment FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE SET NULL;
ALTER TABLE ad_campaigns ADD CONSTRAINT fk_ad_payment FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE SET NULL;
