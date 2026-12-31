import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { loadVendor, checkVendorSuspension, requireApprovedVendor, requireBusinessAdmin } from '../../middlewares/vendor.js';
import { uploader } from '../../middlewares/upload.js';
import * as ctrl from './controller.js';

const router = Router();

// All vendor routes require authentication and vendor role
router.use(authenticate, requireRole('vendor'), loadVendor, checkVendorSuspension);

// Business type
router.put('/business-type', ctrl.updateBusinessType);

// Company details
router.put('/company', ctrl.updateCompany);

// Bank accounts (onboarding single + full CRUD)
router.put('/bank', ctrl.updateBank);
router.get('/bank-accounts', ctrl.listBankAccounts);
router.post('/bank-accounts', ctrl.addBankAccount);
router.put('/bank-accounts/:id', ctrl.editBankAccount);
router.patch('/bank-accounts/:id/primary', ctrl.setPrimaryBankAccount);
router.delete('/bank-accounts/:id', ctrl.deleteBankAccount);

// KYC documents
router.post('/kyc/documents', 
  uploader({ folder: 'kyc', types: 'document', maxMB: 10 }).single('file'),
  ctrl.uploadKycDocument
);
router.delete('/kyc/documents/:id', ctrl.deleteKycDocument);
router.post('/kyc/submit', ctrl.submitKyc);

// Status and profile
router.get('/status', ctrl.getStatus);
router.get('/profile', ctrl.getProfile);
router.put('/profile', ctrl.updateProfile);

// Service areas
router.get('/service-areas', ctrl.getServiceAreas);
router.put('/service-areas', ctrl.updateServiceAreas);

// Brands
router.get('/brands', ctrl.getBrands);
router.put('/brands', ctrl.updateBrands);

// Saved opportunities (saving/bookmarking opportunities requires approved KYC)
router.get('/saved-opportunities', ctrl.getSavedOpportunities);
router.post('/saved-opportunities/:requirementId', requireApprovedVendor, ctrl.saveOpportunity);
router.delete('/saved-opportunities/:requirementId', requireApprovedVendor, ctrl.unsaveOpportunity);

// Revenue
router.get('/revenue', ctrl.getRevenue);

// Disputes
router.get('/disputes', ctrl.getDisputes);
router.post('/disputes/:id/resolve', ctrl.resolveDispute);

// DLP requests
router.get('/dlp-requests', ctrl.getDlpRequests);
router.patch('/dlp-requests/:id/review', ctrl.reviewDlpRequest);
router.post('/dlp-requests/:id/resolve',
  uploader({ folder: 'dlp', types: 'document', maxMB: 10 }).array('files', 10),
  ctrl.resolveDlpRequest
);

// Reviews
router.get('/reviews', ctrl.getReviews);

// Language & Support
router.put('/language', ctrl.updateLanguage);
router.get('/support-tickets', ctrl.getSupportTickets);
router.post('/support-tickets', ctrl.createSupportTicket);

// Dashboard
router.get('/dashboard-summary', ctrl.getDashboardSummary);

// Internal employees (verified business accounts only)
router.get('/employees', requireApprovedVendor, ctrl.listEmployees);
router.post('/employees', requireApprovedVendor, requireBusinessAdmin, ctrl.addEmployee);
router.patch('/employees/:id', requireApprovedVendor, requireBusinessAdmin, ctrl.updateEmployee);
router.delete('/employees/:id', requireApprovedVendor, requireBusinessAdmin, ctrl.removeEmployee);

export default router;
