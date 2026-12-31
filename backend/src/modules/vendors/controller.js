// Vendor onboarding, KYC, and profile management controllers
import { badRequest, ok, created } from '../../utils/response.js';
import * as vendorService from './service.js';
import * as schema from './schema.js';

/** PUT /api/v1/vendor/business-type */
export async function updateBusinessType(req, res, next) {
  try {
    const data = schema.businessTypeSchema.parse(req.body);
    const vendorId = req.vendor.id;

    const result = await vendorService.updateBusinessType(vendorId, data.type);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** PUT /api/v1/vendor/company */
export async function updateCompany(req, res, next) {
  try {
    const data = schema.companyDetailsSchema.parse(req.body);
    const vendorId = req.vendor.id;

    const result = await vendorService.updateCompanyDetails(vendorId, data);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** PUT /api/v1/vendor/bank */
export async function updateBank(req, res, next) {
  try {
    const data = schema.bankAccountSchema.parse(req.body);
    const vendorId = req.vendor.id;

    const result = await vendorService.updateBankAccount(vendorId, data);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/vendor/kyc/documents */
export async function uploadKycDocument(req, res, next) {
  try {
    if (!req.file) {
      throw badRequest('No file uploaded');
    }

    const { docType, title } = req.body;
    if (!docType) {
      throw badRequest('docType is required');
    }

    const vendorId = req.vendor.id;
    const result = await vendorService.uploadKycDocument(vendorId, req.file, docType, title);
    
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/v1/vendor/kyc/documents/:id */
export async function deleteKycDocument(req, res, next) {
  try {
    const { id } = req.params;
    const vendorId = req.vendor.id;

    const result = await vendorService.deleteKycDocument(vendorId, parseInt(id, 10));
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/vendor/kyc/submit */
export async function submitKyc(req, res, next) {
  try {
    const vendorId = req.vendor.id;
    const result = await vendorService.submitKyc(vendorId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** GET /api/v1/vendor/status */
export async function getStatus(req, res, next) {
  try {
    const vendorId = req.vendor.id;
    const result = await vendorService.getKycStatus(vendorId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** GET /api/v1/vendor/service-areas */
export async function getServiceAreas(req, res, next) {
  try {
    const vendorId = req.vendor.id;
    const result = await vendorService.getServiceAreas(vendorId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** PUT /api/v1/vendor/service-areas */
export async function updateServiceAreas(req, res, next) {
  try {
    const data = schema.serviceAreasSchema.parse(req.body);
    const vendorId = req.vendor.id;

    const result = await vendorService.updateServiceAreas(vendorId, data);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** GET /api/v1/vendor/brands */
export async function getBrands(req, res, next) {
  try {
    const vendorId = req.vendor.id;
    const result = await vendorService.getBrands(vendorId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** PUT /api/v1/vendor/brands */
export async function updateBrands(req, res, next) {
  try {
    const data = schema.brandsSchema.parse(req.body);
    const vendorId = req.vendor.id;

    const result = await vendorService.updateBrands(vendorId, data);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** GET /api/v1/vendor/profile */
export async function getProfile(req, res, next) {
  try {
    const vendorId = req.vendor.id;
    const result = await vendorService.getProfile(vendorId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** PUT /api/v1/vendor/profile */
export async function updateProfile(req, res, next) {
  try {
    const data = schema.profileSchema.parse(req.body);
    const vendorId = req.vendor.id;

    const result = await vendorService.updateProfile(vendorId, data);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** GET /api/v1/vendor/dashboard-summary */
export async function getDashboardSummary(req, res, next) {
  try {
    const vendorId = req.vendor.id;
    const result = await vendorService.getDashboardSummary(vendorId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** GET /api/v1/vendor/bank-accounts */
export async function listBankAccounts(req, res, next) {
  try {
    const accounts = await vendorService.listBankAccounts(req.vendor.id);
    res.json({ success: true, data: { accounts } });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/vendor/bank-accounts */
export async function addBankAccount(req, res, next) {
  try {
    const data = schema.bankAccountSchema.parse(req.body);
    const result = await vendorService.addBankAccount(req.vendor.id, data);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** PUT /api/v1/vendor/bank-accounts/:id */
export async function editBankAccount(req, res, next) {
  try {
    const data = schema.updateBankAccountSchema.parse(req.body);
    const result = await vendorService.editBankAccount(req.vendor.id, parseInt(req.params.id, 10), data);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/v1/vendor/bank-accounts/:id/primary */
export async function setPrimaryBankAccount(req, res, next) {
  try {
    const result = await vendorService.setPrimaryBankAccount(req.vendor.id, parseInt(req.params.id, 10));
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/v1/vendor/bank-accounts/:id */
export async function deleteBankAccount(req, res, next) {
  try {
    const result = await vendorService.deleteBankAccount(req.vendor.id, parseInt(req.params.id, 10));
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** GET /api/v1/vendor/saved-opportunities */
export async function getSavedOpportunities(req, res, next) {
  try {
    const data = await vendorService.getSavedOpportunities(req.vendor.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/vendor/saved-opportunities/:requirementId */
export async function saveOpportunity(req, res, next) {
  try {
    const data = await vendorService.toggleSavedOpportunity(req.vendor.id, parseInt(req.params.requirementId, 10), true);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/v1/vendor/saved-opportunities/:requirementId */
export async function unsaveOpportunity(req, res, next) {
  try {
    const data = await vendorService.toggleSavedOpportunity(req.vendor.id, parseInt(req.params.requirementId, 10), false);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

/** GET /api/v1/vendor/revenue */
export async function getRevenue(req, res, next) {
  try {
    const data = await vendorService.getRevenue(req.vendor.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

/** GET /api/v1/vendor/disputes */
export async function getDisputes(req, res, next) {
  try {
    const disputes = await vendorService.getDisputes(req.vendor.id, req.user.id);
    res.json({ success: true, data: { disputes } });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/vendor/disputes/:id/resolve */
export async function resolveDispute(req, res, next) {
  try {
    const { note } = schema.resolveIssueSchema.parse(req.body || {});
    const result = await vendorService.resolveDispute(req.vendor.id, req.user.id, parseInt(req.params.id, 10), note);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** GET /api/v1/vendor/dlp-requests */
export async function getDlpRequests(req, res, next) {
  try {
    const requests = await vendorService.getDlpRequests(req.vendor.id);
    res.json({ success: true, data: { requests } });
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/v1/vendor/dlp-requests/:id/review */
export async function reviewDlpRequest(req, res, next) {
  try {
    const result = await vendorService.reviewDlpRequest(req.vendor.id, parseInt(req.params.id, 10));
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/vendor/dlp-requests/:id/resolve */
export async function resolveDlpRequest(req, res, next) {
  try {
    const note = req.body?.note || '';
    const files = req.files || [];
    const result = await vendorService.resolveDlpRequest(req.vendor.id, parseInt(req.params.id, 10), files, note);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** GET /api/v1/vendor/reviews */
export async function getReviews(req, res, next) {
  try {
    const data = await vendorService.getReviews(req.vendor.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

/** PUT /api/v1/vendor/language */
export async function updateLanguage(req, res, next) {
  try {
    const data = schema.languageSchema.parse(req.body);
    const result = await vendorService.updateLanguage(req.user.id, data.language);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** GET /api/v1/vendor/support-tickets */
export async function getSupportTickets(req, res, next) {
  try {
    const tickets = await vendorService.getSupportTickets(req.user.id);
    res.json({ success: true, data: { tickets } });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/vendor/support-tickets */
export async function createSupportTicket(req, res, next) {
  try {
    const data = schema.supportTicketSchema.parse(req.body);
    const ticket = await vendorService.createSupportTicket(req.user.id, data);
    res.status(201).json({ success: true, data: { ticket } });
  } catch (err) {
    next(err);
  }
}

// ============================================================
// Internal Employees
// ============================================================

export const listEmployees = async (req, res, next) => {
  try {
    const employees = await vendorService.listEmployees(req.vendor.id);
    return ok(res, {
      employees,
      isBusinessOwner: Boolean(req.isBusinessOwner),
      employeeRole: req.employeeRole || 'owner',
    });
  } catch (err) {
    next(err);
  }
};

export const addEmployee = async (req, res, next) => {
  try {
    const employee = await vendorService.addEmployee(req.vendor.id, req.user.id, req.body);
    return created(res, { employee }, 'Employee added successfully');
  } catch (err) {
    next(err);
  }
};

export const updateEmployee = async (req, res, next) => {
  try {
    const employee = await vendorService.updateEmployee(req.vendor.id, req.params.id, req.body);
    return ok(res, { employee }, 'Employee updated');
  } catch (err) {
    next(err);
  }
};

export const removeEmployee = async (req, res, next) => {
  try {
    const result = await vendorService.removeEmployee(req.vendor.id, req.params.id);
    return ok(res, result, 'Employee removed');
  } catch (err) {
    next(err);
  }
};
