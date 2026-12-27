# 校园实验室设备借用预约小程序 · 用户端前端

基于 **uni-app + Vue 3 + Vite + TypeScript + Pinia** 的用户端前端框架，面向微信小程序，同时可编译为 H5 在浏览器中预览。设计参考玻璃拟态与深色海洋风格：低饱和深蓝、半透明磨砂面板、细边框、轻量字体，支持深色 / 浅色主题切换。

## 一、快速运行

```bash
npm install

# H5 浏览器预览（推荐先跑这个）
npm run dev:h5
# 浏览器打开 http://localhost:5173

# 微信小程序开发
npm run dev:mp-weixin
# 打开微信开发者工具，导入 dist/dev/mp-weixin

# 生产构建
npm run build:h5
npm run build:mp-weixin

# 类型检查
npm run type-check
```

> 当前默认使用内置 Mock 数据，无需后端即可完整体验所有页面与交互。

## 二、页面结构

| 页面 | 路径 | 说明 |
| --- | --- | --- |
| 首页 | `pages/index/index.vue` | 欢迎区、搜索入口、数据概览、设备分类、热门设备、最近预约 |
| 设备列表 | `pages/equipment/list.vue` | 关键词搜索、分类筛选、状态筛选、设备网格 |
| 设备详情 | `pages/equipment/detail.vue` | 设备视觉、规格参数、借用信息、预约入口 |
| 创建预约 | `pages/reservation/create.vue` | 日期选择、时段选择、用途填写、表单校验与提交 |
| 我的预约 | `pages/reservation/list.vue` | 状态筛选、预约记录、取消预约、下拉刷新 |
| 个人中心 | `pages/profile/index.vue` | 用户信息、信用数据、功能菜单、主题切换 |
| 登录 | `pages/auth/login.vue` | 学号 + 密码登录，演示账号入口 |
| 注册 | `pages/auth/register.vue` | 学号 + 手机号 + 密码注册 |
| 找回 / 修改密码 | `pages/auth/forgot.vue` | 手机号验证码重置密码，两种模式共用 |
| 管理员登录 | `pages/admin/login.vue` | 独立管理员账号密码入口 |
| 管理后台 | `pages/admin/index.vue` | 预约审核：通过、驳回、审核意见 |

TabBar 为自定义组件（纯 CSS 图标，无图片资源依赖），位于 `src/components/TabBar.vue`。

## 三、目录说明

```
src/
├── api/           # 业务 API 封装（页面只调用这一层）
├── components/    # 公共组件
├── composables/   # 组合式函数
├── mock/          # Mock 数据与接口处理器（联调后可移除引用）
├── pages/         # 页面
├── store/         # Pinia 状态管理
├── styles/        # 全局设计系统
├── types/         # TypeScript 类型定义
└── utils/         # 请求封装、格式化工具
```

## 四、后端联调（重点）

所有数据请求统一走 `src/utils/request.ts` 的 `request<T>()`，页面与组件**不直接调用数据库或云函数**。后端成员只需按以下约定实现接口，前端切换配置即可。

### 1. 切换接入模式

修改 `src/utils/request.ts` 中的 `backendConfig`：

```ts
export const backendConfig = {
  mode: 'mock',       // 'mock' | 'cloud' | 'http'
  cloudEnv: '',       // mode='cloud' 时填微信云开发环境 ID
  baseUrl: '',        // mode='http' 时填服务根地址
  showLoading: false
}
```

- `mock`：本地模拟数据，当前默认。
- `cloud`：微信小程序云函数模式，调用 `wx.cloud.callFunction({ name: 动作前缀, data: { action, ...参数 } })`。
- `http`：自建 HTTP 服务模式，向 `${baseUrl}/${action}` 发起 POST JSON 请求。

### 2. 统一响应格式

后端需返回统一结构，前端会自动解包 `data`：

```json
{ "code": 0, "message": "ok", "data": {} }
```

`code !== 0` 视为失败，前端弹出 `message` 提示。

### 3. 接口契约（后端按此实现）

