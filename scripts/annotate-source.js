/**
 * Add concise file-level comments to source files.
 * Idempotent: files already containing the marker are skipped.
 */
const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..', 'src')
const NOTES = {
  'main.ts': '应用入口：创建 Vue 应用并挂载 Pinia',
  'App.vue': '根组件：初始化主题、登录态与全局路由守卫',
  'env.d.ts': 'Vite 与 Vue 单文件组件类型声明',
  'uni.scss': '全局 SCSS 变量',
  'api/index.ts': '业务 API 层：页面只调用此处的接口方法',
  'config/auth.ts': '本校学号、手机号与验证码规则配置',
  'composables/useAuthGuard.ts': '页面级登录守卫：未登录时跳转登录页',
  'composables/useTheme.ts': '主题 class 组合函数',
  'mock/accounts.ts': '模拟账号库：登录注册、验证码与临时存储',
  'mock/data.ts': '模拟业务数据：分类、设备、预约与用户资料',
  'mock/index.ts': 'Mock 接口注册：模拟后端全部 action',
  'pages/auth/forgot.vue': '忘记密码与修改密码页：手机号验证码重置',
  'pages/auth/login.vue': '登录页：学号与密码登录',
  'pages/auth/register.vue': '注册页：学号、手机号与密码注册',
  'pages/equipment/detail.vue': '设备详情页：规格、说明、借用信息与预约入口',
  'pages/equipment/list.vue': '设备列表页：搜索、分类筛选与状态筛选',
  'pages/index/index.vue': '首页：设备概览、分类入口、热门设备与最近预约',
  'pages/profile/index.vue': '个人中心：资料、信用、主题、改密与退出登录',
  'pages/reservation/create.vue': '创建预约页：日期时段选择与申请提交',
  'pages/reservation/list.vue': '我的预约页：按状态查询与取消预约',
  'store/app.ts': '主题状态：深色/浅色切换与持久化',
  'store/auth.ts': '登录状态：学号与手机号的临时记忆',
  'store/reservation.ts': '预约状态：缓存当前用户的预约记录',
  'store/user.ts': '用户资料状态：登录后的个人信息',
  'styles/global.scss': '全局设计系统：主题变量、通用类与动效',
  'types/global.d.ts': 'uni-app 全局 API 类型声明',
  'types/index.ts': '业务类型定义：前后端共用数据契约',
  'utils/format.ts': '格式化工具：日期、状态文案与标签色',
  'utils/request.ts': '统一请求封装：Mock / 云函数 / HTTP 三种模式',
  'components/EmptyState.vue': '空状态组件',
  'components/EquipmentCard.vue': '设备卡片组件：支持横排和网格布局',
  'components/NavBar.vue': '顶部导航栏组件：返回按钮与标题',
  'components/SectionHeader.vue': '区块标题组件：标题、副标题与更多入口',
  'components/StatusTag.vue': '状态标签组件：按状态显示颜色与文字',
  'components/TabBar.vue': '底部导航栏组件：纯 CSS 图标，无图片依赖'
}

function noteFor(relative) {
  if (NOTES[relative]) return NOTES[relative]
  return `${relative} 源码文件`
}

function addNote(filePath, relative) {
  const content = fs.readFileSync(filePath, 'utf8')
  if (content.includes('文件说明：')) return false

  const note = noteFor(relative)
  let next
  if (filePath.endsWith('.vue')) {
    next = `<!-- 文件说明：${note} -->\n${content}`
  } else if (filePath.endsWith('.scss')) {
    next = `/* 文件说明：${note} */\n${content}`
  } else {
    next = `// 文件说明：${note}\n${content}`
  }
  fs.writeFileSync(filePath, next, 'utf8')
  return true
}

let count = 0
for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
  if (entry.isFile()) {
    const ext = path.extname(entry.name)
    if (['.ts', '.vue', '.scss'].includes(ext)) {
      count += addNote(path.join(ROOT, entry.name), entry.name) ? 1 : 0
    }
  }
}

for (const dir of [
  'api',
  'components',
  'composables',
  'config',
  'mock',
  'pages',
  'store',
  'styles',
  'types',
  'utils'
]) {
  const walk = (current, prefix) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name)
      const relative = `${prefix}/${entry.name}`
      if (entry.isDirectory()) walk(full, relative)
      else if (['.ts', '.vue', '.scss'].includes(path.extname(entry.name))) {
        count += addNote(full, relative) ? 1 : 0
      }
    }
  }
  walk(path.join(ROOT, dir), dir)
}

console.log(`Source comments added to ${count} files.`)
