/**
 * 生成工程化接口对接文档（正式 Word 版）
 * 用法：node scripts/generate-api-doc.js
 * 输出：接口文档.docx
 */
const fs = require('fs')
const path = require('path')
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  HeadingLevel,
  AlignmentType,
  LevelFormat,
  BorderStyle,
  WidthType,
  ShadingType,
  VerticalAlign,
  TableOfContents,
  Header,
  Footer,
  PageNumber,
  PageBreak
} = require('docx')

const OUTPUT = path.resolve(__dirname, '..', process.argv[2] || '接口文档-工程版.docx')
const FONT = 'Microsoft YaHei'
const CODE_FONT = 'Consolas'
const PAGE_W = 11906
const PAGE_H = 16838
const MARGIN = 1440
const CONTENT_W = PAGE_W - MARGIN * 2 // 9026

const BORDER = { style: BorderStyle.SINGLE, size: 1, color: 'BFBFBF' }
const BORDERS = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER }
const CELL_MARGIN = { top: 80, bottom: 80, left: 120, right: 120 }

const children = []

const run = (text, opts = {}) => new TextRun({ text, font: FONT, size: 21, ...opts })

const p = (text = '', opts = {}) =>
  new Paragraph({
    spacing: { after: 120, line: 320 },
    ...opts,
    children: [run(text, opts.run || {})]
  })

const h1 = (text) =>
  new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore: true,
    keepNext: true,
    spacing: { before: 240, after: 200 },
    children: [run(text, { bold: true, size: 30, color: '1F3864' })]
  })

const h2 = (text) =>
  new Paragraph({
    heading: HeadingLevel.HEADING_2,
    keepNext: true,
    spacing: { before: 200, after: 120 },
    children: [run(text, { bold: true, size: 25, color: '2E5496' })]
  })

const h3 = (text) =>
  new Paragraph({
    heading: HeadingLevel.HEADING_3,
    keepNext: true,
    spacing: { before: 160, after: 100 },
    children: [run(text, { bold: true, size: 22, color: '000000' })]
  })

const bullet = (text, ref = 'bullets') =>
  new Paragraph({
    numbering: { reference: ref, level: 0 },
    spacing: { after: 60, line: 300 },
    children: [run(text)]
  })

const codeBlock = (lines) =>
  lines.map(
    (line) =>
      new Paragraph({
        shading: { fill: 'F2F2F2', type: ShadingType.CLEAR },
        indent: { left: 360, right: 240 },
        spacing: { after: 0, line: 260 },
        children: [new TextRun({ text: line || ' ', font: CODE_FONT, size: 18 })]
      })
  )

const table = (headers, rows, widths) => {
  const sum = widths.reduce((a, b) => a + b, 0)
  const actual =
    sum === CONTENT_W
      ? widths
      : [...widths.slice(0, -1), CONTENT_W - widths.slice(0, -1).reduce((a, b) => a + b, 0)]

  const makeRow = (cells, isHeader) =>
    new TableRow({
      tableHeader: isHeader,
      cantSplit: true,
      children: cells.map(
        (cell, idx) =>
          new TableCell({
            borders: BORDERS,
            width: { size: actual[idx], type: WidthType.DXA },
            margins: CELL_MARGIN,
            verticalAlign: VerticalAlign.CENTER,
            shading: isHeader
              ? { fill: 'D9E2F3', type: ShadingType.CLEAR }
              : { fill: 'FFFFFF', type: ShadingType.CLEAR },
            children: [
              new Paragraph({
                spacing: { after: 0, line: 260 },
                children: [run(String(cell), { bold: isHeader, size: isHeader ? 20 : 20 })]
              })
            ]
          })
      )
    })

  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: actual,
    rows: [makeRow(headers, true), ...rows.map((row) => makeRow(row, false))]
  })
}

