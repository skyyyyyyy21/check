// 文件说明：模拟业务数据：分类、设备、预约与用户资料
import type { Category, Equipment, Reservation, UserProfile } from '@/types'

export const categories: Category[] = [
  { id: 'electronic', name: '电子测量', glyph: '◈', accent: '#6d8cff' },
  { id: 'computing', name: '计算设备', glyph: '▣', accent: '#a78bfa' },
  { id: 'mechanical', name: '机械工具', glyph: '⌘', accent: '#fbbf24' },
  { id: 'optics', name: '光学器材', glyph: '◎', accent: '#22d3ee' }
]

export const equipmentList: Equipment[] = [
  {
    id: 'EQ-1001',
    name: '数字示波器',
    model: 'DSO-2104',
    categoryId: 'electronic',
    categoryName: '电子测量',
    glyph: '◈',
    accent: '#6d8cff',
    status: 'available',
    location: '实验楼 A301',
    department: '电子工程实验室',
    stock: 8,
    available: 5,
    rating: 4.9,
    description:
      '四通道数字存储示波器，带宽 100MHz，适用于电路信号观测与波形分析，配备自动测量与波形存储功能。',
    specs: [
      { label: '带宽', value: '100 MHz' },
      { label: '通道数', value: '4 通道' },
      { label: '采样率', value: '1 GSa/s' },
      { label: '显示屏', value: '7 英寸 TFT' }
    ],
    tags: ['高精度', '波形存储', '自动测量']
  },
  {
    id: 'EQ-1002',
    name: '精密万用表',
    model: 'UT-61E',
    categoryId: 'electronic',
    categoryName: '电子测量',
    glyph: '◈',
    accent: '#6d8cff',
    status: 'available',
    location: '实验楼 A301',
    department: '电子工程实验室',
    stock: 12,
    available: 9,
    rating: 4.8,
    description: '五位半高精度数字万用表，支持电压、电流、电阻及通断测量，适合精密电路调试。',
    specs: [
      { label: '精度', value: '5½ 位' },
      { label: '直流电压', value: '1000 V' },
      { label: '电阻量程', value: '100 MΩ' },
      { label: '通信', value: 'USB / RS232' }
    ],
    tags: ['五位半', '自动量程', '数据记录']
  },
  {
    id: 'EQ-1003',
    name: '嵌入式开发套件',
    model: 'STM32F4-Discovery',
    categoryId: 'computing',
    categoryName: '计算设备',
    glyph: '▣',
    accent: '#a78bfa',
    status: 'available',
    location: '实验楼 B205',
    department: '嵌入式系统实验室',
    stock: 20,
    available: 14,
    rating: 4.9,
    description:
      '基于 Cortex-M4 内核的嵌入式开发板，集成调试器、加速度计与音频模块，适合课程实验与原型开发。',
    specs: [
      { label: '主控', value: 'STM32F407VG' },
      { label: '主频', value: '168 MHz' },
      { label: '存储', value: '1 MB Flash' },
      { label: '调试', value: 'ST-LINK/V2' }
    ],
    tags: ['Cortex-M4', '板载调试器', '课程实验']
  },
  {
    id: 'EQ-1004',
    name: '逻辑分析仪',
    model: 'LA-0808',
    categoryId: 'electronic',
    categoryName: '电子测量',
    glyph: '◈',
    accent: '#6d8cff',
    status: 'busy',
    location: '实验楼 A302',
    department: '电子工程实验室',
    stock: 6,
    available: 0,
    rating: 4.7,
    description: '八通道逻辑分析仪，支持多总线协议解码，用于数字电路时序分析与调试。',
    specs: [
      { label: '通道', value: '8 通道' },
      { label: '采样率', value: '500 MSa/s' },
      { label: '存储深度', value: '256 Mbit' },
      { label: '协议', value: 'I2C / SPI / UART' }
    ],
    tags: ['协议解码', '时序分析', '8 通道']
  },
  {
    id: 'EQ-1005',
    name: '可编程直流电源',
    model: 'PS-3005D',
    categoryId: 'electronic',
    categoryName: '电子测量',
    glyph: '◈',
    accent: '#6d8cff',
    status: 'maintenance',
    location: '实验楼 A301',
    department: '电子工程实验室',
    stock: 10,
    available: 0,
    rating: 4.6,
    description: '双路可编程直流稳压电源，支持串并联与远程控制，当前设备正在例行校准维护。',
    specs: [
      { label: '电压', value: '0 - 30 V' },
      { label: '电流', value: '0 - 5 A' },
      { label: '纹波', value: '≤ 1 mV' },
      { label: '控制', value: '程控 / 面板' }
    ],
    tags: ['双路输出', '程控', '维护中']
  },
  {
    id: 'EQ-1006',
    name: '3D 打印机',
    model: 'Ender-3 Pro',
    categoryId: 'mechanical',
    categoryName: '机械工具',
    glyph: '⌘',
    accent: '#fbbf24',
    status: 'available',
    location: '工程训练中心 102',
    department: '创客空间',
    stock: 4,
    available: 3,
    rating: 4.8,
    description: 'FDM 桌面级 3D 打印机，适用于结构件原型制作与课程设计模型打印。',
    specs: [
      { label: '打印尺寸', value: '220×220×250 mm' },
      { label: '层高', value: '0.1 - 0.4 mm' },
      { label: '喷嘴', value: '0.4 mm' },
      { label: '材料', value: 'PLA / ABS / TPU' }
    ],
    tags: ['FDM', '原型制作', '大尺寸']
  },
  {
    id: 'EQ-1007',
    name: '数字显微镜',
    model: 'DM-200',
    categoryId: 'optics',
    categoryName: '光学器材',
    glyph: '◎',
    accent: '#22d3ee',
    status: 'available',
    location: '实验楼 C104',
    department: '光学测量实验室',
    stock: 7,
    available: 4,
    rating: 4.7,
    description: '便携式数码显微镜，放大倍率 50-1000 倍，支持拍照与测量，适用于材料表面观察。',
    specs: [
      { label: '放大倍率', value: '50× - 1000×' },
      { label: '传感器', value: '500 万像素' },
      { label: '光源', value: 'LED 可调' },
      { label: '输出', value: 'USB / HDMI' }
    ],
    tags: ['高清成像', '便携', '测量功能']
  },
  {
    id: 'EQ-1008',
    name: '光谱分析仪',
    model: 'OA-1500',
    categoryId: 'optics',
    categoryName: '光学器材',
    glyph: '◎',
    accent: '#22d3ee',
    status: 'busy',
    location: '实验楼 C105',
    department: '光学测量实验室',
    stock: 2,
    available: 0,
    rating: 4.9,
    description: '高精度光谱分析仪，覆盖可见光至近红外波段，用于光源特性与材料光谱分析。',
    specs: [
      { label: '波长范围', value: '380 - 1100 nm' },
      { label: '分辨率', value: '0.1 nm' },
      { label: '探测器', value: 'CCD 阵列' },
      { label: '接口', value: 'USB / GPIB' }
    ],
    tags: ['高精度', '光谱分析', '科研级']
  },
  {
    id: 'EQ-1009',
    name: '树莓派集群套件',
    model: 'RPi-Cluster-4',
    categoryId: 'computing',
    categoryName: '计算设备',
    glyph: '▣',
    accent: '#a78bfa',
    status: 'available',
    location: '信息楼 403',
    department: '分布式计算实验室',
    stock: 5,
    available: 2,
    rating: 4.8,
    description: '四节点树莓派集群，预装容器与分布式框架，适合云计算与边缘计算课程实验。',
    specs: [
      { label: '节点', value: '4 × RPi 4B' },
      { label: '内存', value: '8 GB / 节点' },
      { label: '网络', value: '千兆交换' },
      { label: '系统', value: 'Ubuntu Server' }
    ],
    tags: ['集群计算', '容器', '边缘计算']
  },
  {
    id: 'EQ-1010',
    name: '精密电子秤',
    model: 'ES-220',
    categoryId: 'mechanical',
    categoryName: '机械工具',
    glyph: '⌘',
    accent: '#fbbf24',
    status: 'available',
    location: '工程训练中心 105',
    department: '测量实验室',
    stock: 15,
    available: 11,
    rating: 4.5,
    description: '高精度电子天平，量程 220g，精度 0.1mg，适用于精密称量实验。',
    specs: [
      { label: '量程', value: '220 g' },
      { label: '精度', value: '0.1 mg' },
      { label: '校准', value: '内校 / 外校' },
      { label: '防风罩', value: '玻璃防风罩' }
    ],
    tags: ['万分之一', '精密称量', '内校']
  }
]

