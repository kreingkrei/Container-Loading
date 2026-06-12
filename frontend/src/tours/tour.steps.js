import { TOUR_TYPES } from './tour.constants.js';

// Each step: { element, popover, route? }
// route = navigate before trying to highlight this element

const OVERVIEW_STEPS = [
  {
    popover: {
      title: 'ยินดีต้อนรับสู่ Cargo Loading Optimizer 🚀',
      description: 'ระบบจัดการการบรรจุสินค้าในตู้คอนเทนเนอร์อย่างชาญฉลาด\nเราจะพาคุณทัวร์ฟีเจอร์หลักทั้งหมดในไม่กี่นาที',
    },
  },
  {
    element: '[data-tour-id="sidebar-shipments"]',
    route: '/',
    popover: {
      title: 'เมนู Shipments',
      description: 'จัดการการจัดส่งทั้งหมด — สร้าง, แก้ไข, ติดตามสถานะ',
      side: 'right',
    },
  },
  {
    element: '[data-tour-id="sidebar-items"]',
    route: '/',
    popover: {
      title: 'เมนู Items',
      description: 'คลังสินค้า — กำหนดขนาด น้ำหนัก และข้อจำกัดของแต่ละประเภทสินค้า',
      side: 'right',
    },
  },
  {
    element: '[data-tour-id="sidebar-reports"]',
    route: '/',
    popover: {
      title: 'เมนู Reports',
      description: 'ดูรายงาน, Export PDF/Excel และแชร์ลิงก์สาธารณะ',
      side: 'right',
    },
  },
  {
    element: '[data-tour-id="dashboard-kpis"]',
    route: '/',
    popover: {
      title: 'Dashboard KPIs',
      description: 'ภาพรวมตัวเลขสำคัญ: จำนวน Shipments, สินค้า, Containers',
    },
  },
  {
    element: '[data-tour-id="dashboard-recent-plans"]',
    route: '/',
    popover: {
      title: 'Shipments ล่าสุด',
      description: 'รายการ Shipments ล่าสุด — คลิกเพื่อเข้าดูรายละเอียด',
    },
  },
];

const SHIPMENT_FLOW_STEPS = [
  {
    popover: {
      title: 'กระบวนการจัดส่ง',
      description: 'มาดูวิธีสร้าง Shipment → เพิ่มสินค้า → รันการ Optimize กัน',
    },
  },
  {
    element: '[data-tour-id="shipment-list"]',
    route: '/shipments',
    popover: {
      title: 'รายการ Shipments',
      description: 'Shipments ทั้งหมดของคุณ พร้อมสถานะ: DRAFT, OPTIMIZED, CONFIRMED, SHIPPED',
    },
  },
  {
    element: '[data-tour-id="shipment-create"]',
    route: '/shipments',
    popover: {
      title: 'สร้าง Shipment ใหม่',
      description: 'คลิกปุ่มนี้เพื่อสร้าง Shipment พร้อมเลือก Container ที่จะใช้บรรจุสินค้า',
      side: 'left',
    },
  },
  {
    element: '[data-tour-id="shipment-detail"]',
    route: '/shipments',
    popover: {
      title: 'รายละเอียด Shipment',
      description: 'คลิก Shipment ใดก็ได้เพื่อดูรายละเอียด — รายการสินค้า, Container ที่เลือก, น้ำหนักรวม',
    },
  },
  {
    element: '[data-tour-id="shipment-add-item"]',
    route: '/shipments',
    popover: {
      title: 'เพิ่มสินค้าใน Shipment',
      description: 'เลือกประเภทสินค้าและจำนวนที่ต้องการบรรจุ',
      side: 'left',
    },
  },
  {
    element: '[data-tour-id="shipment-optimize"]',
    route: '/shipments',
    popover: {
      title: 'Optimize การบรรจุ',
      description: 'กดปุ่มนี้เพื่อให้ AI คำนวณตำแหน่งวางสินค้าที่ดีที่สุด ใช้เวลาไม่ถึง 2 วินาที',
      side: 'left',
    },
  },
];