const note = (text) =>
  new Paragraph({
    shading: { fill: 'FFF2CC', type: ShadingType.CLEAR },
    border: { left: { style: BorderStyle.SINGLE, size: 18, color: 'BF9000', space: 8 } },
    indent: { left: 240 },
    spacing: { after: 160, line: 300 },
    children: [run(text, { italics: true, color: '7F6000' })]
  })

/* ---------------- 封面 ---------------- */
children.push(
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 1600, after: 200 },
    children: [run('校园实验室设备借用预约小程序', { bold: true, size: 44, color: '1F3864' })]
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 120 },
    children: [run('用户端前后端对接文档', { bold: true, size: 32, color: '2E5496' })]
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 800 },
    children: [run('API Integration Specification', { size: 22, color: '808080' })]
  }),
  table(
    ['项目', '内容'],
    [
      ['文档编号', 'LAB-BOOKING-API-V1.0'],
      ['版本', 'V1.0.0'],
      ['编制人', '成员一（用户端页面负责人）'],
      ['编制日期', '2026-12-15'],
      ['适用对象', '后端开发成员、联调测试成员'],
      ['文档状态', '正式发布']
    ],
    [2200, 6826]
  ),
  new Paragraph({ children: [new PageBreak()] })
)

/* ---------------- 文档控制 ---------------- */
children.push(h1('文档控制'))
children.push(h2('0.1 修订记录'))
children.push(
  table(
    ['版本', '日期', '修订人', '修订内容'],
    [['V1.0.0', '2026-12-15', '成员一', '首次发布，包含全部 13 个接口契约与数据字典']],
    [1000, 1500, 1500, 5026]
  )
)
children.push(h2('0.2 阅读约定'))
children.push(bullet('action 为接口唯一标识，云函数模式按 / 前缀分发，HTTP 模式作为 URL 路径。'))
children.push(bullet('所有响应统一使用 { code, message, data } 包裹，code=0 表示成功。'))
children.push(bullet('标注“必填”的参数不得缺省；标注“可选”的参数缺省时按默认值处理。'))
children.push(bullet('字段类型以 TypeScript 接口为准，后端落库时可按数据库类型等价转换。'))

/* ---------------- 目录 ---------------- */
children.push(h1('目录'))
children.push(new TableOfContents('目录', { hyperlink: true, headingStyleRange: '1-3' }))
children.push(note('在 Word / WPS 中右键目录并选择“更新域”可生成页码。'))

/* ---------------- 1 概述 ---------------- */
children.push(h1('1  概述'))
children.push(h2('1.1  项目背景'))
children.push(
  p(
    '本项目为校园实验室设备借用预约微信小程序。用户端负责设备浏览、预约提交、预约记录查询与个人信息管理；后端负责账号、设备、预约与验证码数据的存储与业务校验。'
  )
)
children.push(h2('1.2  文档目的'))
children.push(
  p(
    '本文档定义用户端所需的全部后端接口、请求参数、返回结构、数据字典与业务规则，作为后端接口开发与前后端联调的共同契约。'
  )
)
children.push(h2('1.3  范围'))
children.push(bullet('包含：鉴权、设备、预约、用户资料共 13 个接口。'))
children.push(bullet('不包含：管理端页面、硬件设备、独立服务器部署。'))