#### 3.1 调用约定

| 模式 | 调用方式 | 说明 |
| --- | --- | --- |
| `cloud` | `wx.cloud.callFunction({ name: action.split('/')[0], data: { action, ...params } })` | 云函数名取 `action` 中 `/` 前的部分，例如 `equipment/list` → 云函数 `equipment`，入参含 `action: 'list'` |
| `http` | `POST ${baseUrl}/${action}`，`Content-Type: application/json` | 例如 `POST https://api.xxx.com/equipment/list`，Body 为参数对象 |
| `mock` | 本地内置处理器 | 无需后端，用于演示 |

所有接口的响应体必须统一为：

```json
{
  "code": 0,
  "message": "ok",
  "data": {}
}
```

- `code = 0`：成功，前端取 `data`。
- `code != 0`：失败，前端将 `message` 作为 toast 提示。
- `data` 的类型按每个接口约定；布尔接口返回 `true`。
- 入参均为对象；标注 `?` 的字段可缺省，后端按默认值处理。

#### 3.2 公共枚举与字段约定

| 名称 | 取值 | 说明 |
| --- | --- | --- |
| `EquipmentStatus` | `available` / `busy` / `maintenance` | 可借用 / 已借出 / 维护中 |
| `ReservationStatus` | `pending` / `approved` / `rejected` / `returned` / `cancelled` | 待审核 / 已通过 / 已驳回 / 已归还 / 已取消 |
| `categoryId` | `electronic` / `computing` / `mechanical` / `optics` | 电子测量 / 计算设备 / 机械工具 / 光学器材 |
| `date` | `YYYY-MM-DD` | 例如 `2026-12-18` |
| `startTime` / `endTime` | `HH:mm` | 例如 `09:00`，24 小时制 |
| `createdAt` | `YYYY-MM-DD HH:mm` | 例如 `2026-12-15 20:30` |
| `studentId` | 字符串 | 本校学号，默认规则 `^\d{4}(01\|02\|03)\d{6}$`，以 `src/config/auth.ts` 为准 |
| `phone` | 字符串 | 手机号，`^1[3-9]\d{9}$` |

#### 3.3 公共数据结构

**Category**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 分类 ID |
| `name` | string | 分类名称 |
| `glyph` | string | 展示用符号 |
| `accent` | string | 展示用色值，如 `#6d8cff` |

**EquipmentSpec**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `label` | string | 参数名，如「带宽」 |
| `value` | string | 参数值，如「100 MHz」 |

**Equipment**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 设备 ID |
| `name` | string | 设备名称 |
| `model` | string | 型号 |
| `categoryId` | string | 分类 ID |
| `categoryName` | string | 分类名称 |
| `glyph` | string | 展示符号 |
| `accent` | string | 展示色值 |
| `status` | EquipmentStatus | 借用状态 |
| `location` | string | 取件地点 |
| `department` | string | 所属实验室 |
| `stock` | number | 总数 |
| `available` | number | 当前可借数 |
| `rating` | number | 评分，如 `4.9` |
| `description` | string | 设备说明 |
| `specs` | EquipmentSpec[] | 规格参数列表 |
| `tags` | string[] | 标签列表 |

**Reservation**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 预约 ID |
| `contactPhone` | string | 预约时填写的联系方式，必填 |
| `reviewRemark` | string? | 管理员审核意见 |
| `studentId` | string | 预约人学号，用于按学号隔离记录 |
| `equipmentId` | string | 设备 ID |
| `equipmentName` | string | 设备名称（冗余，便于列表展示） |
| `equipmentGlyph` | string | 设备展示符号 |
| `equipmentAccent` | string | 设备展示色值 |
| `date` | string | 借用日期 |
| `startTime` | string | 开始时间 |
| `endTime` | string | 结束时间 |
| `purpose` | string | 借用用途 |
| `status` | ReservationStatus | 预约状态 |
| `createdAt` | string | 提交时间 |
| `remark` | string? | 备注 |