const VIEWER_3D_STEPS = [
  {
    popover: {
      title: '3D Viewer',
      description: 'ดูตำแหน่งสินค้าในตู้คอนเทนเนอร์แบบ 3 มิติ แบบ Interactive',
    },
  },
  {
    element: '[data-tour-id="loadplan-viewer"]',
    popover: {
      title: 'Interactive 3D Viewer',
      description: 'ลาก (Rotate), เลื่อน Scroll (Zoom), Shift+ลาก (Pan)\nแต่ละสีคือประเภทสินค้าที่แตกต่างกัน',
    },
  },
  {
    element: '[data-tour-id="viewer-controls"]',
    popover: {
      title: 'ตัวเลือกการแสดงผล',
      description: 'เปิด/ปิด: Center of Gravity marker, Heatmap น้ำหนัก, Fragile highlight',
      side: 'left',
    },
  },
  {
    element: '[data-tour-id="viewer-cog"]',
    popover: {
      title: 'Center of Gravity',
      description: 'จุดสีแดงแสดงจุดศูนย์ถ่วงของน้ำหนักทั้งหมดในตู้ — ควรอยู่ใกล้กลางตู้',
      side: 'left',
    },
  },
  {
    element: '[data-tour-id="viewer-playback"]',
    popover: {
      title: 'Loading Sequence Playback',
      description: 'กด Play เพื่อดูลำดับการวางสินค้าทีละชิ้น ตามลำดับ LIFO (สินค้าที่ขนออกก่อนอยู่ด้านบน)',
      side: 'left',
    },
  },
  {
    element: '[data-tour-id="risk-score-card"]',
    popover: {
      title: 'Risk Score',
      description: 'คะแนน 4 มิติ: Weight Balance, CoG, Stack Safety, Constraint Safety\nSAFE (0-40) / WARNING (41-70) / DANGEROUS (71-100)',
      side: 'left',
    },
  },
  {
    element: '[data-tour-id="weight-balance-panel"]',
    popover: {
      title: 'Weight Balance',
      description: 'การกระจายน้ำหนัก ซ้าย/ขวา และ หน้า/หลัง ของตู้คอนเทนเนอร์',
      side: 'left',
    },
  },
];

const REPORT_STEPS = [
  {
    popover: {
      title: 'Reports & Export',
      description: 'ดูรายงานสรุป, ส่งออกเป็น PDF/Excel และสร้างลิงก์แชร์',
    },
  },
  {
    element: '[data-tour-id="reports-dashboard"]',
    route: '/reports',
    popover: {
      title: 'Reports Dashboard',
      description: 'รายการรายงานของ Shipments ทั้งหมดที่ผ่านการ Optimize แล้ว',
    },
  },
  {
    element: '[data-tour-id="report-export-pdf"]',
    popover: {
      title: 'Export PDF',
      description: 'สร้าง PDF 4 หน้า: ปกรายงาน, การวิเคราะห์ความเสี่ยง, รายการสินค้า, ลำดับการบรรจุ',
      side: 'left',
    },
  },
  {
    element: '[data-tour-id="report-export-excel"]',
    popover: {
      title: 'Export Excel',
      description: 'Workbook 4 Sheet: Summary, Items, Loading Plan, Loading Sequence',
      side: 'left',
    },
  },
  {
    element: '[data-tour-id="report-share-link"]',
    popover: {
      title: 'Share Link',
      description: 'สร้างลิงก์สาธารณะ (ไม่ต้อง Login) อายุ 7 วัน — เปิดในโหมด Incognito ก็ดูได้',
      side: 'left',
    },
  },
  {
    element: '[data-tour-id="report-snapshot"]',
    popover: {
      title: 'Save Snapshot',
      description: 'บันทึก Snapshot เพื่อเปรียบเทียบ Plan เวอร์ชันต่างๆ — ดู Delta ของ Risk Score และ Volume Util',
      side: 'left',
    },
  },
];

// Full demo = union of all steps, deduplicated by element
const FULL_DEMO_STEPS = [
  {
    popover: {
      title: 'Full Demo Tour 🚀',
      description: 'ทัวร์ครบทุกฟีเจอร์ตั้งแต่ต้นจนจบ ใช้เวลาประมาณ 7 นาที',
    },
  },
  ...OVERVIEW_STEPS.slice(1),
  ...SHIPMENT_FLOW_STEPS.slice(1),
  ...VIEWER_3D_STEPS.slice(1),
  ...REPORT_STEPS.slice(1),
];

export const TOUR_STEPS = {
  [TOUR_TYPES.OVERVIEW]: OVERVIEW_STEPS,
  [TOUR_TYPES.SHIPMENT_FLOW]: SHIPMENT_FLOW_STEPS,
  [TOUR_TYPES.VIEWER_3D]: VIEWER_3D_STEPS,
  [TOUR_TYPES.REPORT]: REPORT_STEPS,
  [TOUR_TYPES.FULL_DEMO]: FULL_DEMO_STEPS,
};