/* ---------------- 2 技术架构 ---------------- */
children.push(h1('2  技术架构与接入约定'))
children.push(h2('2.1  前端技术栈'))
children.push(
  table(
    ['层次', '技术 / 框架', '说明'],
    [
      ['视图层', 'Vue 3.5 + uni-app', '编译到微信小程序与 H5'],
      ['构建工具', 'Vite 5', 'dev / build 双模式'],
      ['状态管理', 'Pinia', '登录态、主题、用户资料'],
      ['类型系统', 'TypeScript 5.4', 'src/types/index.ts 为数据契约'],
      ['样式', 'SCSS + CSS Variables', '深浅主题、玻璃拟态']
    ],
    [1600, 2800, 4626]
  )
)
children.push(h2('2.2  后端接入模式'))
children.push(
  table(
    ['模式', '调用方式', '备注'],
    [
      ['mock', '本地 Mock 处理器', '当前默认，无需后端'],
      [
        'cloud',
        'wx.cloud.callFunction({ name: action前缀, data: { action, ...参数 } })',
        '微信云开发'
      ],
      ['http', 'POST ${baseUrl}/${action}，Content-Type: application/json', '自建服务']
    ],
    [1200, 5226, 2600]
  )
)
children.push(h2('2.3  统一响应格式'))
codeBlock(['{', '  "code": 0,', '  "message": "ok",', '  "data": {}', '}']).forEach((node) =>
  children.push(node)
)
children.push(bullet('code = 0 成功；code != 0 失败，前端将 message 作为 toast 提示。'))
children.push(bullet('data 类型按接口约定；布尔接口返回 true。'))

/* ---------------- 3 页面清单 ---------------- */
children.push(h1('3  用户端页面清单'))
children.push(
  table(
    ['页面', '路径', '说明'],
    [
      ['首页', 'pages/index/index.vue', '欢迎区、搜索、分类、热门设备、最近预约'],
      ['设备列表', 'pages/equipment/list.vue', '关键词搜索、分类/状态筛选'],
      ['设备详情', 'pages/equipment/detail.vue', '规格参数、借用信息、预约入口'],
      ['创建预约', 'pages/reservation/create.vue', '日期时段选择、用途填写与提交'],
      ['我的预约', 'pages/reservation/list.vue', '状态筛选、记录查询、取消预约'],
      ['个人中心', 'pages/profile/index.vue', '用户资料、修改密码、退出登录'],
      ['登录', 'pages/auth/login.vue', '学号 + 密码登录'],
      ['注册', 'pages/auth/register.vue', '学号 + 手机号 + 密码注册'],
      ['找回密码', 'pages/auth/forgot.vue', '手机号验证码重置密码'],
      ['管理员登录', 'pages/admin/login.vue', '独立管理员账号密码入口'],
      ['管理后台', 'pages/admin/index.vue', '预约审核、通过驳回与审核意见']
    ],
    [1600, 3200, 4226]
  )
)

/* ---------------- 4 数据字典 ---------------- */
children.push(h1('4  数据字典'))
children.push(h2('4.1  枚举定义'))
children.push(
  table(
    ['名称', '取值', '说明'],
    [
      ['EquipmentStatus', 'available / busy / maintenance', '可借用 / 已借出 / 维护中'],
      [
        'ReservationStatus',
        'pending / approved / rejected / returned / cancelled',
        '待审核 / 已通过 / 已驳回 / 已归还 / 已取消'
      ],
      [
        'categoryId',
        'electronic / computing / mechanical / optics',
        '电子测量 / 计算设备 / 机械工具 / 光学器材'
      ],
      ['date', 'YYYY-MM-DD', '例如 2026-12-18'],
      ['startTime / endTime', 'HH:mm', '例如 09:00，24 小时制'],
      ['createdAt', 'YYYY-MM-DD HH:mm', '例如 2026-12-15 20:30'],
      ['studentId', '^\\d{4}(01|02|03)\\d{6}$', '本校学号默认规则，以 src/config/auth.ts 为准'],
      ['phone', '^1[3-9]\\d{9}$', '中国大陆手机号']
    ],
    [1900, 3500, 3626]
  )
)

