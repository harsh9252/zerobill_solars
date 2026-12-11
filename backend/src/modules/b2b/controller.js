import { ok, created, asyncHandler } from '../../utils/response.js';
import * as b2bService from './service.js';

export const getProfile = asyncHandler(async (req, res) => {
  const data = await b2bService.getB2bProfileService(req.vendor);
  ok(res, data, 'B2B profile loaded');
});

export const listListings = asyncHandler(async (req, res) => {
  const data = await b2bService.listListingsService(req.vendor, req.query);
  ok(res, data, 'B2B listings loaded');
});

export const createListing = asyncHandler(async (req, res) => {
  const data = await b2bService.createListingService(req.vendor, req.user.id, req.body, req.file);
  created(res, data, 'B2B listing created');
});

export const updateListing = asyncHandler(async (req, res) => {
  const data = await b2bService.updateListingService(req.vendor, req.params.id, req.body, req.file);
  ok(res, data, 'B2B listing updated');
});

export const deleteListing = asyncHandler(async (req, res) => {
  const data = await b2bService.deleteListingService(req.vendor, req.params.id);
  ok(res, data, 'B2B listing removed');
});

export const listRequirements = asyncHandler(async (req, res) => {
  const data = await b2bService.listRequirementsService(req.vendor, req.query);
  ok(res, data, 'B2B requirements loaded');
});

export const getRequirementDetail = asyncHandler(async (req, res) => {
  const data = await b2bService.getRequirementDetailService(req.vendor, req.params.id);
  ok(res, data, 'B2B requirement detail loaded');
});

export const createRequirement = asyncHandler(async (req, res) => {
  const data = await b2bService.createRequirementService(req.vendor, req.user.id, req.body, req.files);
  created(res, data, 'B2B requirement created');
});

export const saveRequirement = asyncHandler(async (req, res) => {
  const data = await b2bService.toggleSaveRequirementService(req.vendor, req.params.id, true);
  ok(res, data, 'Opportunity saved');
});

export const unsaveRequirement = asyncHandler(async (req, res) => {
  const data = await b2bService.toggleSaveRequirementService(req.vendor, req.params.id, false);
  ok(res, data, 'Opportunity removed from saved');
});

export const submitBid = asyncHandler(async (req, res) => {
  const data = await b2bService.submitBidService(req.vendor, req.params.id, req.body, req.files);
  created(res, data, 'B2B bid submitted');
});

export const updateBid = asyncHandler(async (req, res) => {
  const data = await b2bService.updateBidService(req.vendor, req.params.id, req.body, req.files);
  ok(res, data, 'B2B bid updated');
});

export const deleteBid = asyncHandler(async (req, res) => {
  const data = await b2bService.deleteBidService(req.vendor, req.params.id);
  ok(res, data, 'B2B bid withdrawn');
});

export const finalizeRequirement = asyncHandler(async (req, res) => {
  const data = await b2bService.finalizeRequirementService(req.vendor, req.params.id, req.body);
  created(res, data, 'B2B vendor finalized');
});

export const listOrders = asyncHandler(async (req, res) => {
  const data = await b2bService.listOrdersService(req.vendor, req.query);
  ok(res, data, 'B2B orders loaded');
});

export const payOrder = asyncHandler(async (req, res) => {
  const data = await b2bService.payOrderService(req.vendor, req.params.id, req.body);
  ok(res, data, 'B2B order paid');
});

export const disputeOrder = asyncHandler(async (req, res) => {
  const data = await b2bService.disputeOrderService(req.vendor, req.params.id, req.body, req.files);
  created(res, data, 'B2B dispute submitted');
});

export const reportB2b = asyncHandler(async (req, res) => {
  const data = await b2bService.reportB2bService(req.user.id, req.body);
  created(res, data, 'Report submitted');
});
