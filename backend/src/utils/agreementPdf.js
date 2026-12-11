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

/**
 * Generates a Project Agreement PDF under UPLOAD_ROOT/agreements/.
 * Returns { filePath, fullPath, originalName, sizeBytes }.
 */
export async function generateAgreementPdf({
  projectCode,
  version = 1,
  title,
  propertyType,
  systemType,
  capacityKw,
  totalAmount,
  platformFee,
  customer,
  vendor,
  bid,
  milestones = [],
  finalizedAt = new Date(),
}) {
  const folder = path.join(UPLOAD_ROOT, 'agreements');
  fs.mkdirSync(folder, { recursive: true });

  const safeCode = String(projectCode).replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = `${safeCode}-agreement-v${version}-${Date.now()}.pdf`;
  const fullPath = path.join(folder, filename);
  const relFilePath = `agreements/${filename}`;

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
      .text('Eleva8CXM Pvt. Ltd. — Solar & Battery Marketplace Project Agreement', { align: 'left' });

    doc.moveDown(0.5);
    doc
      .strokeColor('#E5E7EB')
      .lineWidth(1)
      .moveTo(50, doc.y)
      .lineTo(545, doc.y)
      .stroke();
    doc.moveDown(0.8);

    // Meta bar
    doc
      .fontSize(12)
      .fillColor('#111827')
      .text(`Project Code: ${projectCode}   |   Agreement Version: v${version}   |   Date: ${formatDate(finalizedAt)}`);
    doc.moveDown(0.8);

    // Parties
    doc.fontSize(11).fillColor('#007E3E').text('1. PARTIES TO THE AGREEMENT');
    doc.moveDown(0.3);
    doc
      .fontSize(10)
      .fillColor('#111827')
      .text(`Customer: ${customer?.fullName || 'Customer'}  (${customer?.phone || 'N/A'}${customer?.email ? `, ${customer.email}` : ''})`)
      .text(`Site Location: ${[customer?.city, customer?.state, customer?.pincode].filter(Boolean).join(', ') || 'India'}`)
      .moveDown(0.3)
      .text(`Vendor: ${vendor?.companyName || 'Vendor'}  (GST: ${vendor?.gstNumber || 'N/A'})`)
      .text(`Vendor Contact: ${vendor?.phone || 'N/A'}${vendor?.businessEmail ? `, ${vendor.businessEmail}` : ''} | ${[vendor?.city, vendor?.state].filter(Boolean).join(', ')}`);
    doc.moveDown(0.8);

    // Project & Bid Specs
    doc.fontSize(11).fillColor('#007E3E').text('2. PROJECT & TECHNICAL SPECIFICATIONS');
    doc.moveDown(0.3);
    doc
      .fontSize(10)
      .fillColor('#111827')
      .text(`Project Title: ${title || 'Solar Project'}`)
      .text(`Property Type: ${String(propertyType || 'residential').toUpperCase()}   |   System Type: ${systemType || 'Standard'}`)
      .text(`System Capacity: ${capacityKw ? `${capacityKw} kW` : 'As per requirement'}`)
      .text(`Contract Value: ${formatMoney(totalAmount)}`)
      .text(`ZBE Platform Fee: ${formatMoney(platformFee)}`);

    if (bid) {
      const specLines = [
        bid.panelBrand ? `Panel Brand: ${bid.panelBrand}` : null,
        bid.inverterBrand ? `Inverter Brand: ${bid.inverterBrand}` : null,
        bid.cableBrand ? `Cable Brand: ${bid.cableBrand}` : null,
        bid.batteryBrand ? `Battery Make: ${bid.batteryBrand}` : null,
        bid.warrantyYears ? `Warranty: ${bid.warrantyYears} Year(s)` : null,
        bid.installWeeks ? `Estimated Install Timeline: ${bid.installWeeks} Week(s)` : null,
        bid.monthlyPrice ? `Monthly AMC Price: ${formatMoney(bid.monthlyPrice)} (${bid.amcVisits || 0} visits/yr)` : null,
      ].filter(Boolean);
      for (const line of specLines) {
        doc.text(line);
      }
    }
    doc.moveDown(0.8);

    // Payment Milestones
    doc.fontSize(11).fillColor('#007E3E').text('3. PAYMENT MILESTONE SCHEDULE');
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor('#111827');
    if (milestones.length === 0) {
      doc.text('As per agreed project milestones.');
    } else {
      for (const m of milestones) {
        doc.text(
          `${m.seq}. ${m.title} — ${Number(m.percent)}% (${formatMoney(m.amount)})${m.isFinal ? ' [Released after Customer Handover OTP]' : ''}`
        );
        if (m.description) {
          doc.fontSize(9).fillColor('#6B7280').text(`   ${m.description}`).fontSize(10).fillColor('#111827');
        }
      }
    }
    doc.moveDown(0.8);

    // Key Terms
    doc.fontSize(11).fillColor('#007E3E').text('4. ESCROW, COMPLETION & DEFECT LIABILITY TERMS');
    doc.moveDown(0.3);
    doc
      .fontSize(9.5)
      .fillColor('#374151')
      .text('• All project payments are routed through Zero Bill Energy (ZBE) first and settled to the vendor net of applicable platform fees.')
      .text('• Project completion requires handover verification using the customer’s 4-digit Completion OTP.')
      .text('• A 12-month Defect Liability Period (DLP) commences upon verified project completion.')
      .text('• ZBE reserves the right to reassign the vendor in case of cancellation, non-response, or execution failure.');

    doc.moveDown(1.2);
    doc
      .fontSize(8.5)
      .fillColor('#6B7280')
      .text(`Generated electronically by Zero Bill Energy Platform • ${projectCode} • v${version}`);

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
