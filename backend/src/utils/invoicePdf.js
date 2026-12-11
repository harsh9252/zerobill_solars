import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { UPLOAD_ROOT } from '../middlewares/upload.js';

function formatMoney(val) {
  const n = Number(val || 0);
  return `INR ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(dt = new Date()) {
  return new Date(dt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

const INVOICE_TYPE_LABELS = {
  customer_receipt: 'TAX INVOICE / PAYMENT RECEIPT',
  platform_fee: 'PLATFORM FEE TAX INVOICE',
  settlement: 'VENDOR SETTLEMENT STATEMENT',
  amc: 'AMC SERVICE INVOICE',
  other: 'FEE PAYMENT RECEIPT',
};

/**
 * Generates an Invoice / Receipt PDF under UPLOAD_ROOT/invoices/.
 * Returns { filePath, fullPath, originalName, sizeBytes }.
 */
export async function generateInvoicePdf({
  invoiceNo,
  invoiceType = 'customer_receipt',
  projectCode = null,
  feeType = null,
  issuedAt = new Date(),
  billedToName = 'Customer',
  billedToPhone = null,
  billedToEmail = null,
  billedToGst = null,
  description = 'Marketplace Payment',
  method = 'online',
  reference = null,
  subtotal = 0,
  gstPercent = 0,
  gstAmount = 0,
  total = 0,
  note = null,
}) {
  const folder = path.join(UPLOAD_ROOT, 'invoices');
  fs.mkdirSync(folder, { recursive: true });

  const safeNo = String(invoiceNo).replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = `${safeNo}.pdf`;
  const fullPath = path.join(folder, filename);
  const relFilePath = `invoices/${filename}`;

  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const stream = fs.createWriteStream(fullPath);

    doc.on('error', reject);
    stream.on('error', reject);
    stream.on('finish', resolve);

    doc.pipe(stream);

    // Header
    doc
      .fontSize(18)
      .fillColor('#007E3E')
      .text('ZERO BILL ENERGY (ZBE)', { align: 'left' })
      .fontSize(10)
      .fillColor('#4B5563')
      .text('Eleva8CXM Pvt. Ltd. — Solar & Battery Marketplace', { align: 'left' });

    doc.moveDown(0.5);
    doc
      .strokeColor('#E5E7EB')
      .lineWidth(1)
      .moveTo(50, doc.y)
      .lineTo(545, doc.y)
      .stroke();
    doc.moveDown(0.8);

    // Invoice Title & Meta
    doc
      .fontSize(13)
      .fillColor('#111827')
      .text(INVOICE_TYPE_LABELS[invoiceType] || 'PAYMENT RECEIPT');
    doc.moveDown(0.3);
    doc
      .fontSize(10)
      .fillColor('#374151')
      .text(`Invoice No: ${invoiceNo}`)
      .text(`Issued On: ${formatDate(issuedAt)}`)
      .text(`Project / Ref: ${projectCode || (feeType ? feeType.replace(/_/g, ' ').toUpperCase() : 'N/A')}`)
      .text(`Payment Method: ${String(method || 'online').toUpperCase()}${reference ? `   |   Ref: ${reference}` : ''}`);
    doc.moveDown(0.8);

    // Billed To
    doc.fontSize(11).fillColor('#007E3E').text('BILLED TO');
    doc.moveDown(0.3);
    doc
      .fontSize(10)
      .fillColor('#111827')
      .text(billedToName || 'ZBE User');
    if (billedToPhone) doc.text(`Phone: ${billedToPhone}`);
    if (billedToEmail) doc.text(`Email: ${billedToEmail}`);
    if (billedToGst) doc.text(`GSTIN: ${billedToGst}`);
    doc.moveDown(1);

    // Line Item Summary
    doc.fontSize(11).fillColor('#007E3E').text('PAYMENT SUMMARY');
    doc.moveDown(0.4);

    const startY = doc.y;
    doc
      .rect(50, startY, 495, 24)
      .fill('#F3F4F6');
    doc
      .fillColor('#111827')
      .fontSize(9.5)
      .text('DESCRIPTION', 60, startY + 7, { width: 320 })
      .text('AMOUNT', 390, startY + 7, { width: 145, align: 'right' });

    let rowY = startY + 32;
    doc
      .fillColor('#111827')
      .fontSize(10)
      .text(description || 'Solar Marketplace Payment', 60, rowY, { width: 320 })
      .text(formatMoney(subtotal), 390, rowY, { width: 145, align: 'right' });

    rowY += 28;
    doc
      .strokeColor('#E5E7EB')
      .lineWidth(0.8)
      .moveTo(50, rowY)
      .lineTo(545, rowY)
      .stroke();

    rowY += 12;
    doc
      .fontSize(10)
      .fillColor('#374151')
      .text('Taxable Subtotal', 280, rowY, { width: 120, align: 'right' })
      .text(formatMoney(subtotal), 405, rowY, { width: 130, align: 'right' });

    rowY += 18;
    doc
      .text(`GST (${Number(gstPercent || 0)}%)`, 280, rowY, { width: 120, align: 'right' })
      .text(formatMoney(gstAmount), 405, rowY, { width: 130, align: 'right' });

    rowY += 20;
    doc
      .strokeColor('#D1D5DB')
      .lineWidth(1)
      .moveTo(280, rowY)
      .lineTo(545, rowY)
      .stroke();

    rowY += 10;
    doc
      .fontSize(12)
      .fillColor('#007E3E')
      .text('Total Paid', 280, rowY, { width: 120, align: 'right' })
      .text(formatMoney(total), 405, rowY, { width: 130, align: 'right' });

    if (note) {
      doc.moveDown(2);
      doc.fontSize(9).fillColor('#6B7280').text(`Note: ${note}`, 50);
    }

    doc.moveDown(2.5);
    doc
      .fontSize(8.5)
      .fillColor('#6B7280')
      .text(
        'This is a computer-generated invoice/receipt issued by Eleva8CXM Pvt. Ltd. (Zero Bill Energy Platform).',
        50,
        doc.y,
        { align: 'left' }
      );

    doc.end();
  });

  const stat = fs.statSync(fullPath);
  return {
    filePath: relFilePath,
    fullPath,
    originalName: filename,
    sizeBytes: stat.size,
  };
}
