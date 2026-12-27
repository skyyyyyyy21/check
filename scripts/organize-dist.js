/**
 * Organize readable H5 artifacts into layered folders.
 * - Active chunk files are copied into pages/components/stores/api/utils/core.
 * - All references in JS/CSS/HTML are rewritten to the new locations.
 * - Legacy hashed files are moved to _legacy/ and kept, never deleted.
 */
const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..', 'dist', 'build', 'h5')
const ASSETS = path.join(ROOT, 'assets')
const LEGACY = path.join(ASSETS, '_legacy')

const HEADERS = {
  'app-main.js': '// 模块：应用入口 | 功能：注册路由、页面懒加载与全局运行时\n',
  'app-main.css': '/* 样式：全局入口 | 功能：主题变量与基础样式 */\n',
  'uni-base.css': '/* 样式：uni-app 运行时 | 功能：框架内置基础样式 */\n',
  'vue-export-helper.js': '// 运行时：Vue 辅助 | 功能：组件导出前的统一处理\n',
  'page-home.js': '// 页面：首页 | 功能：设备概览、分类入口、热门设备与最近预约\n',
  'page-home.css': '/* 页面：首页 | 功能：欢迎区、统计卡、分类与设备卡片样式 */\n',
  'page-equipment-list.js': '// 页面：设备列表 | 功能：关键词搜索、分类筛选、状态筛选与设备网格\n',
  'page-equipment-list.css': '/* 页面：设备列表 | 功能：搜索栏、筛选胶囊与设备网格样式 */\n',
  'page-equipment-detail.js':
    '// 页面：设备详情 | 功能：规格参数、借用信息、预约入口与底部操作栏\n',
  'page-equipment-detail.css': '/* 页面：设备详情 | 功能：主视觉、参数卡与底部操作栏样式 */\n',
  'page-reservation-create.js':
    '// 页面：创建预约 | 功能：日期时段选择、用途填写、校验与预约提交\n',
  'page-reservation-create.css': '/* 页面：创建预约 | 功能：日期选择、时间段选择与表单样式 */\n',
  'page-reservation-list.js': '// 页面：我的预约 | 功能：状态筛选、预约记录查询与取消预约\n',
  'page-reservation-list.css': '/* 页面：我的预约 | 功能：状态标签、预约卡片与悬浮按钮样式 */\n',
  'page-profile.js': '// 页面：个人中心 | 功能：用户资料、信用数据、主题切换、改密与退出登录\n',
  'page-profile.css': '/* 页面：个人中心 | 功能：用户卡片、功能菜单与设置项样式 */\n',
  'page-auth-login.js': '// 页面：登录 | 功能：学号密码登录、记住临时登录态与跳转首页\n',
  'page-auth-login.css': '/* 页面：登录 | 功能：品牌区、登录表单与提示卡样式 */\n',
  'page-auth-register.js': '// 页面：注册 | 功能：学号、手机号、密码注册与规则校验\n',
  'page-auth-register.css': '/* 页面：注册 | 功能：注册表单与学号规则提示样式 */\n',
  'page-auth-forgot.js': '// 页面：找回/修改密码 | 功能：手机号验证码校验与密码重置\n',
  'page-auth-forgot.css': '/* 页面：找回/修改密码 | 功能：验证码表单与提示样式 */\n',
  'component-tab-bar.js': '// 组件：底部导航 | 功能：首页/设备/预约/我的四个 Tab 切换\n',
  'component-tab-bar.css': '/* 组件：底部导航 | 功能：TabBar 布局与纯 CSS 图标样式 */\n',
  'component-nav-bar.js': '// 组件：顶部导航 | 功能：返回按钮与页面标题\n',
  'component-nav-bar.css': '/* 组件：顶部导航 | 功能：导航栏与返回按钮样式 */\n',
  'component-status-tag.js': '// 组件：状态标签 | 功能：按状态显示颜色与文字\n',
  'component-status-tag.css': '/* 组件：状态标签 | 功能：状态标签颜色与边框样式 */\n',
  'component-empty-state.js': '// 组件：空状态 | 功能：无数据时的占位提示\n',
  'component-empty-state.css': '/* 组件：空状态 | 功能：空状态图标与文字样式 */\n',
  'component-equipment-card.js': '// 组件：设备卡片 | 功能：设备展示、状态标签与详情跳转\n',
  'component-equipment-card.css': '/* 组件：设备卡片 | 功能：横排/网格设备卡片样式 */\n',
  'component-section-header.js': '// 组件：区块标题 | 功能：标题、副标题与更多入口\n',
  'component-section-header.css': '/* 组件：区块标题 | 功能：标题布局与更多按钮样式 */\n',
  'store-user.js': '// 状态：用户资料 | 功能：保存登录后的用户基本信息\n',
  'store-auth.js': '// 状态：登录态 | 功能：学号与手机号的临时记忆和退出清理\n',
  'store-app.js': '// 状态：应用配置 | 功能：深浅主题切换与本地持久化\n',
  'store-reservation.js': '// 状态：预约记录 | 功能：缓存当前用户的预约列表\n',
  'api-client.js': '// 接口层：业务 API | 功能：统一封装设备、预约、鉴权与用户资料请求\n',
  'utils-format.js': '// 工具：格式化 | 功能：日期、状态文案与标签色转换\n',
  'composable-auth-guard.js': '// 组合函数：登录守卫 | 功能：页面显示时检查登录态并跳转登录页\n',
  'composable-theme.js': '// 组合函数：主题 | 功能：根据当前主题返回页面根 class\n',
  'mock-accounts.js': '// Mock：账号库 | 功能：本地模拟注册、登录与验证码\n',
  'mock-data.js': '// Mock：业务数据 | 功能：分类、设备、预约与用户演示数据\n'
}

