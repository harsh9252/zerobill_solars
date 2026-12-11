# ZBE Marketplace — Route & Permission Audit (`docs/permissions.md`)

Generated from `backend/src/modules/*/routes.js`. Every `/admin` and `/reports` route is protected by `authenticate` + `requirePermission('<code>')`.

## Admin & Permissioned Routes

| Method | Full Path | Module | Auth / Role | Permission Code |
|---|---|---|---|---|
| GET | `/api/v1/admin/dashboard` | admin | authenticate + admin | `dashboard.view` |
| GET | `/api/v1/admin/audit-logs` | admin | authenticate + admin | `audit.view` |
| GET | `/api/v1/admin/permissions` | admin | authenticate + admin | `roles.manage` |
| GET | `/api/v1/admin/roles` | admin | authenticate + admin | `roles.manage` |
| GET | `/api/v1/admin/roles/:id` | admin | authenticate + admin | `roles.manage` |
| POST | `/api/v1/admin/roles` | admin | authenticate + admin | `roles.manage` |
| PUT | `/api/v1/admin/roles/:id` | admin | authenticate + admin | `roles.manage` |
| PUT | `/api/v1/admin/roles/:id/permissions` | admin | authenticate + admin | `roles.manage` |
| GET | `/api/v1/admin/admin-users` | admin | authenticate + admin | `roles.manage` |
| GET | `/api/v1/admin/admin-users/:id` | admin | authenticate + admin | `roles.manage` |
| POST | `/api/v1/admin/admin-users` | admin | authenticate + admin | `roles.manage` |
| PATCH | `/api/v1/admin/admin-users/:id/status` | admin | authenticate + admin | `roles.manage` |
| GET | `/api/v1/admin/vendors` | admin | authenticate + admin | `vendors.kyc.review` |
| GET | `/api/v1/admin/vendors/:id` | admin | authenticate + admin | `vendors.kyc.review` |
| POST | `/api/v1/admin/vendors/:id/kyc/approve` | admin | authenticate + admin | `vendors.kyc.review` |
| POST | `/api/v1/admin/vendors/:id/kyc/reject` | admin | authenticate + admin | `vendors.kyc.review` |
| POST | `/api/v1/admin/vendors/:id/suspend` | admin | authenticate + admin | `vendors.kyc.review` |
| POST | `/api/v1/admin/vendors/:id/activate` | admin | authenticate + admin | `vendors.kyc.review` |
| GET | `/api/v1/admin/customers` | admin | authenticate + admin | `customers.manage` |
| GET | `/api/v1/admin/customers/:id` | admin | authenticate + admin | `customers.manage` |
| POST | `/api/v1/admin/customers/:id/suspend` | admin | authenticate + admin | `customers.manage` |
| POST | `/api/v1/admin/customers/:id/activate` | admin | authenticate + admin | `customers.manage` |
| GET | `/api/v1/admin/jobs` | admin | authenticate + admin | `dlp.manage` |
| POST | `/api/v1/admin/jobs/:id/retry` | admin | authenticate + admin | `dlp.manage` |
| POST | `/api/v1/admin/jobs/:jobName/run` | admin | authenticate + admin | `dlp.manage` |
| GET | `/api/v1/admin/config/settings` | config | authenticate + admin | `config.manage` |
| PUT | `/api/v1/admin/config/settings/:setting_key` | config | authenticate + admin | `config.manage` |
| GET | `/api/v1/admin/config/categories` | config | authenticate + admin | `config.manage` |
| POST | `/api/v1/admin/config/categories` | config | authenticate + admin | `config.manage` |
| PUT | `/api/v1/admin/config/categories/:id` | config | authenticate + admin | `config.manage` |
| DELETE | `/api/v1/admin/config/categories/:id` | config | authenticate + admin | `config.manage` |
| GET | `/api/v1/admin/config/banners` | config | authenticate + admin | `config.manage` |
| POST | `/api/v1/admin/config/banners` | config | authenticate + admin | `config.manage` |
| PUT | `/api/v1/admin/config/banners/:id` | config | authenticate + admin | `config.manage` |
| DELETE | `/api/v1/admin/config/banners/:id` | config | authenticate + admin | `config.manage` |
| GET | `/api/v1/admin/config/learn-more` | config | authenticate + admin | `config.manage` |
| PUT | `/api/v1/admin/config/learn-more/:slug` | config | authenticate + admin | `config.manage` |
| GET | `/api/v1/admin/config/pages` | config | authenticate + admin | `config.manage` |
| PUT | `/api/v1/admin/config/pages/:slug` | config | authenticate + admin | `config.manage` |
| GET | `/api/v1/admin/config/notification-templates` | config | authenticate + admin | `config.manage` |
| PUT | `/api/v1/admin/config/notification-templates/:template_key` | config | authenticate + admin | `config.manage` |
| GET | `/api/v1/admin/config/milestone-templates` | config | authenticate + admin | `config.manage` |
| PUT | `/api/v1/admin/config/milestone-templates/:id` | config | authenticate + admin | `config.manage` |
| GET | `/api/v1/requirements/admin/summary` | requirements | authenticate + admin | `requirements.review` |
| GET | `/api/v1/requirements/admin` | requirements | authenticate + admin | `requirements.review` |
| GET | `/api/v1/requirements/admin/:id` | requirements | authenticate + admin | `requirements.review` |
| PATCH | `/api/v1/requirements/admin/:id` | requirements | authenticate + admin | `requirements.review` |
| POST | `/api/v1/requirements/admin/:id/notes` | requirements | authenticate + admin | `requirements.review` |
| POST | `/api/v1/requirements/admin/:id/request-changes` | requirements | authenticate + admin | `requirements.review` |
| POST | `/api/v1/requirements/admin/:id/estimate` | requirements | authenticate + admin | `requirements.review` |
| POST | `/api/v1/requirements/admin/:id/approve` | requirements | authenticate + admin | `requirements.review` |
| POST | `/api/v1/requirements/admin/:id/reject` | requirements | authenticate + admin | `requirements.review` |
| PATCH | `/api/v1/requirements/admin/:id/deadline` | requirements | authenticate + admin | `requirements.review` |
| POST | `/api/v1/requirements/admin/:id/cancel` | requirements | authenticate + admin | `requirements.review` |
| GET | `/api/v1/bids/admin/summary` | bids | authenticate + admin | `bids.verify` |
| GET | `/api/v1/bids/admin/pending` | bids | authenticate + admin | `bids.verify` |
| GET | `/api/v1/bids/admin` | bids | authenticate + admin | `bids.verify` |
| GET | `/api/v1/bids/admin/:id` | bids | authenticate + admin | `bids.verify` |
| POST | `/api/v1/bids/admin/:id/approve` | bids | authenticate + admin | `bids.verify` |
| POST | `/api/v1/bids/admin/:id/reject` | bids | authenticate + admin | `bids.verify` |
| PATCH | `/api/v1/bids/admin/requirements/:id/extend-bidding` | bids | authenticate + admin | `bids.verify` |
| GET | `/api/v1/projects/admin/summary` | projects | authenticate + admin | `projects.manage` |
| GET | `/api/v1/projects/admin` | projects | authenticate + admin | `projects.manage` |
| GET | `/api/v1/projects/admin/:code/agreement` | projects | authenticate + admin | `projects.manage` |
| GET | `/api/v1/projects/admin/:code` | projects | authenticate + admin | `projects.manage` |
| POST | `/api/v1/projects/admin/:code/reassign-vendor` | projects | authenticate + admin | `projects.manage` |
| GET | `/api/v1/chat/admin/project/:code` | chat | authenticate + admin | `projects.manage` |
| GET | `/api/v1/payments/admin/summary` | payments | authenticate + admin | `payments.verify` |
| GET | `/api/v1/payments/admin/pending` | payments | authenticate + admin | `payments.verify` |
| GET | `/api/v1/payments/admin` | payments | authenticate + admin | `payments.verify` |
| POST | `/api/v1/payments/admin/:id/verify` | payments | authenticate + admin | `payments.verify` |
| POST | `/api/v1/payments/admin/:id/reject` | payments | authenticate + admin | `payments.verify` |
| GET | `/api/v1/payments/admin/ledger` | payments | authenticate + admin | `payments.verify` |
| GET | `/api/v1/payments/admin/invoices` | payments | authenticate + admin | `payments.verify` |
| GET | `/api/v1/payments/admin/refunds` | payments | authenticate + admin | `payments.verify` |
| POST | `/api/v1/payments/admin/refund` | payments | authenticate + admin | `payments.verify` |
| GET | `/api/v1/payments/admin/settlements` | payments | authenticate + admin | `settlements.release` |
| POST | `/api/v1/payments/admin/settlements/release` | payments | authenticate + admin | `settlements.release` |
| GET | `/api/v1/payments/admin/wallets` | payments | authenticate + admin | `settlements.release` |
| GET | `/api/v1/payments/admin/wallets/:vendorId` | payments | authenticate + admin | `settlements.release` |
| GET | `/api/v1/issues/admin/summary` | issues | authenticate + admin | `issues.manage` |
| GET | `/api/v1/issues/admin/assignees` | issues | authenticate + admin | `issues.manage` |
| GET | `/api/v1/issues/admin` | issues | authenticate + admin | `issues.manage` |
| GET | `/api/v1/issues/admin/:id` | issues | authenticate + admin | `issues.manage` |
| POST | `/api/v1/issues/admin/:id/assign` | issues | authenticate + admin | `issues.manage` |
| POST | `/api/v1/issues/admin/:id/status` | issues | authenticate + admin | `issues.manage` |
| POST | `/api/v1/issues/admin/:id/resolve` | issues | authenticate + admin | `issues.manage` |
| POST | `/api/v1/issues/admin/:id/mediate` | issues | authenticate + admin | `issues.manage` |
| GET | `/api/v1/support/admin/tickets` | support | authenticate + admin | `issues.manage` |
| PATCH | `/api/v1/support/admin/tickets/:id` | support | authenticate + admin | `issues.manage` |
| GET | `/api/v1/dlp/admin` | dlp | authenticate + admin | `dlp.manage` |
| GET | `/api/v1/dlp/admin/escalated` | dlp | authenticate + admin | `dlp.manage` |
| POST | `/api/v1/dlp/admin/:id/decide` | dlp | authenticate + admin | `dlp.manage` |
| POST | `/api/v1/dlp/admin/:id/genuine` | dlp | authenticate + admin | `dlp.manage` |
| POST | `/api/v1/dlp/admin/:id/fraud` | dlp | authenticate + admin | `dlp.manage` |
| GET | `/api/v1/amc/admin/plans` | amc | authenticate + admin | `dlp.manage` |
| POST | `/api/v1/amc/admin/plans` | amc | authenticate + admin | `dlp.manage` |
| PUT | `/api/v1/amc/admin/plans/:id` | amc | authenticate + admin | `dlp.manage` |
| GET | `/api/v1/amc/admin/subscriptions` | amc | authenticate + admin | `dlp.manage` |
| POST | `/api/v1/amc/admin/subscriptions/:id/assign-vendor` | amc | authenticate + admin | `dlp.manage` |
| GET | `/api/v1/amc/admin/reports` | amc | authenticate + admin | `dlp.manage` |
| GET | `/api/v1/ads/admin/slots` | ads | authenticate + admin | `ads.manage` |
| POST | `/api/v1/ads/admin/slots` | ads | authenticate + admin | `ads.manage` |
| PUT | `/api/v1/ads/admin/slots/:id` | ads | authenticate + admin | `ads.manage` |
| DELETE | `/api/v1/ads/admin/slots/:id` | ads | authenticate + admin | `ads.manage` |
| GET | `/api/v1/ads/admin/campaigns` | ads | authenticate + admin | `ads.manage` |
| POST | `/api/v1/ads/admin/campaigns` | ads | authenticate + admin | `ads.manage` |
| PUT | `/api/v1/ads/admin/campaigns/:id` | ads | authenticate + admin | `ads.manage` |
| PATCH | `/api/v1/ads/admin/campaigns/:id/status` | ads | authenticate + admin | `ads.manage` |
| DELETE | `/api/v1/ads/admin/campaigns/:id` | ads | authenticate + admin | `ads.manage` |
| GET | `/api/v1/reports/customers` | reports | authenticate + admin | `reports.view` |
| GET | `/api/v1/reports/vendors` | reports | authenticate + admin | `reports.view` |
| GET | `/api/v1/reports/requirements` | reports | authenticate + admin | `reports.view` |
| GET | `/api/v1/reports/projects` | reports | authenticate + admin | `reports.view` |
| GET | `/api/v1/reports/payments` | reports | authenticate + admin | `reports.view` + `payments.verify` |
| GET | `/api/v1/reports/settlements` | reports | authenticate + admin | `reports.view` + `settlements.release` |
| GET | `/api/v1/reports/gst` | reports | authenticate + admin | `reports.view` + `payments.verify` |
| GET | `/api/v1/reports/dlp-amc` | reports | authenticate + admin | `reports.view` |
| GET | `/api/v1/reports/platform-usage` | reports | authenticate + admin | `reports.view` |

