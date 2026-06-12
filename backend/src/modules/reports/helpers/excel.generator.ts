import * as ExcelJS from 'exceljs';
import { generateRecommendations } from './recommendations.helper';

const ACCENT = '3B82F6';
const DARK_BG = '1E293B';
const SAFE = '22C55E';
const WARN = 'EAB308';
const DANGER = 'EF4444';
const TEXT_COLOR = 'E2E8F0';
const MUTED_COLOR = '94A3B8';

function headerStyle(color = ACCENT): Partial<ExcelJS.Style> {
  return {
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${DARK_BG}` } },
    font: { bold: true, color: { argb: `FF${color}` }, size: 9 },
    alignment: { vertical: 'middle', wrapText: false },
    border: {
      bottom: { style: 'thin', color: { argb: `FF${color}` } },
    },
  };
}

function riskArgb(level: string | null) {
  if (level === 'SAFE') return `FF${SAFE}`;
  if (level === 'DANGEROUS') return `FF${DANGER}`;
  return `FF${WARN}`;
}

export async function generatePlanExcel(plan: any): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = process.env.REPORT_COMPANY_NAME || 'Cargo Loading Optimizer';
  workbook.created = new Date();

  const shipment = plan.shipment || {};
  const container = shipment.container || {};
  const recs = generateRecommendations(plan);
  const rColor = riskArgb(plan.riskLevel);

  // ── Sheet 1: Summary ───────────────────────────────────────────────────────

  const summary = workbook.addWorksheet('Summary', {
    properties: { tabColor: { argb: `FF${ACCENT}` } },
    views: [{ showGridLines: false }],
  });

  summary.getColumn('A').width = 32;
  summary.getColumn('B').width = 36;

  const addKV = (label: string, value: string | number, valueArgb = TEXT_COLOR) => {
    const row = summary.addRow([label, value ?? '—']);
    row.getCell(1).font = { color: { argb: `FF${MUTED_COLOR}` }, size: 9 };
    row.getCell(2).font = { bold: true, color: { argb: `FF${valueArgb}` }, size: 10 };
    row.height = 18;
  };

  summary.addRow(['Loading Plan Report']).getCell(1).font = {
    bold: true, size: 16, color: { argb: `FF${ACCENT}` },
  };
  summary.addRow([workbook.creator]).getCell(1).font = {
    size: 9, color: { argb: `FF${MUTED_COLOR}` },
  };
  summary.addRow([`Generated: ${new Date().toLocaleString()}`]).getCell(1).font = {
    italic: true, size: 9, color: { argb: `FF${MUTED_COLOR}` },
  };
  summary.addRow([]);

  summary.addRow(['SHIPMENT']).getCell(1).font = { bold: true, color: { argb: `FF${ACCENT}` }, size: 9 };
  addKV('Shipment Name', shipment.name);
  addKV('Status', shipment.status);
  addKV('Description', shipment.description || '-');
  addKV('Created By', shipment.user?.name || '-');
  summary.addRow([]);

  summary.addRow(['CONTAINER']).getCell(1).font = { bold: true, color: { argb: `FF${ACCENT}` }, size: 9 };
  addKV('Container Name', container.name);
  addKV('Dimensions (L × W × H)', `${container.length} × ${container.width} × ${container.height} cm`);
  addKV('Max Weight', `${container.maxWeight ?? '-'} kg`);
  summary.addRow([]);

  summary.addRow(['LOADING SUMMARY']).getCell(1).font = { bold: true, color: { argb: `FF${ACCENT}` }, size: 9 };
  addKV('Volume Utilization', `${(plan.volumeUtilization ?? 0).toFixed(2)}%`);
  addKV('Weight Utilization', `${(plan.weightUtilization ?? 0).toFixed(2)}%`);
  addKV('Total Items', plan.totalItems ?? 0);
  addKV('Loaded Items', plan.loadedItems ?? 0);
  addKV('Not Loaded', plan.notLoadedItems ?? 0);
  summary.addRow([]);

  summary.addRow(['RISK ASSESSMENT']).getCell(1).font = { bold: true, color: { argb: `FF${ACCENT}` }, size: 9 };
  addKV('Risk Level', plan.riskLevel || '—', plan.riskLevel === 'SAFE' ? SAFE : plan.riskLevel === 'DANGEROUS' ? DANGER : WARN);
  addKV('Overall Risk Score', plan.overallRiskScore != null ? Math.round(plan.overallRiskScore) : '—');
  addKV('Weight Balance Score', plan.weightBalanceScore != null ? Math.round(plan.weightBalanceScore) : '—');
  addKV('Center of Gravity Score', plan.centerOfGravityScore != null ? Math.round(plan.centerOfGravityScore) : '—');
  addKV('Stack Safety Score', plan.stackSafetyScore != null ? Math.round(plan.stackSafetyScore) : '—');
  addKV('Constraint Safety Score', plan.constraintSafetyScore != null ? Math.round(plan.constraintSafetyScore) : '—');
  summary.addRow([]);

  const lrTotal = (plan.weightLeft ?? 0) + (plan.weightRight ?? 0);
  const frTotal = (plan.weightFront ?? 0) + (plan.weightRear ?? 0);
  summary.addRow(['WEIGHT BALANCE']).getCell(1).font = { bold: true, color: { argb: `FF${ACCENT}` }, size: 9 };
  addKV('Left Weight', `${(plan.weightLeft ?? 0).toFixed(1)} kg (${lrTotal > 0 ? Math.round(((plan.weightLeft ?? 0) / lrTotal) * 100) : 50}%)`);
  addKV('Right Weight', `${(plan.weightRight ?? 0).toFixed(1)} kg (${lrTotal > 0 ? Math.round(((plan.weightRight ?? 0) / lrTotal) * 100) : 50}%)`);
  addKV('Front Weight', `${(plan.weightFront ?? 0).toFixed(1)} kg (${frTotal > 0 ? Math.round(((plan.weightFront ?? 0) / frTotal) * 100) : 50}%)`);
  addKV('Rear Weight', `${(plan.weightRear ?? 0).toFixed(1)} kg (${frTotal > 0 ? Math.round(((plan.weightRear ?? 0) / frTotal) * 100) : 50}%)`);
  summary.addRow([]);

  summary.addRow(['RECOMMENDATIONS']).getCell(1).font = { bold: true, color: { argb: `FF${ACCENT}` }, size: 9 };
  recs.forEach((r) => {
    const row = summary.addRow([`• ${r}`]);
    row.getCell(1).font = { size: 9, color: { argb: `FF${MUTED_COLOR}` } };
    row.getCell(1).alignment = { wrapText: true };
    row.height = 20;
  });

  // ── Sheet 2: Items ─────────────────────────────────────────────────────────

  const itemsSheet = workbook.addWorksheet('Items', {
    properties: { tabColor: { argb: `FF22C55E` } },
    views: [{ showGridLines: false }],
  });

  const itemCols = [
    { header: 'Item Name', key: 'name', width: 28 },
    { header: 'Length (cm)', key: 'length', width: 14 },
    { header: 'Width (cm)', key: 'width', width: 14 },
    { header: 'Height (cm)', key: 'height', width: 14 },
    { header: 'Weight (kg)', key: 'weight', width: 14 },
    { header: 'Color', key: 'color', width: 12 },
    { header: 'Can Rotate', key: 'canRotate', width: 12 },
    { header: 'Can Stack', key: 'canStack', width: 12 },
    { header: 'Fragile', key: 'fragile', width: 10 },
    { header: 'Heavy', key: 'heavy', width: 10 },
    { header: 'Quantity', key: 'quantity', width: 10 },
  ];
  itemsSheet.columns = itemCols;

  const itemHeaderRow = itemsSheet.getRow(1);
  itemCols.forEach((_, i) => {
    Object.assign(itemHeaderRow.getCell(i + 1), headerStyle());
  });
  itemHeaderRow.height = 20;

  const shipmentItems = shipment.shipmentItems || [];
  shipmentItems.forEach((si: any) => {
    const it = si.item || {};
    const row = itemsSheet.addRow({
      name: it.name,
      length: it.length,
      width: it.width,
      height: it.height,
      weight: it.weight,
      color: it.color || '-',
      canRotate: it.canRotate ? 'Yes' : 'No',
      canStack: it.canStack ? 'Yes' : 'No',
      fragile: it.fragile ? 'Yes' : 'No',
      heavy: it.heavy ? 'Yes' : 'No',
      quantity: si.quantity,
    });
    row.eachCell((cell) => {
      cell.font = { size: 9, color: { argb: `FF${TEXT_COLOR}` } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    });
  });

  // ── Sheet 3: Loading Plan ──────────────────────────────────────────────────

  const planSheet = workbook.addWorksheet('Loading Plan', {
    properties: { tabColor: { argb: `FF${ACCENT}` } },
    views: [{ showGridLines: false }],
  });

  const planCols = [
    { header: 'Item Name', key: 'name', width: 28 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Pos X', key: 'posX', width: 10 },
    { header: 'Pos Y', key: 'posY', width: 10 },
    { header: 'Pos Z', key: 'posZ', width: 10 },
    { header: 'L (placed)', key: 'placedL', width: 12 },
    { header: 'W (placed)', key: 'placedW', width: 12 },
    { header: 'H (placed)', key: 'placedH', width: 12 },
    { header: 'Weight', key: 'weight', width: 12 },
    { header: 'Qty', key: 'qty', width: 8 },
    { header: 'Loading Order', key: 'order', width: 14 },
  ];
  planSheet.columns = planCols;

  const planHeaderRow = planSheet.getRow(1);
  planCols.forEach((_, i) => Object.assign(planHeaderRow.getCell(i + 1), headerStyle()));
  planHeaderRow.height = 20;

  const planItems = (plan.planItems || []).sort((a: any, b: any) => a.loadingOrder - b.loadingOrder);
  planItems.forEach((pi: any) => {
    const item = pi.shipmentItem?.item || {};
    const row = planSheet.addRow({
      name: item.name || '-',
      status: pi.isLoaded ? 'Loaded' : 'Skipped',
      posX: pi.isLoaded ? +(pi.posX?.toFixed(2)) : '-',
      posY: pi.isLoaded ? +(pi.posY?.toFixed(2)) : '-',
      posZ: pi.isLoaded ? +(pi.posZ?.toFixed(2)) : '-',
      placedL: pi.placedLength,
      placedW: pi.placedWidth,
      placedH: pi.placedHeight,
      weight: item.weight,
      qty: pi.quantity ?? 1,
      order: pi.isLoaded ? pi.loadingOrder : '-',
    });
    const statusCell = row.getCell(2);
    statusCell.font = { bold: true, size: 9, color: { argb: pi.isLoaded ? `FF${SAFE}` : `FF${DANGER}` } };
    row.eachCell((cell, col) => {
      if (col !== 2) cell.font = { size: 9, color: { argb: `FF${TEXT_COLOR}` } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    });
  });

  // ── Sheet 4: Loading Sequence ──────────────────────────────────────────────

  const seqSheet = workbook.addWorksheet('Loading Sequence', {
    properties: { tabColor: { argb: 'FFA855F7' } },
    views: [{ showGridLines: false }],
  });

  const seqCols = [
    { header: 'Step', key: 'step', width: 8 },
    { header: 'Item Name', key: 'name', width: 28 },
    { header: 'Dimensions', key: 'dims', width: 22 },
    { header: 'Position (X, Y, Z)', key: 'pos', width: 22 },
    { header: 'Weight (kg)', key: 'weight', width: 14 },
    { header: 'Quantity', key: 'qty', width: 10 },
  ];
  seqSheet.columns = seqCols;

  const seqHeaderRow = seqSheet.getRow(1);
  seqCols.forEach((_, i) => Object.assign(seqHeaderRow.getCell(i + 1), headerStyle('A855F7')));
  seqHeaderRow.height = 20;

  planItems.filter((pi: any) => pi.isLoaded).forEach((pi: any) => {
    const item = pi.shipmentItem?.item || {};
    const row = seqSheet.addRow({
      step: pi.loadingOrder,
      name: item.name || '-',
      dims: `${pi.placedLength} × ${pi.placedWidth} × ${pi.placedHeight}`,
      pos: `${pi.posX?.toFixed(1)}, ${pi.posY?.toFixed(1)}, ${pi.posZ?.toFixed(1)}`,
      weight: item.weight,
      qty: pi.quantity ?? 1,
    });
    row.getCell(1).font = { bold: true, size: 9, color: { argb: `FFA855F7` } };
    row.eachCell((cell, col) => {
      if (col !== 1) cell.font = { size: 9, color: { argb: `FF${TEXT_COLOR}` } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    });
  });

  return workbook.xlsx.writeBuffer() as unknown as Promise<Buffer>;
}
