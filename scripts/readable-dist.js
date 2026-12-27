/**
 * Rebuild readable H5 artifacts.
 * - Copy currently referenced hashed chunks to semantic English filenames.
 * - Rewrite all asset references in JS/CSS/HTML.
 * - Add concise Chinese header comments to each artifact.
 * Legacy hashed files are kept, not deleted.
 */
const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..', 'dist', 'build', 'h5')
const ASSETS = path.join(ROOT, 'assets')

const JS_NAME_MAP = {
  '_plugin-vue_export-helper': 'vue-export-helper',
  'pages-index-index': 'page-home',
  'pages-equipment-list': 'page-equipment-list',
  'pages-equipment-detail': 'page-equipment-detail',
  'pages-reservation-create': 'page-reservation-create',
  'pages-reservation-list': 'page-reservation-list',
  'pages-profile-profile': 'page-profile',
  'pages-auth-login': 'page-auth-login',
  'pages-auth-register': 'page-auth-register',
  'pages-auth-forgot': 'page-auth-forgot',
  useAuthGuard: 'composable-auth-guard',
  useTheme: 'composable-theme',
  user: 'store-user',
  auth: 'store-auth',
  app: 'store-app',
  reservation: 'store-reservation',
  request: 'api-client',
  format: 'utils-format',
  accounts: 'mock-accounts',
  data: 'mock-data',
  TabBar: 'component-tab-bar',
  NavBar: 'component-nav-bar',
  StatusTag: 'component-status-tag',
  EmptyState: 'component-empty-state',
  EquipmentCard: 'component-equipment-card',
  SectionHeader: 'component-section-header',
  index: 'app-main'
}

const CSS_NAME_MAP = {
  'app-main2': 'page-home',
  list: 'page-equipment-list',
  detail: 'page-equipment-detail',
  create: 'page-reservation-create',
  list2: 'page-reservation-list',
  profile: 'page-profile',
  login: 'page-auth-login',
  register: 'page-auth-register',
  forgot: 'page-auth-forgot',
  uni: 'uni-base'
}

// Rollup keeps these short names for duplicated uni-app runtime exports.
const INTERNAL_ALIAS_MAP = {
  index$i: 'UniText',
  index$h: 'UniTextarea',
  index$g: 'UniView',
  index$7: 'UniPicker',
  index$e: 'UniAppPlugin',
  __vite__mapDeps: 'mapPageDependencies',
  _export_sfc: 'exportVueSfc'
}

const DESCRIPTIONS = {
  'app-main': '应用入口：页面路由、懒加载与全局运行时',
  'app-main.css': '全局样式入口：主题变量与基础样式',
  'vue-export-helper': 'Vue 组件导出辅助函数',
  'page-home': '首页：设备概览、分类入口与最近预约',
  'page-equipment-list': '设备列表页：搜索、筛选与设备卡片',
  'page-equipment-detail': '设备详情页：参数、地点与预约入口',
  'page-reservation-create': '创建预约页：日期时段选择与表单提交',
  'page-reservation-list': '我的预约页：记录查询与取消预约',
  'page-profile': '个人中心页：资料、主题与安全设置',
  'page-auth-login': '登录页：学号与密码登录',
  'page-auth-register': '注册页：学号、手机号与密码注册',
  'page-auth-forgot': '密码页：手机号验证码找回与修改',
  'store-user': '用户资料状态管理',
  'store-auth': '登录态状态管理：临时记忆与会话控制',
  'store-app': '应用主题状态管理',
  'store-reservation': '预约记录状态管理',
  'api-client': '统一业务 API 封装：设备、预约、鉴权与用户资料',
  'utils-format': '日期与状态格式化工具',
  'mock-accounts': '本地模拟账号库与验证码',
  'component-tab-bar': '底部导航栏组件',
  'component-nav-bar': '顶部导航栏组件',
  'component-status-tag': '状态标签组件',
  'component-empty-state': '空状态组件',
  'component-equipment-card': '设备卡片组件',
  'component-section-header': '区块标题组件',
  'composable-auth-guard': '页面级登录守卫',
  'composable-theme': '主题样式组合函数',
  'uni-base': 'uni-app 框架基础样式'
}