## Public, Customer, Vendor & Shared Routes

| Method | Full Path | Module | Access / Role Guard |
|---|---|---|---|
| GET | `/api/v1/health` | core | Public |
| POST | `/api/v1/auth/send-otp` | auth | Public (rate limited) |
| POST | `/api/v1/auth/verify-otp` | auth | Public (rate limited) |
| POST | `/api/v1/auth/admin/login` | auth | Public (rate limited, `is_admin=1`) |
| POST | `/api/v1/auth/refresh` | auth | Public (refresh token) |
| POST | `/api/v1/auth/select-role` | auth | `authenticate` (`role_select` token) |
| POST | `/api/v1/auth/logout` | auth | `authenticate` |
| GET | `/api/v1/auth/me` | auth | `authenticate` |
| POST | `/api/v1/auth/switch-role` | auth | `authenticate` |
| GET | `/api/v1/public/settings` | config | Public |
| GET | `/api/v1/public/categories` | config | Public |
| GET | `/api/v1/public/banners` | config | Public |
| GET | `/api/v1/public/learn-more/:slug` | config | Public |
| GET | `/api/v1/public/pages/:slug` | config | Public |
| GET | `/api/v1/public/milestone-templates` | config | Public |
| GET | `/api/v1/public/locations` | config | Public |
| GET | `/api/v1/ads/active` | ads | Public |
| GET | `/api/v1/amc/config` | amc | Public |
| GET | `/api/v1/amc/plans` | amc | Public |
| GET | `/api/v1/reviews/vendor/:vendorId` | reviews | `optionalAuth` |
| * | `/api/v1/customer/*` | users | `authenticate` + `requireRole('customer')` |
| * | `/api/v1/vendor/*` | vendors | `authenticate` + `requireRole('vendor')` + `loadVendor` + `checkVendorSuspension` (+ `requireApprovedVendor` on saved opportunities) |
| POST, GET, PUT, DELETE | `/api/v1/requirements/*` (customer paths) | requirements | `authenticate` + `requireRole('customer')` |
| GET, POST, PUT, DELETE | `/api/v1/bids/opportunities/*`, `/bids/mine`, `/bids`, `/bids/:id` | bids | `authenticate` + `requireRole('vendor')` + `requireApprovedVendor` |
| GET, POST, DELETE | `/api/v1/bids/requirement/*`, `/bids/vendor/:vendorId/profile`, `/bids/:id/shortlist\|reject\|request-info\|finalize` | bids | `authenticate` + `requireRole('customer')` |
| GET, POST, PATCH | `/api/v1/projects/vendor/*`, `/:code/updates`, `/:code/milestones/:id`, `/:code/schedule` | projects | `authenticate` + `requireRole('vendor')` |
| POST | `/api/v1/projects/:code/cancel` | projects | `authenticate` + `requireRole('customer')` |
| GET, POST | `/api/v1/projects/`, `/:code`, `/:code/agreement`, `/:code/documents` | projects | `authenticate` (participant or `projects.manage` check in service) |
| GET, POST | `/api/v1/chat/threads*` | chat | `authenticate` (thread participant check in service) |
| POST | `/api/v1/payments/webhook` | payments | Payment gateway signature verification |
| GET, POST | `/api/v1/payments/vendor/*` | payments | `authenticate` + `requireRole('vendor')` |
| POST | `/api/v1/payments/milestone/*`, `/schedules/:scheduleId/pay` | payments | `authenticate` + `requireRole('customer')` |
| GET, POST | `/api/v1/payments/mine`, `/invoices*`, `/project/:code`, `/fee` | payments | `authenticate` (owner / finance check in service) |
| POST | `/api/v1/completion/:code/request\|resend\|verify` | completion | `authenticate` + `requireRole('vendor')` |
| GET, POST | `/api/v1/completion/:code/otp`, `/:code/withhold` | completion | `authenticate` + `requireRole('customer')` |
| GET | `/api/v1/completion/:code` | completion | `authenticate` (project participant or admin) |
| GET, POST, PUT | `/api/v1/reviews/mine`, `/reviews`, `/reviews/:id` | reviews | `authenticate` + `requireRole('customer')` |
| POST | `/api/v1/reviews/:id/reply` | reviews | `authenticate` + `requireRole('vendor')` |
| GET | `/api/v1/reviews/project/:code` | reviews | `authenticate` |
| POST | `/api/v1/issues/` | issues | `authenticate` + `requireRole('customer')` |
| GET, POST | `/api/v1/issues/*` (participant paths) | issues | `authenticate` (issue participant check in service) |
| GET, POST | `/api/v1/support/tickets` | support | `authenticate` |
| GET, POST | `/api/v1/dlp/records`, `/projects`, `/requests`, `/requests/:id/confirm\|reject-resolution` | dlp | `authenticate` + `requireRole('customer')` |
| GET, PATCH, POST | `/api/v1/dlp/assigned`, `/requests/:id/review\|resolve\|respond` | dlp | `authenticate` + `requireRole('vendor')` |
| GET | `/api/v1/dlp/requests`, `/requests/:id` | dlp | `authenticate` (owner/vendor/admin check in service) |
| POST, GET | `/api/v1/amc/subscribe`, `/requirements*`, `/subscriptions`, `/subscriptions/:id/schedule-visit\|renew` | amc | `authenticate` + `requireRole('customer')` |
| GET, POST | `/api/v1/amc/assigned`, `/visits/:id/schedule\|complete` | amc | `authenticate` + `requireRole('vendor')` |
| GET | `/api/v1/amc/subscriptions/:id`, `/visits/:id/report` | amc | `authenticate` (owner/vendor/admin check in service) |
| GET, PATCH, PUT | `/api/v1/notifications/*` | notifications | `authenticate` |
| GET | `/api/v1/files/:folder/:filename` | files | `authenticate` + folder/ownership/permission check |

## Role-to-Permission Matrix (Seeded in `001_settings.sql`)

- **`super_admin`**: All 18 permissions (`dashboard.view`, `customers.manage`, `vendors.kyc.review`, `requirements.review`, `bids.verify`, `projects.manage`, `payments.verify`, `settlements.release`, `issues.manage`, `dlp.manage`, `landbank.manage`, `b2b.manage`, `financing.manage`, `ads.manage`, `reports.view`, `config.manage`, `roles.manage`, `audit.view`).
- **`marketplace_admin`**: `dashboard.view`, `customers.manage`, `vendors.kyc.review`, `requirements.review`, `bids.verify`, `projects.manage`, `issues.manage`, `dlp.manage`, `landbank.manage`, `b2b.manage`, `reports.view`. (Blocked from `payments.verify`, `settlements.release`, `ads.manage`, `config.manage`, `roles.manage` -> HTTP `403`).
- **`finance_admin`**: `dashboard.view`, `payments.verify`, `settlements.release`, `reports.view`. (Blocked from marketplace operations -> HTTP `403`).
