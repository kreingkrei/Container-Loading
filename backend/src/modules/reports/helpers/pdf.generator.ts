/* eslint-disable @typescript-eslint/no-var-requires */
import { generateRecommendations } from './recommendations.helper';

const PDFDocument = require('pdfkit');

const ACCENT = '#3b82f6';
const DARK_BG = '#1e293b';
const SAFE_C = '#22c55e';
const WARN_C = '#eab308';
const DANGER_C = '#ef4444';
const MUTED = '#64748b';
const LIGHT = '#f1f5f9';

function riskColor(level: string | null) {
  if (level === 'SAFE') return SAFE_C;
  if (level === 'DANGEROUS') return DANGER_C;
  return WARN_C;
}

function drawPageHeader(doc: any, company: string, title: string) {
  doc.rect(0, 0, 595, 56).fill(DARK_BG);
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(14)
    .text(title, 50, 14, { width: 350 });
  doc.fillColor(MUTED).font('Helvetica').fontSize(9)
    .text(company, 50, 33, { width: 350 });
  doc.fillColor(ACCENT).font('Helvetica').fontSize(9)
    .text(`Generated ${new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}`, 0, 33, { align: 'right', width: 545 });
  doc.moveDown(0);
}

function sectionHeading(doc: any, text: string, y?: number) {
  const sy = y ?? doc.y;
  doc.rect(50, sy, 495, 22).fill('#0f172a');
  doc.fillColor(ACCENT).font('Helvetica-Bold').fontSize(9)
    .text(text.toUpperCase(), 58, sy + 7, { characterSpacing: 1 });
  doc.y = sy + 30;
}

function kv(doc: any, label: string, value: string, x: number, y: number, w = 220) {
  doc.fillColor(MUTED).font('Helvetica').fontSize(8).text(label, x, y);
  doc.fillColor('#e2e8f0').font('Helvetica-Bold').fontSize(9).text(value || '—', x, y + 11, { width: w });
}

function scoreBar(doc: any, x: number, y: number, w: number, value: number, color: string) {
  doc.rect(x, y, w, 6).fill('#1e293b');
  doc.rect(x, y, Math.round((Math.min(100, Math.max(0, value)) / 100) * w), 6).fill(color);
}

