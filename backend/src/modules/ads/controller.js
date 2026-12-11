import { ok, created, asyncHandler } from '../../utils/response.js';
import { parsePagination, paged } from '../../utils/pagination.js';
import { audit } from '../../services/audit.js';
import * as adsService from './service.js';

export const getActiveAds = asyncHandler(async (req, res) => {
  const items = await adsService.listActiveCampaigns({ placement: req.query.placement });
  ok(res, items, 'Active ads retrieved');
});

export const listSlots = asyncHandler(async (req, res) => {
  const items = await adsService.listSlots(req.query);
  ok(res, items, 'Ad slots retrieved');
});

export const createSlot = asyncHandler(async (req, res) => {
  const slot = await adsService.createSlot(req.body);
  await audit({
    actorId: req.user.id,
    action: 'ad_slot.create',
    entity: 'ad_slot',
    entityId: String(slot.id),
    after: slot,
    ip: req.ip,
  });
  created(res, slot, 'Ad slot created');
});

export const updateSlot = asyncHandler(async (req, res) => {
  const { before, after } = await adsService.updateSlot(req.params.id, req.body);
  await audit({
    actorId: req.user.id,
    action: 'ad_slot.update',
    entity: 'ad_slot',
    entityId: String(req.params.id),
    before,
    after,
    ip: req.ip,
  });
  ok(res, after, 'Ad slot updated');
});

export const deleteSlot = asyncHandler(async (req, res) => {
  const before = await adsService.deleteSlot(req.params.id);
  await audit({
    actorId: req.user.id,
    action: 'ad_slot.delete',
    entity: 'ad_slot',
    entityId: String(req.params.id),
    before,
    ip: req.ip,
  });
  ok(res, null, 'Ad slot deleted');
});

export const listCampaigns = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { status, slotId } = req.query;
  const { items, total } = await adsService.listCampaigns({ status, slotId, page, limit });
  paged(res, { items, page, limit, total, message: 'Ad campaigns retrieved' });
});

export const createCampaign = asyncHandler(async (req, res) => {
  const campaign = await adsService.createCampaign(req.user.id, req.body);
  await audit({
    actorId: req.user.id,
    action: 'ad_campaign.create',
    entity: 'ad_campaign',
    entityId: String(campaign.id),
    after: campaign,
    ip: req.ip,
  });
  created(res, campaign, 'Ad campaign created');
});

export const updateCampaign = asyncHandler(async (req, res) => {
  const { before, after } = await adsService.updateCampaign(req.params.id, req.body);
  await audit({
    actorId: req.user.id,
    action: 'ad_campaign.update',
    entity: 'ad_campaign',
    entityId: String(req.params.id),
    before,
    after,
    ip: req.ip,
  });
  ok(res, after, 'Ad campaign updated');
});

export const updateCampaignStatus = asyncHandler(async (req, res) => {
  const { before, after } = await adsService.updateCampaignStatus(req.params.id, req.body.status);
  await audit({
    actorId: req.user.id,
    action: 'ad_campaign.status',
    entity: 'ad_campaign',
    entityId: String(req.params.id),
    before,
    after,
    ip: req.ip,
  });
  ok(res, after, 'Ad campaign status updated');
});

export const deleteCampaign = asyncHandler(async (req, res) => {
  const before = await adsService.deleteCampaign(req.params.id);
  await audit({
    actorId: req.user.id,
    action: 'ad_campaign.delete',
    entity: 'ad_campaign',
    entityId: String(req.params.id),
    before,
    ip: req.ip,
  });
  ok(res, null, 'Ad campaign deleted');
});