const dataStructures = [
  {
    name: 'Category',
    rows: [
      ['id', 'string', '分类 ID'],
      ['name', 'string', '分类名称'],
      ['glyph', 'string', '展示符号'],
      ['accent', 'string', '展示色值，如 #6d8cff']
    ]
  },
  {
    name: 'Equipment',
    rows: [
      ['id', 'string', '设备 ID'],
      ['name', 'string', '设备名称'],
      ['model', 'string', '型号'],
      ['categoryId', 'string', '分类 ID'],
      ['categoryName', 'string', '分类名称'],
      ['glyph / accent', 'string / string', '展示符号与色值'],
      ['status', 'EquipmentStatus', '借用状态'],
      ['location / department', 'string / string', '取件地点 / 所属实验室'],
      ['stock / available', 'number / number', '总数 / 当前可借数'],
      ['rating', 'number', '评分，如 4.9'],
      ['description', 'string', '设备说明'],
      ['specs', 'EquipmentSpec[]', '规格参数列表'],
      ['tags', 'string[]', '标签列表']
    ]
  },
  {
    name: 'Reservation',
    rows: [
      ['id', 'string', '预约 ID'],
      ['studentId', 'string', '预约人学号，用于记录隔离'],
      ['equipmentId', 'string', '设备 ID'],
      ['equipmentName', 'string', '设备名称（冗余字段）'],
      ['equipmentGlyph / equipmentAccent', 'string / string', '展示字段'],
      ['date', 'string', '借用日期'],
      ['startTime / endTime', 'string / string', '借用时段'],
      ['purpose', 'string', '借用用途'],
      ['status', 'ReservationStatus', '预约状态'],
      ['createdAt', 'string', '提交时间'],
      ['remark', 'string?', '备注']
    ]
  },
  {
    name: 'UserProfile',
    rows: [
      ['id', 'string', '用户 ID，可与 studentId 相同'],
      ['name', 'string', '姓名或昵称'],
      ['studentId', 'string', '学号'],
      ['college', 'string', '学院'],
      ['avatarText', 'string', '头像文字'],
      ['borrowCount', 'number', '累计借用次数'],
      ['creditScore', 'number', '信用分'],
      ['phone', 'string', '脱敏手机号，如 138****6688']
    ]
  },
  {
    name: 'LoginResult',
    rows: [
      ['studentId', 'string', '登录学号'],
      ['phone', 'string', '完整手机号，用于修改密码页自动填充'],
      ['profile', 'UserProfile', '用户资料']
    ]
  },
  {
    name: 'SendCodeResult',
    rows: [
      ['demoCode', 'string?', '仅 Mock 模式返回，真实后端不要返回'],
      ['expiresIn', 'number', '验证码有效期秒数，默认 300']
    ]
  }
]

children.push(h2('4.2  公共数据结构'))
dataStructures.forEach((ds) => {
  children.push(h3(ds.name))
  children.push(table(['字段', '类型', '说明'], ds.rows, [2100, 1900, 5026]))
})

/* ---------------- 5 接口规范 ---------------- */
children.push(h1('5  接口规范'))
children.push(h2('5.1  接口清单'))
children.push(
  table(
    ['序号', 'action', '请求参数', '返回 data', '说明'],
    [
      ['1', 'equipment/categories', '无', 'Category[]', '设备分类'],
      ['2', 'equipment/list', 'keyword?, categoryId?, status?', 'Equipment[]', '设备列表筛选'],
      ['3', 'equipment/detail', 'id', 'Equipment', '设备详情'],
      ['4', 'reservation/list', 'status, studentId', 'Reservation[]', '按学号查询预约'],
      [
        '5',
        'reservation/create',
        'studentId, equipmentId, date, startTime, endTime, purpose, contactPhone, remark?',
        'Reservation',
        '创建预约'
      ],
      ['6', 'reservation/cancel', 'id', 'boolean', '取消预约'],
      ['7', 'auth/check-student', 'studentId', '{ valid }', '本校学号校验'],
      ['8', 'auth/register', 'studentId, password, phone', '{ studentId }', '注册'],
      ['9', 'auth/login', 'studentId, password', 'LoginResult', '登录'],
      ['10', 'auth/send-code', 'phone', 'SendCodeResult', '发送验证码'],
      ['11', 'auth/reset-password', 'phone, code, password', 'boolean', '重置密码'],
      ['12', 'user/profile', 'studentId?', 'UserProfile', '用户资料'],
      ['13', 'user/update', 'Partial<UserProfile>', 'UserProfile', '更新资料（预留）']
    ],
    [600, 2200, 3000, 1500, 1726]
  )
)