**UserProfile**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 用户 ID，可与 `studentId` 相同 |
| `name` | string | 姓名或昵称 |
| `studentId` | string | 学号 |
| `college` | string | 学院 |
| `avatarText` | string | 头像文字，如「林」 |
| `borrowCount` | number | 累计借用次数 |
| `creditScore` | number | 信用分 |
| `phone` | string | **脱敏手机号**，如 `138****6688`，用于个人中心展示 |

**LoginResult**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `studentId` | string | 登录学号 |
| `phone` | string | **完整手机号**，用于「修改密码」页自动填充；生产环境需 HTTPS |
| `profile` | UserProfile | 用户资料 |

**SendCodeResult**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `demoCode` | string? | 仅 Mock 模式返回，用于演示；真实后端**不要返回** |
| `expiresIn` | number | 有效期秒数，默认 `300` |

#### 3.4 接口明细

##### 3.4.1 `equipment/categories`

- 前端调用：`api.getCategories()`
- 请求参数：无
- 返回 `data`：`Category[]`
- 业务规则：返回全部有效分类；顺序与前端展示顺序一致即可。

```json
{ "code": 0, "message": "ok", "data": [{ "id": "electronic", "name": "电子测量", "glyph": "◈", "accent": "#6d8cff" }] }
```

##### 3.4.2 `equipment/list`

- 前端调用：`api.getEquipmentList({ keyword, categoryId, status })`
- 请求参数：

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `keyword` | string | 否 | `''` | 模糊匹配 `name` / `model` / `tags` |
| `categoryId` | string | 否 | `all` | `all` 或具体分类 ID |
| `status` | string | 否 | `all` | `all` 或 EquipmentStatus |

- 返回 `data`：`Equipment[]`
- 业务规则：按条件筛选；无结果返回空数组 `[]`。

```json
{ "keyword": "示波器", "categoryId": "all", "status": "available" }
```

##### 3.4.3 `equipment/detail`

- 前端调用：`api.getEquipmentDetail(id)`
- 请求参数：`{ "id": "EQ-1001" }`
- 返回 `data`：`Equipment`
- 业务规则：设备不存在时返回 `code != 0`，`message` 为「设备不存在」。

##### 3.4.4 `reservation/list`

- 前端调用：`api.getReservationList(status, studentId)`
- 请求参数：

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `status` | string | 否 | `all` | `all` 或 ReservationStatus |
| `studentId` | string | 是（当前前端会传） | 无 | 只返回该学号的预约记录 |

- 返回 `data`：`Reservation[]`
- 业务规则：**必须按 `studentId` 过滤**，不得返回其他学生的记录；再按 `status` 过滤；无结果返回 `[]`。生产环境应从登录态取学号，`studentId` 入参仅用于 Mock 兼容。

```json
{ "status": "pending", "studentId": "202401180032" }
```

##### 3.4.5 `reservation/create`

- 前端调用：`api.createReservation(payload, studentId)`
- 请求参数：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `studentId` | string | 是 | 预约人学号 |
| `equipmentId` | string | 是 | 设备 ID |
| `date` | string | 是 | `YYYY-MM-DD` |
| `startTime` | string | 是 | `HH:mm` |
| `endTime` | string | 是 | `HH:mm`，必须晚于 `startTime` |
| `purpose` | string | 是 | 借用用途 |
| `contactPhone` | string | 是 | 联系方式，手机号格式 |
| `remark` | string | 否 | 备注 |

- 返回 `data`：完整 `Reservation`
- 业务规则：
  - 校验设备存在且 `available > 0`；
  - 新记录 `status` 固定为 `pending`；
  - 后端生成 `id`、`createdAt`，并回填 `equipmentName` / `equipmentGlyph` / `equipmentAccent`；
  - 建议再次校验 `startTime < endTime` 与时段冲突。

```json
{
  "studentId": "202401180032",
  "equipmentId": "EQ-1001",
  "date": "2026-12-18",
  "startTime": "09:00",
  "endTime": "11:00",
  "purpose": "数字电路课程实验",
  "contactPhone": "13800138000",
  "remark": "请提前领取"
}
```

