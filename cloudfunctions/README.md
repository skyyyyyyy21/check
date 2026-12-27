# 云函数后端框架

微信云开发后端，与前端 `src/api/index.ts` 的 action 一一对应。所有云函数返回统一结构：

```json
{ "code": 0, "message": "ok", "data": {} }
```

`code != 0` 时前端会把 `message` 作为 toast 提示。

## 目录

```
cloudfunctions/
├── equipment/        # 设备分类 / 列表 / 详情
├── reservation/      # 预约列表 / 创建 / 取消
├── auth/             # 注册 / 登录 / 学号校验 / 验证码 / 重置密码
├── user/             # 用户资料查询 / 更新
├── admin/            # 管理员登录 / 预约查询 / 审核
├── cron-init-db/     # 一次性初始化演示数据
├── seed-data.json    # 演示数据种子
└── README.md
```

每个云函数目录下有 `index.js`（入口）、`_shared.js`（公共工具）、`package.json`（依赖 `wx-server-sdk`）。

## action 对照

| action | 云函数 | 说明 |
| --- | --- | --- |
| `equipment/categories` | `equipment` | 设备分类 |
| `equipment/list` | `equipment` | 设备筛选 |
| `equipment/detail` | `equipment` | 设备详情 |
| `reservation/list` | `reservation` | 按学号查询预约 |
| `reservation/create` | `reservation` | 创建预约 |
| `reservation/cancel` | `reservation` | 取消预约 |
| `auth/check-student` | `auth` | 学号校验 |
| `auth/register` | `auth` | 注册 |
| `auth/login` | `auth` | 登录 |
| `auth/send-code` | `auth` | 发送验证码 |
| `auth/reset-password` | `auth` | 重置密码 |
| `user/profile` | `user` | 用户资料 |
| `user/update` | `user` | 更新资料 |
| `admin/login` | `admin` | 管理员登录 |
| `admin/reservations` | `admin` | 预约列表 |
| `admin/review` | `admin` | 审核预约 |

## 部署步骤

1. 微信开发者工具打开 `dist/build/mp-weixin`（或任意指向云开发的项目），顶部「云开发」进入控制台，确认环境 ID；
2. 项目根目录新建/确认云函数根目录为 `cloudfunctions/`（在 `project.config.json` 的 `cloudfunctionRoot` 写入 `"cloudfunctions/"`）；
3. 分别右键 `equipment`、`reservation`、`auth`、`user`、`admin`、`cron-init-db` 目录 →「上传并部署：云端安装依赖」；
4. 在云函数测试里对 `cron-init-db` 传空对象 `{}` 调用一次，导入演示数据（分类、设备、演示账号、管理员）；
5. 前端把 `src/utils/request.ts` 的 `backendConfig.mode` 改为 `'cloud'`，`cloudEnv` 填你的环境 ID，执行 `npm run build:mp-weixin`。

> 若 `cron-init-db` 的部署菜单里不能直接调用 `seed-data.json`，把 `seed-data.json` 一起放进该云函数目录上传即可（当前就是放在 cloudfunctions 根下，需拷贝一份到 `cron-init-db/` 内，或直接在控制台手动导入）。

## 集合与索引建议

| 集合 | 关键字段 | 索引 |
| --- | --- | --- |
| `categories` | `id / name / glyph / accent` | 无 |
| `equipment` | `id / categoryId / status / name / model` | `categoryId`、`status` |
| `reservations` | `id / studentId / equipmentId / status / date` | `studentId + status`、`studentId + createdAt` |
| `accounts` | `studentId / phone / passwordHash` | `studentId` 唯一、`phone` 唯一 |
| `verification_codes` | `phone / code / expiresAt / used` | `phone + code` |
| `admins` | `username / passwordHash` | `username` 唯一 |

## 业务规则（已实现）

- 密码使用 `crypto.scryptSync` 哈希存储，不落明文；
- 注册校验学号规则 `/^\d{4}(01|02|03)\d{6}$/`、手机号 `/^1[3-9]\d{9}$/`、密码长度 ≥ 6；
- 登录校验学号规则，失败提示「学号未注册」「密码错误」；
- 验证码 6 位、300 秒有效、一次性使用；
- 预约创建校验设备存在与库存、`startTime < endTime`、同设备同日期时段冲突；
- 预约取消仅允许 `pending`；
- 管理员审核仅允许 `pending` 状态，驳回必须填写审核意见；
- `user/update` 白名单字段，不允许修改 `studentId` / `id` / `phone`；
- `user/profile` 返回脱敏手机号（`138****6688`）。

## 待补/生产Notes

- 管理端接口应校验调用者管理员身份（当前按 `event.adminUsername` 透传，生产环境应下发 token 校验）；
- `reservation/create` / `reservation/list` 目前信任前端传入的 `studentId`，生产环境应从登录态取；
- `auth/send-code` 目前不真正下发短信（不返回验证码），需接入短信服务；
- `cron-init-db` 为一次性脚本，上线后可在控制台删除。