const interfaces = [
  {
    no: '5.2.1',
    action: 'equipment/categories',
    params: null,
    returns: 'Category[]',
    rules: ['返回全部有效分类；顺序与前端展示顺序一致即可。'],
    req: null,
    res: [
      '{',
      '  "code": 0,',
      '  "message": "ok",',
      '  "data": [{ "id": "electronic", "name": "电子测量", "glyph": "◈", "accent": "#6d8cff" }]',
      '}'
    ]
  },
  {
    no: '5.2.2',
    action: 'equipment/list',
    params: [
      ['keyword', 'string', '否', "''", '模糊匹配 name / model / tags'],
      ['categoryId', 'string', '否', 'all', 'all 或具体分类 ID'],
      ['status', 'string', '否', 'all', 'all 或 EquipmentStatus']
    ],
    returns: 'Equipment[]',
    rules: ['按条件筛选；无结果返回空数组 []。'],
    req: ['{', '  "keyword": "示波器",', '  "categoryId": "all",', '  "status": "available"', '}'],
    res: null
  },
  {
    no: '5.2.3',
    action: 'equipment/detail',
    params: [['id', 'string', '是', '—', '设备 ID，例如 EQ-1001']],
    returns: 'Equipment',
    rules: ['设备不存在时 code != 0，message 为“设备不存在”。'],
    req: ['{ "id": "EQ-1001" }'],
    res: null
  },
  {
    no: '5.2.4',
    action: 'reservation/list',
    params: [
      ['status', 'string', '否', 'all', 'all 或 ReservationStatus'],
      ['studentId', 'string', '是', '—', '只返回该学号的预约记录']
    ],
    returns: 'Reservation[]',
    rules: [
      '必须按 studentId 过滤，不得返回其他学生记录。',
      '生产环境应从登录态取学号，入参仅用于 Mock 兼容。'
    ],
    req: ['{', '  "status": "pending",', '  "studentId": "202401180032"', '}'],
    res: null
  },
  {
    no: '5.2.5',
    action: 'reservation/create',
    params: [
      ['studentId', 'string', '是', '—', '预约人学号'],
      ['equipmentId', 'string', '是', '—', '设备 ID'],
      ['date', 'string', '是', '—', 'YYYY-MM-DD'],
      ['startTime', 'string', '是', '—', 'HH:mm'],
      ['endTime', 'string', '是', '—', 'HH:mm，必须晚于 startTime'],
      ['purpose', 'string', '是', '—', '借用用途'],
      ['contactPhone', 'string', '是', '—', '联系方式，手机号格式'],
      ['remark', 'string', '否', '—', '备注']
    ],
    returns: 'Reservation',
    rules: [
      '校验设备存在且 available > 0。',
      '新记录 status 固定为 pending。',
      '后端生成 id、createdAt，并回填设备展示字段。',
      '再次校验 startTime < endTime 与时段冲突。'
    ],
    req: [
      '{',
      '  "studentId": "202401180032",',
      '  "equipmentId": "EQ-1001",',
      '  "date": "2026-12-18",',
      '  "startTime": "09:00",',
      '  "endTime": "11:00",',
      '  "purpose": "数字电路课程实验",',
      '  "contactPhone": "13800138000",',
      '  "remark": "请提前领取"',
      '}'
    ],
    res: null
  },
  {
    no: '5.2.6',
    action: 'reservation/cancel',
    params: [['id', 'string', '是', '—', '预约 ID']],
    returns: 'boolean',
    rules: ['记录不存在时失败；仅允许 pending 状态取消；后端校验记录归属。'],
    req: ['{ "id": "RS-20261214-003" }'],
    res: null
  },
  {
    no: '5.2.7',
    action: 'auth/check-student',
    params: [['studentId', 'string', '是', '—', '待校验学号']],
    returns: '{ valid: boolean }',
    rules: ['按本校学号规则校验；非法学号返回 valid: false，不要报错。'],
    req: ['{ "studentId": "202401180032" }'],
    res: null
  },
  {
    no: '5.2.8',
    action: 'auth/register',
    params: [
      ['studentId', 'string', '是', '—', '本校学号规则'],
      ['password', 'string', '是', '—', '长度 ≥ 6'],
      ['phone', 'string', '是', '—', '^1[3-9]\\d{9}$']
    ],
    returns: '{ studentId: string }',
    rules: [
      '学号不符合本校规则、手机号格式错误、学号或手机号已注册均失败。',
      '密码后端必须哈希存储，不要明文入库。'
    ],
    req: [
      '{',
      '  "studentId": "202401180032",',
      '  "password": "123456",',
      '  "phone": "13800138000"',
      '}'
    ],
    res: null
  },
  {
    no: '5.2.9',
    action: 'auth/login',
    params: [
      ['studentId', 'string', '是', '—', '学号'],
      ['password', 'string', '是', '—', '密码']
    ],
    returns: 'LoginResult',
    rules: [
      '学号不符合规则、学号未注册、密码错误均失败。',
      '成功时返回完整手机号 phone，供修改密码页自动填充。',
      '生产环境建议下发 token；当前前端类型未消费，可后续扩展。'
    ],
    req: ['{', '  "studentId": "202401180032",', '  "password": "123456"', '}'],
    res: [
      '{',
      '  "code": 0,',
      '  "message": "ok",',
      '  "data": {',
      '    "studentId": "202401180032",',
      '    "phone": "13800138000",',
      '    "profile": { "studentId": "202401180032", "phone": "138****6688", "borrowCount": 12, "creditScore": 98 }',
      '  }',
      '}'
    ]
  },
  {
    no: '5.2.10',
    action: 'auth/send-code',
    params: [['phone', 'string', '是', '—', '已注册手机号']],
    returns: 'SendCodeResult',
    rules: [
      '手机号未注册失败。',
      '生成 6 位验证码，有效期 300 秒，一次性使用。',
      '真实后端通过短信下发，响应不要返回 demoCode。',
      '建议同手机号 60 秒内不可重复发送。'
    ],
    req: ['{ "phone": "13800138000" }'],
    res: ['{', '  "code": 0,', '  "message": "ok",', '  "data": { "expiresIn": 300 }', '}']
  },
  {
    no: '5.2.11',
    action: 'auth/reset-password',
    params: [
      ['phone', 'string', '是', '—', '注册手机号'],
      ['code', 'string', '是', '—', '6 位验证码'],
      ['password', 'string', '是', '—', '新密码，长度 ≥ 6']
    ],
    returns: 'boolean',
    rules: [
      '手机号未注册、验证码错误/过期/已使用、密码长度不足均失败；成功后更新密码哈希并作废验证码。'
    ],
    req: [
      '{',
      '  "phone": "13800138000",',
      '  "code": "270491",',
      '  "password": "newpass123"',
      '}'
    ],
    res: null
  },
  {
    no: '5.2.12',
    action: 'user/profile',
    params: [['studentId', 'string', '否', '—', '按学号查询；生产环境从登录态取']],
    returns: 'UserProfile',
    rules: ['phone 字段必须脱敏返回，如 138****6688。'],
    req: ['{ "studentId": "202401180032" }'],
    res: null
  },
  {
    no: '5.2.13',
    action: 'user/update',
    params: [['payload', 'Partial<UserProfile>', '是', '—', '只传需要更新的字段']],
    returns: 'UserProfile',
    rules: ['不允许修改 studentId / id；phone 变更应走验证码流程；当前前端未提供入口。'],
    req: ['{ "borrowCount": 13 }'],
    res: null
  }
]