export async function generatePlanPdf(plan: any): Promise<typeof PDFDocument> {
  const company = process.env.REPORT_COMPANY_NAME || 'Cargo Loading Optimizer';
  const doc = new PDFDocument({ margin: 50, size: 'A4', bufferPages: true });

  const shipment = plan.shipment || {};
  const container = shipment.container || {};
  const rColor = riskColor(plan.riskLevel);
  const score = Math.round(plan.overallRiskScore ?? 0);
  const recs = generateRecommendations(plan);

  // ── Cover Page ─────────────────────────────────────────────────────────────

  // Full dark background
  doc.rect(0, 0, 595, 842).fill('#0f172a');
  // Accent top bar
  doc.rect(0, 0, 595, 5).fill(ACCENT);

  // Company
  doc.fillColor(ACCENT).font('Helvetica-Bold').fontSize(10)
    .text(company.toUpperCase(), 50, 70, { align: 'center', width: 495, characterSpacing: 2 });

  // Title
  doc.fillColor('#f8fafc').font('Helvetica-Bold').fontSize(30)
    .text('Loading Plan Report', 50, 110, { align: 'center', width: 495 });

  // Divider
  doc.strokeColor(ACCENT).lineWidth(1).moveTo(220, 165).lineTo(375, 165).stroke();

  // Shipment name
  doc.fillColor('#94a3b8').font('Helvetica').fontSize(13)
    .text(shipment.name || 'Shipment Report', 50, 180, { align: 'center', width: 495 });

  // Container
  doc.fillColor(MUTED).font('Helvetica').fontSize(9)
    .text(
      `Container: ${container.name || '-'}  |  ${container.length ?? '-'}×${container.width ?? '-'}×${container.height ?? '-'} cm`,
      50, 205, { align: 'center', width: 495 }
    );

  // Risk score big display
  if (plan.riskLevel) {
    doc.roundedRect(212, 245, 170, 50, 8).fill(rColor + '25');
    doc.fillColor(rColor).font('Helvetica-Bold').fontSize(11)
      .text(plan.riskLevel, 212, 255, { align: 'center', width: 170 });
    doc.fillColor('#f8fafc').font('Helvetica-Bold').fontSize(9)
      .text('RISK LEVEL', 212, 272, { align: 'center', width: 170, characterSpacing: 1 });
  }

  // Score number
  doc.fillColor(rColor).font('Helvetica-Bold').fontSize(48)
    .text(`${score}`, 50, 320, { align: 'center', width: 495 });
  doc.fillColor(MUTED).font('Helvetica').fontSize(10)
    .text('/ 100  Overall Risk Score', 50, 378, { align: 'center', width: 495 });

  // Key metrics row
  const metrics = [
    { label: 'Volume Util.', val: `${(plan.volumeUtilization ?? 0).toFixed(1)}%` },
    { label: 'Items Loaded', val: `${plan.loadedItems ?? 0} / ${plan.totalItems ?? 0}` },
    {
      label: 'Total Weight',
      val: `${(((plan.weightLeft ?? 0) + (plan.weightRight ?? 0))).toFixed(0)} kg`,
    },
  ];
  const mW = 148, mGap = 25, mStartX = 50;
  metrics.forEach((m, i) => {
    const mx = mStartX + i * (mW + mGap);
    doc.roundedRect(mx, 430, mW, 60, 6).fill('#1e293b');
    doc.fillColor(MUTED).font('Helvetica').fontSize(8)
      .text(m.label, mx, 443, { align: 'center', width: mW });
    doc.fillColor('#f8fafc').font('Helvetica-Bold').fontSize(20)
      .text(m.val, mx, 458, { align: 'center', width: mW });
  });

  // Recommendations on cover
  if (recs.length > 0) {
    const recStartY = 520;
    doc.rect(50, recStartY, 495, 1).fill('#1e293b');
    doc.fillColor(MUTED).font('Helvetica-Bold').fontSize(9)
      .text('KEY RECOMMENDATIONS', 50, recStartY + 10, { characterSpacing: 1 });
    recs.slice(0, 4).forEach((r, i) => {
      doc.fillColor('#94a3b8').font('Helvetica').fontSize(9)
        .text(`• ${r}`, 50, recStartY + 28 + i * 16, { width: 495 });
    });
  }

  // Footer
  const now = new Date();
  doc.fillColor('#334155').font('Helvetica').fontSize(8)
    .text(
      `${company}  |  ${now.toLocaleString('en-US', { dateStyle: 'long' })}${shipment.user ? `  |  Prepared by ${shipment.user.name}` : ''}`,
      50, 800, { align: 'center', width: 495 }
    );
  doc.rect(0, 837, 595, 5).fill(ACCENT);

  // ── Page 2: Shipment & Container Details ──────────────────────────────────

  doc.addPage({ size: 'A4', margin: 50 });
  doc.rect(0, 0, 595, 842).fill('#0a0f1a');

  drawPageHeader(doc, company, shipment.name || 'Loading Plan Report');
  doc.y = 75;

  sectionHeading(doc, 'Shipment Information');
  const siY = doc.y;
  kv(doc, 'Shipment Name', shipment.name, 50, siY);
  kv(doc, 'Status', shipment.status || '-', 290, siY);
  kv(doc, 'Description', shipment.description || '-', 50, siY + 35, 480);
  kv(doc, 'Created By', shipment.user?.name || '-', 50, siY + 70);
  kv(doc, 'Notes', shipment.notes || '-', 290, siY + 70, 255);
  doc.y = siY + 100;

  sectionHeading(doc, 'Container Specifications');
  const cY = doc.y;
  kv(doc, 'Container Name', container.name, 50, cY);
  kv(doc, 'Internal Dimensions (L × W × H)', `${container.length} × ${container.width} × ${container.height} cm`, 290, cY);
  kv(doc, 'Max Payload', `${container.maxWeight ?? '-'} kg`, 50, cY + 35);
  kv(doc, 'Volume', `${((container.length ?? 0) * (container.width ?? 0) * (container.height ?? 0) / 1_000_000).toFixed(2)} m³`, 290, cY + 35);
  doc.y = cY + 70;

  sectionHeading(doc, 'Loading Summary');
  const lsY = doc.y;
  const summaryData = [
    ['Volume Utilization', `${(plan.volumeUtilization ?? 0).toFixed(2)}%`],
    ['Weight Utilization', `${(plan.weightUtilization ?? 0).toFixed(2)}%`],
    ['Total Items', `${plan.totalItems ?? 0}`],
    ['Loaded Items', `${plan.loadedItems ?? 0}`],
    ['Not Loaded', `${plan.notLoadedItems ?? 0}`],
  ];
  summaryData.forEach(([label, val], i) => {
    const col = i < 3 ? 0 : 1;
    const row = i < 3 ? i : i - 3;
    const sx = 50 + col * 250;
    const sy = lsY + row * 28;
    doc.fillColor(MUTED).font('Helvetica').fontSize(8).text(label, sx, sy);
    doc.fillColor('#e2e8f0').font('Helvetica-Bold').fontSize(10).text(val, sx, sy + 10);
  });
  doc.y = lsY + 100;

  // ── Risk Assessment on page 2 ─────────────────────────────────────────────

  sectionHeading(doc, 'Risk Assessment');
  const raY = doc.y;

  // Overall score bar
  doc.fillColor(MUTED).font('Helvetica').fontSize(8).text('Overall Risk Score', 50, raY);
  doc.fillColor(rColor).font('Helvetica-Bold').fontSize(16).text(`${score} / 100`, 50, raY + 10);
  scoreBar(doc, 50, raY + 33, 300, score, rColor);
  doc.fillColor(rColor).font('Helvetica-Bold').fontSize(9).text(`${plan.riskLevel || '—'}`, 360, raY + 10);
  doc.y = raY + 50;

  const subScores = [
    { label: 'Weight Balance (35%)', val: plan.weightBalanceScore },
    { label: 'Center of Gravity (25%)', val: plan.centerOfGravityScore },
    { label: 'Stack Safety (25%)', val: plan.stackSafetyScore },
    { label: 'Constraint Safety (15%)', val: plan.constraintSafetyScore },
  ];
  subScores.forEach((ss, i) => {
    const sy = doc.y + i * 26;
    const sVal = ss.val ?? 0;
    const sColor = sVal >= 80 ? SAFE_C : sVal >= 50 ? WARN_C : DANGER_C;
    doc.fillColor(MUTED).font('Helvetica').fontSize(8).text(ss.label, 50, sy);
    doc.fillColor(sColor).font('Helvetica-Bold').fontSize(8).text(`${Math.round(sVal)}`, 430, sy);
    scoreBar(doc, 50, sy + 11, 370, sVal, sColor);
  });
  doc.y += subScores.length * 26 + 10;

  // Risk notes
  if (Array.isArray(plan.riskNotes) && plan.riskNotes.length > 0) {
    sectionHeading(doc, 'Risk Notes');
    plan.riskNotes.forEach((note: string) => {
      doc.fillColor('#94a3b8').font('Helvetica').fontSize(9)
        .text(`• ${note}`, 50, doc.y, { width: 495 });
      doc.moveDown(0.3);
    });
  }

  // ── Weight Balance ─────────────────────────────────────────────────────────

  const lrTotal = (plan.weightLeft ?? 0) + (plan.weightRight ?? 0);
  const frTotal = (plan.weightFront ?? 0) + (plan.weightRear ?? 0);

  if (lrTotal > 0 || frTotal > 0) {
    doc.moveDown(0.5);
    sectionHeading(doc, 'Weight Balance');
    const wbY = doc.y;

    if (lrTotal > 0) {
      const leftPct = Math.round(((plan.weightLeft ?? 0) / lrTotal) * 100);
      doc.fillColor(MUTED).font('Helvetica').fontSize(8).text('Left / Right Balance', 50, wbY);
      doc.fillColor('#e2e8f0').font('Helvetica-Bold').fontSize(8)
        .text(`L ${leftPct}%  |  R ${100 - leftPct}%  (${lrTotal.toFixed(1)} kg total)`, 200, wbY);
      // Bar
      const barW = 400;
      doc.rect(50, wbY + 12, barW, 8).fill('#1e293b');
      doc.rect(50, wbY + 12, Math.round((leftPct / 100) * barW), 8).fill('#3b82f6');
      doc.rect(50 + Math.round((leftPct / 100) * barW), wbY + 12, barW - Math.round((leftPct / 100) * barW), 8).fill('#818cf8');
      doc.y = wbY + 28;
    }

    if (frTotal > 0) {
      const frontPct = Math.round(((plan.weightFront ?? 0) / frTotal) * 100);
      doc.fillColor(MUTED).font('Helvetica').fontSize(8).text('Front / Rear Balance', 50, doc.y);
      doc.fillColor('#e2e8f0').font('Helvetica-Bold').fontSize(8)
        .text(`F ${frontPct}%  |  R ${100 - frontPct}%`, 200, doc.y);
      const barW = 400;
      doc.rect(50, doc.y + 12, barW, 8).fill('#1e293b');
      doc.rect(50, doc.y + 12, Math.round((frontPct / 100) * barW), 8).fill('#10b981');
      doc.rect(50 + Math.round((frontPct / 100) * barW), doc.y + 12, barW - Math.round((frontPct / 100) * barW), 8).fill('#2dd4bf');
      doc.y += 28;
    }
  }

  // ── Page 3: Item List ──────────────────────────────────────────────────────

  doc.addPage({ size: 'A4', margin: 50 });
  doc.rect(0, 0, 595, 842).fill('#0a0f1a');
  drawPageHeader(doc, company, 'Item List');
  doc.y = 75;

  sectionHeading(doc, 'All Items in Loading Plan');

  const colX = [50, 195, 270, 335, 385, 440, 490];
  const colW = [140, 70, 60, 45, 50, 45, 55];
  const headers = ['Item Name', 'Dimensions', 'Weight', 'Qty', 'Position', 'Seq.', 'Status'];

  // Table header
  doc.rect(50, doc.y, 495, 16).fill('#0f172a');
  headers.forEach((h, i) => {
    doc.fillColor(ACCENT).font('Helvetica-Bold').fontSize(7)
      .text(h, colX[i], doc.y + 5, { width: colW[i] });
  });
  doc.y += 20;

  // Rows
  const planItems = (plan.planItems || []).sort((a: any, b: any) => a.loadingOrder - b.loadingOrder);
  planItems.forEach((pi: any, idx: number) => {
    if (doc.y > 780) {
      doc.addPage({ size: 'A4', margin: 50 });
      doc.rect(0, 0, 595, 842).fill('#0a0f1a');
      drawPageHeader(doc, company, 'Item List (continued)');
      doc.y = 75;
    }

    const item = pi.shipmentItem?.item || {};
    const rowBg = idx % 2 === 0 ? '#0f172a' : '#111827';
    doc.rect(50, doc.y, 495, 14).fill(rowBg);

    const statusColor = pi.isLoaded ? SAFE_C : DANGER_C;
    doc.fillColor('#cbd5e1').font('Helvetica').fontSize(7)
      .text(item.name || '-', colX[0], doc.y + 4, { width: colW[0] - 4 });
    doc.fillColor(MUTED).font('Helvetica').fontSize(7)
      .text(`${pi.placedLength}×${pi.placedWidth}×${pi.placedHeight}`, colX[1], doc.y + 4);
    doc.text(`${item.weight ?? '-'} kg`, colX[2], doc.y + 4);
    doc.text(`${pi.quantity ?? 1}`, colX[3], doc.y + 4);
    doc.text(pi.isLoaded ? `${pi.posX?.toFixed(0)},${pi.posY?.toFixed(0)},${pi.posZ?.toFixed(0)}` : '-', colX[4], doc.y + 4);
    doc.text(pi.isLoaded ? `${pi.loadingOrder}` : '-', colX[5], doc.y + 4);
    doc.fillColor(statusColor).font('Helvetica-Bold').fontSize(7)
      .text(pi.isLoaded ? 'Loaded' : 'Skipped', colX[6], doc.y + 4);

    doc.y += 14;
  });

  // ── Page: Loading Sequence ─────────────────────────────────────────────────

  const sequenceItems = planItems.filter((pi: any) => pi.isLoaded)
    .sort((a: any, b: any) => a.loadingOrder - b.loadingOrder);

  if (sequenceItems.length > 0) {
    doc.addPage({ size: 'A4', margin: 50 });
    doc.rect(0, 0, 595, 842).fill('#0a0f1a');
    drawPageHeader(doc, company, 'Loading Sequence');
    doc.y = 75;

    sectionHeading(doc, 'Loading Order');

    const seqColX = [50, 100, 250, 325, 405, 470];
    const seqHeaders = ['Step', 'Item Name', 'Dimensions', 'Position (X,Y,Z)', 'Weight', 'Qty'];

    doc.rect(50, doc.y, 495, 16).fill('#0f172a');
    seqHeaders.forEach((h, i) => {
      doc.fillColor(ACCENT).font('Helvetica-Bold').fontSize(7)
        .text(h, seqColX[i], doc.y + 5, { width: 100 });
    });
    doc.y += 20;

    sequenceItems.forEach((pi: any, idx: number) => {
      if (doc.y > 780) {
        doc.addPage({ size: 'A4', margin: 50 });
        doc.rect(0, 0, 595, 842).fill('#0a0f1a');
        drawPageHeader(doc, company, 'Loading Sequence (continued)');
        doc.y = 75;
      }

      const item = pi.shipmentItem?.item || {};
      const rowBg = idx % 2 === 0 ? '#0f172a' : '#111827';
      doc.rect(50, doc.y, 495, 14).fill(rowBg);

      doc.fillColor(ACCENT).font('Helvetica-Bold').fontSize(8)
        .text(`${pi.loadingOrder}`, seqColX[0], doc.y + 3, { width: 45 });
      doc.fillColor('#cbd5e1').font('Helvetica').fontSize(7)
        .text(item.name || '-', seqColX[1], doc.y + 4, { width: 145 });
      doc.fillColor(MUTED).font('Helvetica').fontSize(7)
        .text(`${pi.placedLength}×${pi.placedWidth}×${pi.placedHeight}`, seqColX[2], doc.y + 4);
      doc.text(`${pi.posX?.toFixed(1)}, ${pi.posY?.toFixed(1)}, ${pi.posZ?.toFixed(1)}`, seqColX[3], doc.y + 4);
      doc.text(`${item.weight ?? '-'} kg`, seqColX[4], doc.y + 4);
      doc.text(`${pi.quantity ?? 1}`, seqColX[5], doc.y + 4);
      doc.y += 14;
    });
  }

  // Add page numbers
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc.fillColor(MUTED).font('Helvetica').fontSize(7)
      .text(
        `Page ${i - range.start + 1} of ${range.count}`,
        0, 826, { align: 'center', width: 595 }
      );
  }

  return doc;
}
