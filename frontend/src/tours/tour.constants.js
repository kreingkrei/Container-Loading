export const TOUR_TYPES = {
  OVERVIEW: 'overview',
  SHIPMENT_FLOW: 'shipment_flow',
  VIEWER_3D: 'viewer_3d',
  REPORT: 'report',
  FULL_DEMO: 'full_demo',
};

export const TOUR_META = {
  [TOUR_TYPES.OVERVIEW]: {
    label: 'ภาพรวมระบบ',
    description: 'แนะนำหน้าหลักและเมนูนำทาง',
    icon: '🗺️',
    estimatedTime: '2 นาที',
  },
  [TOUR_TYPES.SHIPMENT_FLOW]: {
    label: 'กระบวนการจัดส่ง',
    description: 'สร้าง Shipment → เพิ่มสินค้า → Optimize',
    icon: '📦',
    estimatedTime: '3 นาที',
  },
  [TOUR_TYPES.VIEWER_3D]: {
    label: '3D Viewer',
    description: 'ดูตำแหน่งสินค้าในตู้คอนเทนเนอร์',
    icon: '🎲',
    estimatedTime: '2 นาที',
  },
  [TOUR_TYPES.REPORT]: {
    label: 'รายงานและส่งออก',
    description: 'ดูรายงาน, Export PDF/Excel, แชร์ลิงก์',
    icon: '📊',
    estimatedTime: '2 นาที',
  },
  [TOUR_TYPES.FULL_DEMO]: {
    label: 'Demo ครบวงจร',
    description: 'ทัวร์ทุกฟีเจอร์ตั้งแต่ต้นจนจบ',
    icon: '🚀',
    estimatedTime: '7 นาที',
  },
};