##### 3.4.6 `reservation/cancel`

- 前端调用：`api.cancelReservation(id)`
- 请求参数：`{ "id": "RS-20261214-003" }`
- 返回 `data`：`true`
- 业务规则：记录不存在时失败；建议仅允许 `pending` 状态取消，并将 `status` 改为 `cancelled`；后端应校验该记录属于当前登录学生。

##### 3.4.7 `auth/check-student`

- 前端调用：`api.checkStudent(studentId)`
- 请求参数：`{ "studentId": "202401180032" }`
- 返回 `data`：`{ "valid": true }`
- 业务规则：按本校学号规则校验；非法学号返回 `valid: false`，不要报错。

##### 3.4.8 `auth/register`

- 前端调用：`api.register({ studentId, password, phone })`
- 请求参数：

| 参数 | 类型 | 必填 | 规则 |
| --- | --- | --- | --- |
| `studentId` | string | 是 | 本校学号规则 |
| `password` | string | 是 | 长度 ≥ 6 |
| `phone` | string | 是 | `^1[3-9]\d{9}$` |

- 返回 `data`：`{ "studentId": "202401180032" }`
- 业务规则：
  - 学号不符合本校规则 → 失败；
  - 手机号格式错误 → 失败；
  - 学号或手机号已注册 → 失败；
  - 密码后端必须哈希存储，不要明文入库。

##### 3.4.9 `auth/login`