children.push(h2('5.2  接口明细'))
interfaces.forEach((it) => {
  children.push(h3(`${it.no}  ${it.action}`))
  children.push(p(`返回 data：${it.returns}`, { spacing: { after: 80, line: 300 } }))
  if (it.params) {
    children.push(
      p('请求参数：', { spacing: { before: 80, after: 60, line: 300 }, run: { bold: true } })
    )
    children.push(
      table(['参数', '类型', '必填', '默认', '说明'], it.params, [1500, 1500, 800, 1000, 4226])
    )
  } else {
    children.push(p('请求参数：无', { spacing: { before: 80, after: 60, line: 300 } }))
  }
  children.push(
    p('业务规则：', { spacing: { before: 100, after: 60, line: 300 }, run: { bold: true } })
  )
  it.rules.forEach((rule) => children.push(bullet(rule)))
  if (it.req) {
    children.push(
      p('请求示例：', { spacing: { before: 100, after: 60, line: 300 }, run: { bold: true } })
    )
    codeBlock(it.req).forEach((node) => children.push(node))
  }
  if (it.res) {
    children.push(
      p('返回示例：', { spacing: { before: 100, after: 60, line: 300 }, run: { bold: true } })
    )
    codeBlock(it.res).forEach((node) => children.push(node))
  }
})