function rawName(file) {
  const base = file.replace(/\.(js|css)$/, '')
  const match = base.match(/^(.*?)[.-][A-Za-z0-9_-]{8}$/)
  return match ? match[1] : base
}

function semanticName(file) {
  const ext = path.extname(file)
  const raw = rawName(file)
  if (ext === '.css') return CSS_NAME_MAP[raw] || raw
  return JS_NAME_MAP[raw] || raw
}

function description(file) {
  const name = semanticName(file)
  return DESCRIPTIONS[name] || `${name} 构建产物`
}

function header(file) {
  const ext = path.extname(file)
  const text = `${semanticName(file)} — ${description(file)}`
  return ext === '.css' ? `/* ${text} */\n` : `// ${text}\n`
}

function stripHeader(content, file) {
  const ext = path.extname(file)
  const firstNewline = content.indexOf('\n')
  if (firstNewline < 0) return content
  const first = content.slice(0, firstNewline)
  if (ext === '.js' && first.startsWith('// ')) return content.slice(firstNewline + 1)
  if (ext === '.css' && first.startsWith('/* ')) return content.slice(firstNewline + 1)
  return content
}

function refsFrom(content) {
  const refs = new Set()
  const pattern = /(?:assets\/|\.\/)([A-Za-z0-9_.@-]+\.(?:js|css))/g
  for (const match of content.matchAll(pattern)) refs.add(match[1])
  return refs
}

function read(file) {
  if (file === 'index.html') return fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  const target = file.startsWith('assets/') ? path.join(ROOT, file) : path.join(ASSETS, file)
  return fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : ''
}

function main() {
  const queue = ['index.html', 'assets/app-main.js']
  const seen = new Set()
  const contents = new Map()

  while (queue.length) {
    const ref = queue.shift()
    if (seen.has(ref)) continue
    seen.add(ref)
    const content = read(ref)
    if (!content) continue
    contents.set(ref, content)
    refsFrom(content).forEach((next) => queue.push(`assets/${next}`))
  }

  const renameMap = new Map()
  for (const ref of seen) {
    const file = ref.startsWith('assets/') ? ref.slice(7) : ref
    if (!/\.(js|css)$/.test(file)) continue
    const target = semanticName(file) + path.extname(file)
    if (target !== file) renameMap.set(file, target)
  }

  const replaceRefs = (content) => {
    let result = content
    for (const [from, to] of renameMap) {
      const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      result = result.replace(new RegExp(escaped, 'g'), to)
    }
    for (const [from, to] of Object.entries(INTERNAL_ALIAS_MAP)) {
      const escaped = from.replace(/\$/g, '\\$')
      result = result.replace(new RegExp(`\\b${escaped}\\b`, 'g'), to)
    }
    return result
  }

  for (const [ref, original] of contents) {
    const file = ref.startsWith('assets/') ? ref.slice(7) : ref
    if (!/\.(js|css)$/.test(file)) continue
    const targetFile = semanticName(file) + path.extname(file)
    const targetPath = path.join(ASSETS, targetFile)
    const rewritten = replaceRefs(stripHeader(original, file))
    fs.writeFileSync(targetPath, header(file) + rewritten, 'utf8')
  }

  const indexPath = path.join(ROOT, 'index.html')
  const indexContent = replaceRefs(contents.get('index.html') || fs.readFileSync(indexPath, 'utf8'))
  fs.writeFileSync(indexPath, indexContent, 'utf8')

  console.log(
    `Readable artifacts generated: ${renameMap.size} renamed, ${contents.size} files processed.`
  )
}

main()
