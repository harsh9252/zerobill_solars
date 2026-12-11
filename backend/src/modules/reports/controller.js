import { ok, asyncHandler } from '../../utils/response.js';
import { parsePagination } from '../../utils/pagination.js';
import { streamCsvResponse } from '../../utils/csv.js';
import * as reportsService from './service.js';

function makeReportHandler(reportKey, fetcher) {
  return asyncHandler(async (req, res) => {
    const { from, to, status, feeType, format = 'json' } = req.query;

    if (format === 'csv') {
      const result = await fetcher({ from, to, status, feeType, exportAll: true });
      const dateTag = new Date().toISOString().slice(0, 10);
      await streamCsvResponse(res, {
        filename: `zbe-${reportKey}-report-${dateTag}.csv`,
        columns: result.columns,
        rows: result.rows || null,
        fetchBatch: result.fetchBatch || null,
      });
      return;
    }

    const { page, limit } = parsePagination({ limit: 20, ...req.query });
    const result = await fetcher({ from, to, status, feeType, page, limit, exportAll: false });
    const totalPages = Math.ceil(result.total / limit);

    return ok(
      res,
      {
        report: reportKey,
        summary: result.summary,
        items: result.items,
        pagination: {
          page,
          limit,
          total: result.total,
          totalPages,
          hasMore: page < totalPages,
        },
        filters: { from: from || null, to: to || null, status: status || null, feeType: feeType || null },
      },
      'Report generated'
    );
  });
}

export const customersReport = makeReportHandler('customers', reportsService.getCustomersReport);
export const vendorsReport = makeReportHandler('vendors', reportsService.getVendorsReport);
export const requirementsReport = makeReportHandler('requirements', reportsService.getRequirementsReport);
export const projectsReport = makeReportHandler('projects', reportsService.getProjectsReport);
export const paymentsReport = makeReportHandler('payments', reportsService.getPaymentsReport);
export const settlementsReport = makeReportHandler('settlements', reportsService.getSettlementsReport);
export const gstReport = makeReportHandler('gst', reportsService.getGstReport);
export const dlpAmcReport = makeReportHandler('dlp-amc', reportsService.getDlpAmcReport);
export const platformUsageReport = makeReportHandler('platform-usage', reportsService.getPlatformUsageReport);