/* ---------------- 6 数据库建议 ---------------- */
children.push(h1('6  数据库集合建议'))
children.push(
  table(
    ['集合', '关键字段', '索引建议'],
    [
      ['categories', '_id, name, glyph, accent', '无'],
      ['equipment', '_id, categoryId, status, name, model', 'categoryId、status'],
      [
        'reservations',
        '_id, studentId, equipmentId, status, date',
        'studentId + status、studentId + createdAt'
      ],
      ['accounts', '_id, studentId, phone, passwordHash', 'studentId 唯一、phone 唯一'],
      ['verification_codes', 'phone, code, expiresAt, used', 'phone + code']
    ],
    [1800, 4000, 3226]
  )
)

/* ---------------- 7 特殊规则 ---------------- */
children.push(h1('7  安全与特殊规则'))
children.push(h2('7.1  学号与手机号'))
children.push(bullet('学号默认规则：^\\d{4}(01|02|03)\\d{6}$，实际以 src/config/auth.ts 为准。'))
children.push(bullet('手机号规则：^1[3-9]\\d{9}$，注册与验证码流程均校验。'))
children.push(h2('7.2  密码与验证码'))
children.push(bullet('密码最小长度 6 位，后端必须哈希存储。'))
children.push(bullet('验证码 6 位，有效期 300 秒，一次性使用；真实环境通过短信下发。'))
children.push(h2('7.3  数据隔离'))
children.push(
  bullet('预约记录按 studentId 隔离，reservation/list 与 reservation/create 必须绑定当前登录学号。')
)
children.push(bullet('UserProfile.phone 脱敏返回；LoginResult.phone 返回完整号码用于修改密码。'))
children.push(bullet('退出登录为前端本地清理，无后端接口。'))

children.push(h2('7.4  管理员审核'))
children.push(bullet('管理员与学生使用不同入口：pages/admin/login 与 pages/auth/login。'))
children.push(bullet('admin/login：管理员账号密码登录，返回 AdminProfile。'))
children.push(
  bullet('admin/reservations：查询全部预约，支持 pending / approved / rejected / all。')
)
children.push(
  bullet('admin/review：审核预约，status 仅允许 approved / rejected；驳回必须填写 remark。')
)
children.push(bullet('后端必须校验管理员身份，学生角色不得调用管理端接口。'))

