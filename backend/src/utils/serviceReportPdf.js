import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { UPLOAD_ROOT } from '../middlewares/upload.js';

function formatDate(dt = new Date()) {
  if (!dt) return '—';
  return new Date(dt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Generates an AMC Service Report PDF under UPLOAD_ROOT/amc/.
 * Returns { filePath, fullPath, originalName, sizeBytes }.
 */
export async function generateServiceReportPdf({
  contractCode,
  visitNo,
  siteName,
  capacityKw,
  propertyType,
  city,
  state,
  customerName,
  vendorName,
  reason,
  scheduledOn,
  completedOn,
  summary,
  checklist = [],
}) {
  const folder = path.join(UPLOAD_ROOT, 'amc');
  fs.mkdirSync(folder, { recursive: true });

  const safeCode = String(contractCode || 'AMC').replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = `service-report-${safeCode}-v${visitNo}-${Date.now()}.pdf`;
  const fullPath = path.join(folder, filename);
  const relFilePath = `amc/${filename}`;

  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const stream = fs.createWriteStream(fullPath);

    doc.on('error', reject);
    stream.on('error', reject);
    stream.on('finish', resolve);

    doc.pipe(stream);

    doc
      .fontSize(18)
      .fillColor('#007E3E')
      .text('ZERO BILL ENERGY (ZBE)', { align: 'left' })
      .fontSize(10)
      .fillColor('#4B5563')
      .text('Eleva8CXM Pvt. Ltd. — Annual Maintenance Service Report', { align: 'left' });

    doc.moveDown(0.5);
    doc
      .strokeColor('#E5E7EB')
      .lineWidth(1)
      .moveTo(50, doc.y)
      .lineTo(545, doc.y)
      .stroke();
    doc.moveDown(0.8);

    doc
      .fontSize(14)
      .fillColor('#111827')
      .text(`Service Report — Visit #${visitNo}`);
    doc
      .fontSize(10)
      .fillColor('#4B5563')
      .text(`Contract Code: ${contractCode}`)
      .text(`Completed On: ${formatDate(completedOn || new Date())}`)
      .text(`Scheduled On: ${scheduledOn ? formatDate(scheduledOn) : 'N/A'}`);

    doc.moveDown(0.8);
    doc.fontSize(11).fillColor('#111827').text('Site & Contract Details', { underline: true });
    doc.moveDown(0.3);
    doc
      .fontSize(10)
      .fillColor('#374151')
      .text(`Site Name: ${siteName || 'Solar System'}`)
      .text(`Customer: ${customerName || 'Customer'}`)
      .text(`Service Vendor: ${vendorName || 'Assigned Vendor'}`)
      .text(`Capacity / Type: ${capacityKw ? `${capacityKw} kW` : 'N/A'} • ${propertyType || 'Solar'}`)
      .text(`Location: ${[city, state].filter(Boolean).join(', ') || 'N/A'}`)
      .text(`Visit Purpose: ${reason || 'Routine Maintenance'}`);

    doc.moveDown(0.8);
    doc.fontSize(11).fillColor('#111827').text('Work Summary & Observations', { underline: true });
    doc.moveDown(0.3);
    doc
      .fontSize(10)
      .fillColor('#1F2937')
      .text(summary || 'Routine inspection, cleaning, and performance check completed.', {
        width: 495,
      });

    if (Array.isArray(checklist) && checklist.length > 0) {
      doc.moveDown(0.8);
      doc.fontSize(11).fillColor('#111827').text('Checklist Items', { underline: true });
      doc.moveDown(0.3);
      for (const item of checklist) {
        const label = typeof item === 'string' ? item : `${item.label || item.name}: ${item.status || 'Checked'}`;
        doc.fontSize(10).fillColor('#374151').text(`• ${label}`);
      }
    }

    doc.moveDown(1.5);
    doc
      .fontSize(9)
      .fillColor('#6B7280')
      .text('Generated automatically by Zero Bill Energy (ZBE) Platform.', { align: 'center' });

    doc.end();
  });

  const stat = fs.statSync(fullPath);
  return {
    filePath: relFilePath,
    fullPath,
    originalName: `AMC-${safeCode}-Visit-${visitNo}-Report.pdf`,
    sizeBytes: stat.size,
  };
}
