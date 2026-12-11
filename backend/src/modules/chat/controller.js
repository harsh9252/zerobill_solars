import { ok, created, asyncHandler } from '../../utils/response.js';
import * as chatService from './service.js';

function collectUploadedFiles(req) {
  if (Array.isArray(req.files)) return req.files;
  if (req.files && typeof req.files === 'object') {
    return Object.values(req.files).flat();
  }
  if (req.file) return [req.file];
  return [];
}

export const listThreads = asyncHandler(async (req, res) => {
  const threads = await chatService.listMyThreads(req.user, req.query);
  ok(res, { threads }, 'Chat threads retrieved');
});

export const getMessages = asyncHandler(async (req, res) => {
  const data = await chatService.getThreadMessages(req.user, Number(req.params.id), req.query);
  ok(res, data, 'Messages retrieved');
});

export const sendMessage = asyncHandler(async (req, res) => {
  const files = collectUploadedFiles(req);
  const message = await chatService.sendThreadMessage(req.user, Number(req.params.id), req.body, files);
  created(res, message, 'Message sent');
});

export const markRead = asyncHandler(async (req, res) => {
  const data = await chatService.markThreadRead(
    req.user,
    Number(req.params.id),
    req.body?.lastReadMessageId
  );
  ok(res, data, 'Thread marked as read');
});

export const adminGetProjectChat = asyncHandler(async (req, res) => {
  const data = await chatService.getAdminProjectChat(req.params.code, req.user);
  ok(res, data, 'Project chat history retrieved');
});