export const reservationList: Reservation[] = [
  {
    id: 'RS-20261201-001',
    studentId: '202401180032',
    equipmentId: 'EQ-1001',
    equipmentName: '数字示波器',
    equipmentGlyph: '◈',
    equipmentAccent: '#6d8cff',
    date: '2026-12-18',
    startTime: '09:00',
    endTime: '11:00',
    purpose: '模拟电路课程实验：波形观测与测量',
    contactPhone: '13800138000',
    status: 'approved',
    createdAt: '2026-12-12 10:24',
    remark: '请提前 10 分钟到实验室领取设备'
  },
  {
    id: 'RS-20261208-002',
    studentId: '202401180032',
    equipmentId: 'EQ-1003',
    equipmentName: '嵌入式开发套件',
    equipmentGlyph: '▣',
    equipmentAccent: '#a78bfa',
    date: '2026-12-10',
    startTime: '14:00',
    endTime: '17:00',
    purpose: '嵌入式系统课程设计：传感器采集',
    contactPhone: '13800138000',
    status: 'returned',
    createdAt: '2026-12-08 15:02'
  },
  {
    id: 'RS-20261214-003',
    studentId: '202402010015',
    equipmentId: 'EQ-1006',
    equipmentName: '3D 打印机',
    equipmentGlyph: '⌘',
    equipmentAccent: '#fbbf24',
    date: '2026-12-20',
    startTime: '08:30',
    endTime: '12:00',
    purpose: '课设模型结构件打印',
    contactPhone: '13900001111',
    status: 'pending',
    createdAt: '2026-12-14 20:11'
  },
  {
    id: 'RS-20261205-004',
    studentId: '202401180032',
    equipmentId: 'EQ-1007',
    equipmentName: '数字显微镜',
    equipmentGlyph: '◎',
    equipmentAccent: '#22d3ee',
    date: '2026-12-07',
    startTime: '10:00',
    endTime: '12:00',
    purpose: '材料表面观察实验',
    contactPhone: '13800138000',
    status: 'rejected',
    createdAt: '2026-12-05 09:33',
    remark: '该时段设备已被其他课程占用'
  }
]

export const currentUser: UserProfile = {
  id: 'U-20240118',
  name: '林同学',
  studentId: '202401180032',
  college: '计算机与信息工程学院',
  avatarText: '林',
  borrowCount: 12,
  creditScore: 98,
  phone: '138****6688'
}