/* ---------------- 8 联调步骤 ---------------- */
children.push(h1('8  联调步骤'))
const steps = [
  '后端按第 5 节接口规范实现全部接口，统一返回 { code, message, data }。',
  '前端修改 src/utils/request.ts 中 backendConfig.mode 为 cloud 或 http，并填入环境信息。',
  '微信小程序端联调时，在微信开发者工具中开启云开发并初始化环境。',
  '使用学生账号 202401180032 / 123456 验证登录、预约、取消与修改密码流程。',
  '使用管理员账号 admin / admin123 验证预约审核、通过、驳回与审核意见流程。',
  '联调完成后可移除 src/main.ts 中的 import "./mock"（保留也不影响运行）。'
]
steps.forEach((step, idx) =>
  children.push(
    new Paragraph({
      numbering: { reference: 'steps', level: 0 },
      spacing: { after: 80, line: 300 },
      children: [run(`步骤 ${idx + 1}：${step}`)]
    })
  )
)

children.push(h2('附录 A  演示账号'))
children.push(
  table(
    ['项目', '值'],
    [
      ['学生学号', '202401180032'],
      ['学生密码', '123456'],
      ['学生手机号', '13800138000'],
      ['管理员账号', 'admin'],
      ['管理员密码', 'admin123']
    ],
    [2200, 6826]
  )
)

/* ---------------- Document ---------------- */
const doc = new Document({
  creator: '成员一（用户端页面负责人）',
  title: '校园实验室设备借用预约小程序 · 用户端前后端对接文档',
  subject: '接口契约与联调规范',
  description: '工程化接口对接文档，包含数据字典、全部接口契约、业务规则与联调步骤',
  styles: {
    default: {
      document: {
        run: { font: FONT, size: 21 },
        paragraph: { spacing: { line: 320 } }
      }
    },
    paragraphStyles: [
      {
        id: 'Heading1',
        name: 'Heading 1',
        basedOn: 'Normal',
        next: 'Normal',
        quickFormat: true,
        run: { size: 30, bold: true, font: FONT, color: '1F3864' },
        paragraph: { spacing: { before: 240, after: 200 }, outlineLevel: 0 }
      },
      {
        id: 'Heading2',
        name: 'Heading 2',
        basedOn: 'Normal',
        next: 'Normal',
        quickFormat: true,
        run: { size: 25, bold: true, font: FONT, color: '2E5496' },
        paragraph: { spacing: { before: 200, after: 120 }, outlineLevel: 1 }
      },
      {
        id: 'Heading3',
        name: 'Heading 3',
        basedOn: 'Normal',
        next: 'Normal',
        quickFormat: true,
        run: { size: 22, bold: true, font: FONT, color: '000000' },
        paragraph: { spacing: { before: 160, after: 100 }, outlineLevel: 2 }
      }
    ]
  },
  numbering: {
    config: [
      {
        reference: 'bullets',
        levels: [
          {
            level: 0,
            format: LevelFormat.BULLET,
            text: '•',
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 720, hanging: 360 } } }
          }
        ]
      },
      {
        reference: 'steps',
        levels: [
          {
            level: 0,
            format: LevelFormat.DECIMAL,
            text: '%1.',
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 720, hanging: 360 } } }
          }
        ]
      }
    ]
  },
  sections: [
    {
      properties: {
        page: {
          size: { width: PAGE_W, height: PAGE_H },
          margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN }
        }
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF', space: 1 } },
              children: [
                run('校园实验室设备借用预约小程序 · 用户端前后端对接文档', {
                  size: 17,
                  color: '808080'
                })
              ]
            })
          ]
        })
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                run('第 ', { size: 18 }),
                new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 18 }),
                run(' 页', { size: 18 })
              ]
            })
          ]
        })
      },
      children
    }
  ]
})

Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(OUTPUT, buffer)
  console.log(`工程化文档已生成：${OUTPUT}`)
})