- 前端调用：`api.login({ studentId, password })`
- 请求参数：`{ "studentId": "202401180032", "password": "123456" }`
- 返回 `data`：`LoginResult`
- 业务规则：
  - 学号不符合本校规则 → 失败；
  - 学号未注册 → 失败；
  - 密码错误 → 失败；
  - 成功时返回**完整手机号**（`phone` 字段），前端用它预填「修改密码」页；
  - 生产环境建议同时下发 token，但当前前端类型未消费该字段，可后续扩展。

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "studentId": "202401180032",
    "phone": "13800138000",
    "profile": {
      "id": "202401180032",
      "name": "林同学",
      "studentId": "202401180032",
      "college": "计算机与信息工程学院",
      "avatarText": "林",
      "borrowCount": 12,
      "creditScore": 98,
      "phone": "138****6688"
    }
  }
}
```

##### 3.4.10 `auth/send-code`

- 前端调用：`api.sendCode(phone)`
- 请求参数：`{ "phone": "13800138000" }`
- 返回 `data`：`SendCodeResult`
- 业务规则：
  - 手机号未注册 → 失败；
  - 生成 6 位数字验证码，绑定手机号，有效期 `300` 秒，一次性使用；
  - 真实后端通过短信下发验证码，响应中**不要返回 `demoCode`**；
  - 建议做频率限制，例如同手机号 60 秒内不可重复发送。

```json
{ "code": 0, "message": "ok", "data": { "expiresIn": 300 } }
```

##### 3.4.11 `auth/reset-password`

- 前端调用：`api.resetPassword({ phone, code, password })`
- 请求参数：

| 参数 | 类型 | 必填 | 规则 |
| --- | --- | --- | --- |
| `phone` | string | 是 | 注册手机号 |
| `code` | string | 是 | 6 位验证码 |
| `password` | string | 是 | 新密码，长度 ≥ 6 |

- 返回 `data`：`true`
- 业务规则：
  - 手机号未注册 → 失败；
  - 验证码错误、过期或已使用 → 失败；
  - 新密码长度不足 → 失败；
  - 成功后更新密码哈希，并作废该验证码。

##### 3.4.12 `user/profile`

- 前端调用：`api.getProfile(studentId)`
- 请求参数：`{ "studentId": "202401180032" }`；不传时返回默认/演示资料。
- 返回 `data`：`UserProfile`
- 业务规则：
  - 按 `studentId` 查询用户资料；
  - `phone` 字段必须脱敏返回，如 `138****6688`；
  - 生产环境应从登录态取学号，忽略客户端传入值。

##### 3.4.13 `user/update`

- 前端调用：`api.updateProfile(payload)`
- 请求参数：`Partial<UserProfile>`，可只传需要更新的字段，例如 `{ "borrowCount": 13 }`
- 返回 `data`：更新后的完整 `UserProfile`
- 业务规则：
  - 不允许通过此接口修改 `studentId` / `id`；
  - `phone` 变更应走验证码流程，不建议直接更新；
  - 当前前端未提供该入口，接口保留供后续扩展。

> 说明：退出登录是前端本地清理登录态，不调用后端接口。

#### 3.5 数据库集合建议

| 集合 | 关键字段 | 索引建议 |
| --- | --- | --- |
| `categories` | `_id`, `name`, `glyph`, `accent` | 无 |
| `equipment` | `_id`, `categoryId`, `status`, `name`, `model` | `categoryId`、`status` |
| `reservations` | `_id`, `studentId`, `equipmentId`, `status`, `date` | `studentId + status`、`studentId + createdAt` |
| `accounts` | `_id`, `studentId`, `phone`, `passwordHash` | `studentId` 唯一、`phone` 唯一 |
| `verification_codes` | `phone`, `code`, `expiresAt`, `used` | `phone + code` |

前端类型定义位于 `src/types/index.ts`，可直接作为后端 DTO / 数据库字段参考。

### 4. 联调步骤

1. 后端按第 3 节接口契约实现并返回统一格式。
2. 前端将 `backendConfig.mode` 改为 `cloud` 或 `http`，填入环境配置。
3. 微信小程序端联调时，在微信开发者工具中开启云开发并初始化环境。
4. 联调完成后可移除 `src/main.ts` 中的 `import './mock'`（保留也不影响运行）。

## 五、设计系统

主题变量集中在 `src/styles/global.scss`：

- `.theme-dark` / `.theme-light` 两套 CSS 变量（背景、表面、边框、文字、主色、阴影等）。
- 通用类：`glass-card`、`glass-panel`、`btn-primary`、`chip`、`title-*`、`text-*` 等。
- 主题状态由 `src/store/app.ts` 管理，切换结果持久化到本地缓存。

## 六、分工边界说明

本工程为**成员一（用户端页面负责人）**交付物，包含：

- 全部用户端页面与交互流程
- 设计系统与公共组件
- API 抽象层与后端联调契约
- Mock 数据（便于无后端演示）

后端云函数 / 数据库、管理端页面由其他成员负责，通过第四节约定接入。

## 七、登录、注册与密码找回

### 演示账号

- 学号：`202401180032`
- 密码：`123456`
- 手机号：`13800138000`

管理员账号：

- 管理员账号：`admin`
- 密码：`admin123`

注册页可自行新增账号；手机号需为本人真实格式，用于找回密码。学生登录页底部提供「管理员入口」。

### 本校学生判断

学号规则集中在 `src/config/auth.ts`：

```ts
studentIdPattern: /^\d{4}(01|02|03)\d{6}$/
```

默认规则为 12 位数字，第 5-6 位是本校学院代码（01 / 02 / 03）。注册与登录时均会校验，**不符合规则无法进入**。实际使用时按学校真实学号规则修改 `studentIdPattern` 与 `studentIdHint` 即可，页面提示会自动同步。

### 临时登录态

- 登录成功后学号与手机号写入本地缓存，由 `src/store/auth.ts` 的 `useAuthStore` 维护，作为临时记忆。
- `src/App.vue` 中通过 `uni.addInterceptor` 拦截 `navigateTo` / `switchTab` / `redirectTo` / `reLaunch`，未登录时自动跳转登录页；应用启动时若未登录也会跳转登录页。
- 每个受保护页面调用 `src/composables/useAuthGuard.ts` 的 `useAuthGuard()`，在 `onShow` 时再次校验，覆盖 H5 直接修改 hash 地址的场景。
- 退出登录会立即清除本地缓存并重定向到登录页。

### 验证码流程

1. 登录页点击「忘记密码」，或在个人中心点击「修改密码」。
2. 输入注册时的手机号，点击「获取验证码」。
3. Mock 模式下验证码通过弹窗直接显示（真实后端应改为短信下发，接口不返回 `demoCode`）。
4. 验证码 5 分钟内有效且一次性使用，校验通过后设置新密码。

> 当前 Mock 账号库在 `src/mock/accounts.ts`，使用本地缓存模拟后端数据库，刷新页面不会丢失。切换到 `cloud` / `http` 模式后，由后端成员按第 3 节接口契约落库即可，前端代码无需改动。

预约记录已按学号隔离：`reservation/list` 与 `reservation/create` 都会传入当前登录学号，后端必须按 `studentId` 过滤和写入，避免不同学生看到彼此的预约记录。

### 管理端接口补充

管理员与学生使用**不同入口、不同角色**，管理端接口如下：

| action | 入参 | 返回 data | 说明 |
| --- | --- | --- | --- |
| `admin/login` | `{ username, password }` | `AdminProfile` | 管理员登录 |
| `admin/reservations` | `{ status }` | `Reservation[]` | 查询全部预约，支持 `pending/approved/rejected/all` |
| `admin/review` | `{ id, status, remark? }` | `boolean` | 审核预约，`status` 只能是 `approved` 或 `rejected` |

审核规则：

- 仅 `pending` 状态可审核，重复审核应失败。
- `status = rejected` 时 `remark` 必填。
- 审核成功后写入 `status`、`reviewRemark`，并可记录审核时间与审核人。
- 后端必须校验调用者管理员身份，学生角色不得调用。

演示管理员账号：`admin / admin123`。登录页底部有「管理员入口」。

## 八、代码规范与构建产物命名

### 1. 源码规范

统一使用 Prettier 工程格式：

```bash
# 批量添加文件级精简注释并格式化源码
npm run annotate:src