function folderFor(file) {
  if (file.startsWith('page-')) return 'pages'
  if (file.startsWith('component-')) return 'components'
  if (file.startsWith('store-')) return 'stores'
  if (file.startsWith('composable-')) return 'composables'
  if (file === 'api-client.js') return 'api'
  if (file === 'utils-format.js') return 'utils'
  if (file.startsWith('mock-')) return 'mocks'
  return 'core'
}

function readAsset(file) {
  const target = file.startsWith('assets/') ? path.join(ROOT, file) : path.join(ASSETS, file)
  return fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : ''
}

function refsFrom(content) {
  const refs = new Set()
  const pattern = /(?:assets\/|\/assets\/|\.\/|\.\.\/)([A-Za-z0-9_.@-]+\.(?:js|css))/g
  for (const match of content.matchAll(pattern)) refs.add(match[1])
  return refs
}

function stripHeader(content, file) {
  const firstNewline = content.indexOf('\n')
  if (firstNewline < 0) return content
  const first = content.slice(0, firstNewline)
  if (file.endsWith('.js') && first.startsWith('// ')) return content.slice(firstNewline + 1)
  if (file.endsWith('.css') && first.startsWith('/* ')) return content.slice(firstNewline + 1)
  return content
}

function headerFor(file) {
  return (
    HEADERS[file] ||
    (file.endsWith('.js') ? `// ${file} | 功能：构建模块\n` : `/* ${file} | 功能：构建样式 */\n`)
  )
}

function rewriteRefs(content, currentRootRelative, pathMap) {
  const pattern = /(assets\/|\/assets\/|\.\/|\.\.\/)([A-Za-z0-9_.@-]+\.(?:js|css))/g
  return content.replace(pattern, (full, prefix, file) => {
    const target = pathMap.get(file)
    if (!target) return full
    if (prefix === 'assets/' || prefix === '/assets/') {
      return `${prefix.startsWith('/') ? '/' : ''}${target}`
    }
    const fromDir = path.posix.dirname(currentRootRelative)
    let relative = path.posix.relative(fromDir, target)
    if (!relative.startsWith('.')) relative = `./${relative}`
    return relative
  })
}

function movePreserving(source, destinationDir) {
  if (!fs.existsSync(source)) return
  fs.mkdirSync(destinationDir, { recursive: true })
  const ext = path.extname(source)
  const base = path.basename(source, ext)
  let target = path.join(destinationDir, path.basename(source))
  let counter = 1
  while (fs.existsSync(target)) {
    target = path.join(destinationDir, `${base}-${counter}${ext}`)
    counter += 1
  }
  fs.renameSync(source, target)
}

function main() {
  const queue = ['index.html', 'assets/app-main.js']
  const seen = new Set()
  const contents = new Map()

  while (queue.length) {
    const ref = queue.shift()
    if (seen.has(ref)) continue
    seen.add(ref)
    const content =
      ref === 'index.html' ? fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') : readAsset(ref)
    if (!content) continue
    contents.set(ref, content)
    for (const next of refsFrom(content)) queue.push(`assets/${next}`)
  }

  const pathMap = new Map()
  for (const ref of seen) {
    if (!/\.(js|css)$/.test(ref)) continue
    const file = path.basename(ref)
    const folder = folderFor(file)
    pathMap.set(file, `assets/${folder}/${file}`)
  }

  for (const [ref, original] of contents) {
    if (ref === 'index.html') continue
    const file = path.basename(ref)
    const targetRoot = pathMap.get(file)
    if (!targetRoot || !/\.(js|css)$/.test(file)) continue
    const targetPath = path.join(ROOT, targetRoot)
    fs.mkdirSync(path.dirname(targetPath), { recursive: true })
    const rewritten = rewriteRefs(stripHeader(original, file), targetRoot, pathMap)
    fs.writeFileSync(targetPath, headerFor(file) + rewritten, 'utf8')
  }

  const indexContent = rewriteRefs(
    contents.get('index.html') || fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'),
    'index.html',
    pathMap
  )
  fs.writeFileSync(path.join(ROOT, 'index.html'), indexContent, 'utf8')

  for (const entry of fs.readdirSync(ASSETS, { withFileTypes: true })) {
    if (entry.isFile()) movePreserving(path.join(ASSETS, entry.name), LEGACY)
  }

  console.log(`Organized ${pathMap.size} active files into folders; legacy files kept in _legacy/`)
}

main()