# 仅格式化源码
npm run format

# 检查源码格式
npm run format:check
```

配置位于 `.prettierrc` / `.prettierignore` / `.editorconfig`。源码风格：2 空格、单引号、无分号、行宽 100、LF 换行。

### 2. 构建产物可读化

H5 构建默认生成稳定英文文件名，不生成 `index-Dl5A7nQK.js` 这类哈希名：

```bash
npm run build:h5
```

构建后自动生成并格式化：

- `app-main.js` / `app-main.css`
- `page-home.js` / `page-home.css`
- `page-equipment-list.js`
- `page-equipment-detail.js`
- `page-reservation-create.js`
- `page-reservation-list.js`
- `page-profile.js`
- `page-auth-login.js`
- `page-auth-register.js`
- `page-auth-forgot.js`
- `store-user.js`、`store-auth.js`、`api-client.js`、`utils-format.js`
- `component-tab-bar.js`、`component-nav-bar.js` 等

每个 JS/CSS 文件头部都有中文说明。`scripts/readable-dist.js` 会把仍带哈希的引用重写成语义化名称，并把 `index$g` 之类内部别名替换为 `UniView`、`UniText`、`UniPicker` 等可读名称。

历史生成的旧哈希文件仍保留在目录中，但不再被入口引用。

### 3. 产物目录分层

H5 构建产物会按模块分层，避免 `assets/` 根目录堆积大量文件：

```text
dist/build/h5/assets/
├── core/           # 应用入口、Vue 辅助、uni-app 基础样式
├── pages/          # 各页面 JS/CSS，例如 page-home、page-auth-login
├── components/     # TabBar、NavBar、设备卡片等组件
├── stores/         # 登录态、用户、主题、预约状态
├── composables/    # 登录守卫、主题组合函数
├── api/            # 业务 API 封装
├── utils/          # 格式化工具
└── _legacy/        # 历史哈希产物，仅保留，不再引用
```

每个当前使用的 JS 文件顶部都有明确说明，例如：

```js
// 页面：首页 | 功能：设备概览、分类入口、热门设备与最近预约
```

分层命令：`npm run organize:dist`；已集成在 `npm run build:h5` 中。
