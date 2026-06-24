# LINE Mini App 开发指南

本文件用于定义 `安心守护（あんしんまもり）` 的正式开发规范。

当 `PROJECT_PRD.md`、`project_rules.md`、历史实现习惯 与 LINE Developers 官方最新规范存在冲突时，处理优先级如下：

1. LINE Developers 官方文档与官方政策
2. 本文件
3. `project_rules.md`
4. `PROJECT_PRD.md`
5. 既有代码实现

如果发现冲突且影响实现方向，必须先与开发者确认，再修改文档与代码。

## 1. 项目定位

- 本项目是一个 `LINE Mini App`。
- 本项目的技术本质是 `LIFF Web App`，不是微信/抖音/支付宝等原生小程序。
- 前端运行在 `LINE App 内的 LIFF Browser` 与 `外部浏览器` 两种场景。
- 发起人主要通过 Mini App 管理见守流程。
- 被邀请人应尽量不需要频繁打开 Mini App，主要操作通过 `LINE Message` 完成。

## 2. 正式技术栈

### 前端

- `Next.js`
- `App Router`
- `React`
- `TypeScript`
- `TailwindCSS`
- `LIFF SDK`

### 后端

- `Cloudflare Workers`

### 数据库

- `Supabase PostgreSQL`

### 当前不强制

- 不强制使用 `shadcn/ui`
- 不强制使用 Zustand、React Query 等额外状态库
- 不强制在 MVP 阶段引入复杂消息队列、工作流引擎或事件总线

## 3. 开发目标与边界

### 当前阶段必须优先实现

- LINE 登录
- 添加家人
- 邀请加入
- 安否确认消息
- 平安确认
- 需要帮助
- 定时发送
- 未回复提醒
- 历史记录

### 当前阶段禁止主动实现

- Premium 订阅正式能力
- 灾害联动正式生产能力
- 家庭群组
- 多级管理员
- 社交与聊天能力
- AI 聊天
- 复杂会员体系

### 设计边界

- 系统中只有 `User`
- 不引入 `Guardian`、`Protected`、`FamilyGroup`
- 用户之间只存在 `Follow Relationship`
- 地区信息只保存 `都道府县` 与 `市区町村`
- 不做 GPS 实时定位
- 不做后台位置追踪

## 4. 目录结构规范

当前项目应以如下结构持续演进：

```text
src/
├── app/
│   ├── family/
│   │   ├── [id]/
│   │   │   └── page.tsx
│   │   └── add/
│   │       └── page.tsx
│   ├── records/
│   │   └── page.tsx
│   ├── settings/
│   │   └── page.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── auth/
│   ├── home/
│   ├── layout/
│   ├── records/
│   ├── settings/
│   └── ui/
├── lib/
│   ├── line/
│   ├── mock/
│   └── utils.ts
└── types/
    └── domain.ts
```

### 目录职责

#### `src/app`

- 放页面路由与页面级组合逻辑
- 默认优先使用 `Server Component`
- 只有在需要浏览器 API、LIFF SDK、事件处理、局部状态时才使用 `Client Component`

#### `src/components`

- 放通用 UI 与业务组件
- 页面内部可复用的区块优先抽到这里
- 不要把页面专属复杂逻辑塞进全局通用组件

#### `src/lib/line`

- 放 LIFF 相关封装
- 包括初始化、登录态、能力判断、客户端环境判断
- 这里必须与业务逻辑分层，避免页面直接散落调用 `liff.*`

#### `src/lib/mock`

- 放前端 MVP 阶段使用的 mock 数据
- mock 数据文件必须明确标注为开发占位数据
- 正式接入 API 后，可逐步移出核心页面依赖

#### `src/types`

- 放领域类型定义
- 所有页面、组件、接口响应、数据库实体必须优先从这里复用类型

### 后续扩展目录建议

当开始接入真实后端时，建议新增：

```text
src/
├── lib/
│   ├── api/
│   │   ├── client.ts
│   │   ├── auth.ts
│   │   ├── follow.ts
│   │   └── records.ts
│   ├── config/
│   │   └── env.ts
│   └── validators/
│       ├── auth.ts
│       ├── follow.ts
│       └── record.ts
```

Cloudflare Workers 独立目录建议：

```text
workers/
├── src/
│   ├── index.ts
│   ├── routes/
│   ├── middleware/
│   ├── services/
│   ├── repositories/
│   ├── clients/
│   ├── types/
│   └── utils/
├── wrangler.toml
└── package.json
```

## 5. LIFF 登录流程规范

## 5.1 基本原则

- 所有 LINE 登录相关实现必须以 LIFF 官方推荐流程为准。
- 不允许绕开 `liff.init()` 直接假设用户已登录。
- 不允许在未判断运行环境前直接调用需要 LINE 容器的能力。
- 登录逻辑必须同时考虑：
  - LIFF Browser 内打开
  - 外部浏览器打开
  - `LIFF ID` 未配置时的本地 demo 开发模式

## 5.2 标准登录流程

推荐的标准前端流程如下：

1. 页面加载
2. 读取前端公开环境变量中的 `NEXT_PUBLIC_LIFF_ID`
3. 如果未配置 `LIFF ID`
4. 进入 demo/mock 模式，仅用于本地前端开发
5. 如果已配置 `LIFF ID`
6. 调用 `liff.init({ liffId, withLoginOnExternalBrowser: true })`
7. 判断 `liff.isLoggedIn()`
8. 如果未登录
9. 调用 `liff.login()`
10. 登录成功回跳当前页面
11. 再次初始化 `liff`
12. 调用 `liff.getProfile()`
13. 获取 `userId`、`displayName`、`pictureUrl`
14. 将必要的最小身份信息发送给后端换取本系统会话
15. 后续页面使用本系统会话访问业务 API

## 5.3 前端职责

前端只负责：

- 初始化 LIFF
- 判断是否在 LINE 客户端中
- 判断是否已登录
- 获取基础 profile
- 将最小必要身份信息发给后端
- 处理页面 UI 状态

前端不负责：

- 直接信任前端传来的用户身份作为最终身份
- 长期持久化敏感 token
- 在多个页面中复制粘贴登录流程

## 5.4 后端职责

后端负责：

- 接收前端传来的登录结果或授权结果
- 校验用户身份
- 建立本系统业务会话
- 返回本系统使用的 session / user profile
- 控制后续业务接口的访问权限

## 5.5 登录实现规则

- LIFF 初始化代码必须集中封装到 `src/lib/line/`
- 页面组件不得散落重复的 `liff.init()` 实现
- 必须有明确的 loading、not ready、logged out、logged in 四种状态
- 必须考虑 `liff.isInClient()` 为 `false` 的外部浏览器场景
- 登录失败时必须给出可理解的错误提示与重试入口
- 必须记录必要日志，但不得输出敏感 token

## 5.6 推荐时序

```text
Browser -> Next.js Page -> LIFF SDK -> LINE Platform -> Backend(Workers) -> Supabase
```

详细时序：

```text
1. 打开页面
2. Next.js 客户端组件加载
3. 执行 liff.init()
4. 判断登录态
5. 获取 LIFF profile
6. 调用 Workers 鉴权接口
7. Workers 校验并创建业务 session
8. 返回当前系统用户信息
9. 页面进入业务态
```

## 6. 环境变量规范

## 6.1 命名原则

- 前端公开变量必须使用 `NEXT_PUBLIC_` 前缀
- 只有真正需要在浏览器使用的变量才能使用 `NEXT_PUBLIC_`
- 密钥、服务角色 key、数据库管理 key 绝不能暴露到前端
- Workers 与 Next.js 的环境变量必须明确分离

## 6.2 前端环境变量

当前必须支持：

```env
NEXT_PUBLIC_LIFF_ID=
```

后续建议增加：

```env
NEXT_PUBLIC_APP_ENV=local
NEXT_PUBLIC_API_BASE_URL=
NEXT_PUBLIC_LINE_MINI_APP_CHANNEL_ID=
```

### 前端变量说明

#### `NEXT_PUBLIC_LIFF_ID`

- 用途：LIFF 初始化
- 使用位置：浏览器端、客户端组件
- 是否必填：本地纯 UI 开发可为空；联调与正式环境必填

#### `NEXT_PUBLIC_APP_ENV`

- 用途：区分 local / staging / production
- 使用位置：日志、功能开关、调试开关
- 是否必填：建议必填

#### `NEXT_PUBLIC_API_BASE_URL`

- 用途：前端请求 Workers API 的基础地址
- 使用位置：前端 API Client
- 是否必填：接真实后端后必填

#### `NEXT_PUBLIC_LINE_MINI_APP_CHANNEL_ID`

- 用途：前端展示或联调时排查渠道配置
- 使用位置：仅调试、展示，不参与安全判断
- 是否必填：非必填

## 6.3 Workers 环境变量

建议由 `wrangler.toml` / Cloudflare Secret 管理：

```env
APP_ENV=
LINE_CHANNEL_ID=
LINE_CHANNEL_SECRET=
LINE_LOGIN_CHANNEL_ID=
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
APP_SESSION_SECRET=
JMA_BASE_URL=
```

### Workers 变量说明

#### `LINE_CHANNEL_ID`

- 用途：对接 LINE 平台渠道配置
- 类型：普通配置

#### `LINE_CHANNEL_SECRET`

- 用途：服务端校验 LINE 平台相关请求
- 类型：敏感信息
- 规则：只能在 Workers 侧使用

#### `LINE_LOGIN_CHANNEL_ID`

- 用途：如果登录与消息能力使用不同 channel，可独立配置
- 类型：普通配置

#### `SUPABASE_URL`

- 用途：连接 Supabase 项目
- 类型：普通配置

#### `SUPABASE_ANON_KEY`

- 用途：低权限公开访问场景
- 规则：默认不建议直接在 Workers 业务核心流程里依赖它进行敏感写入

#### `SUPABASE_SERVICE_ROLE_KEY`

- 用途：Workers 侧高权限数据库访问
- 类型：敏感信息
- 规则：严禁泄露到前端

#### `APP_SESSION_SECRET`

- 用途：签发和校验本系统会话
- 类型：敏感信息

#### `JMA_BASE_URL`

- 用途：日本气象厅公开数据源地址
- 类型：普通配置
- 备注：当前阶段可预留，不必先实现生产流程

## 6.4 环境变量文件规范

建议：

```text
.env.example
.env.local
.env.staging
.env.production
```

规则：

- `.env.example` 只放变量名，不放真实密钥
- 真实密钥不得提交到仓库
- 新增变量时必须同步更新 `.env.example`
- 前后端环境变量变更时必须同步更新本文件

## 7. Next.js 开发规范

## 7.1 App Router 规范

- 使用 `App Router`
- 页面入口统一放在 `src/app`
- 页面级路由以 `page.tsx` 为准
- 全局布局统一在 `src/app/layout.tsx`
- 全局样式统一在 `src/app/globals.css`

## 7.2 Server / Client Component 规范

默认策略：

- 无需浏览器 API 时优先 `Server Component`
- 使用以下能力时必须改为 `Client Component`
  - `useState`
  - `useEffect`
  - `navigator`
  - `window`
  - `localStorage`
  - `LIFF SDK`
  - 点击事件与交互状态

禁止：

- 在 `Server Component` 中直接访问浏览器对象
- 为了省事把所有页面都改成 `use client`
- 在多个页面中重复实现相同的客户端副作用逻辑

## 7.3 样式规范

- 使用 `TailwindCSS`
- 页面风格遵循日本移动互联网产品审美
- 视觉上参考：
  - LINE
  - Yahoo!防災速報
  - PayPay
  - メルカリ
- 保持：
  - 大按钮
  - 少文字
  - 老年用户友好
  - 操作层级浅

## 7.4 组件规范

- 通用基础交互组件放 `src/components/ui`
- 页面布局组件放 `src/components/layout`
- 业务领域组件按模块拆分
- 不要过早抽象超大通用组件
- 组件 props 必须完整定义 TypeScript 类型

## 8. Cloudflare Workers + Supabase 接口边界

## 8.1 总体原则

- `Next.js` 负责 UI、LIFF 初始化、前端路由与基础交互
- `Cloudflare Workers` 负责鉴权、业务 API、调度入口、消息触发、对外系统集成
- `Supabase PostgreSQL` 负责结构化数据持久化
- 不允许前端绕过 Workers 直接对核心业务表进行写操作

## 8.2 职责划分

### Next.js 负责

- 页面渲染
- LIFF 登录流程
- 发起 API 请求
- 管理前端展示状态
- 演示态 mock 数据切换

### Workers 负责

- 会话鉴权
- API 路由
- 参数校验
- 权限控制
- 消息发送编排
- 定时任务入口
- 灾害数据拉取入口
- 与 Supabase 的服务端访问

### Supabase 负责

- 用户资料
- follow relationship
- 邀请记录
- 安否确认记录
- 提醒任务状态
- 审计必要字段

## 8.3 API 设计原则

- 采用 `RESTful`
- 明确状态码
- 统一错误结构
- 所有接口返回 JSON
- 时间字段统一使用 ISO 8601
- 所有写操作接口都要有权限校验

统一响应建议：

```json
{
  "success": true,
  "data": {},
  "error": null,
  "requestId": "req_xxx"
}
```

统一错误建议：

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication is required."
  },
  "requestId": "req_xxx"
}
```

## 8.4 推荐接口边界

### 鉴权接口

#### `POST /api/v1/auth/liff/login`

用途：

- 接收前端 LIFF 登录结果
- 校验并建立本系统会话

请求体建议：

```json
{
  "lineUserId": "Uxxxx",
  "displayName": "山田 太郎",
  "pictureUrl": "https://...",
  "liffContext": {
    "inClient": true
  }
}
```

返回：

- 当前系统 user
- session 信息

#### `POST /api/v1/auth/logout`

用途：

- 注销本系统会话

#### `GET /api/v1/auth/me`

用途：

- 获取当前登录用户

## 8.5 关注关系接口

#### `GET /api/v1/follows`

- 获取当前发起人关注的家人列表

#### `POST /api/v1/follows`

- 新增关注关系
- 首次添加家人时创建邀请流程

#### `GET /api/v1/follows/:followId`

- 获取单个见守对象详情

#### `PATCH /api/v1/follows/:followId`

- 修改见守设置
- 例如确认时刻、提醒时长、地区信息

#### `DELETE /api/v1/follows/:followId`

- 取消关注关系

## 8.6 邀请接口

#### `POST /api/v1/invitations`

- 创建邀请链接
- 记录邀请发起人、目标关系、状态

#### `POST /api/v1/invitations/:invitationId/resend`

- 重发邀请

#### `POST /api/v1/invitations/:token/accept`

- 被邀请人接受邀请

## 8.7 安否确认接口

#### `POST /api/v1/check-ins`

- 创建一次安否确认任务
- 来源可为定时发送、手动触发、灾害触发

#### `GET /api/v1/check-ins`

- 查询当前用户可见的安否确认记录

#### `GET /api/v1/check-ins/:checkInId`

- 查询单条安否确认记录详情

#### `POST /api/v1/check-ins/:checkInId/respond`

- 被关注人提交回复
- 状态仅允许：
  - `safe`
  - `help`

#### `POST /api/v1/check-ins/:checkInId/remind`

- 对未回复对象发送提醒

## 8.8 调度与系统接口

#### `POST /internal/jobs/check-ins/daily`

- 定时扫描需发送的安否确认任务

#### `POST /internal/jobs/check-ins/reminder`

- 扫描超时未回复记录并触发提醒

#### `POST /internal/jobs/disaster/sync`

- 拉取日本气象厅数据
- 当前阶段可保留为预留接口

规则：

- `internal` 路由必须使用内部鉴权
- 不允许暴露给普通前端直接调用

## 8.9 Supabase 数据边界建议

推荐核心表：

- `users`
- `follow_relationships`
- `invitations`
- `check_in_jobs`
- `check_in_responses`
- `message_deliveries`
- `audit_logs`

### `users`

保存：

- `id`
- `line_user_id`
- `display_name`
- `picture_url`
- `prefecture`
- `city`
- `created_at`
- `updated_at`

### `follow_relationships`

保存：

- `id`
- `follower_user_id`
- `target_user_id`
- `relationship_label`
- `daily_check_time`
- `reminder_delay_minutes`
- `status`

### `invitations`

保存：

- `id`
- `inviter_user_id`
- `invitee_line_user_id` 可为空
- `token`
- `status`
- `expires_at`
- `accepted_at`

### `check_in_jobs`

保存：

- `id`
- `follow_relationship_id`
- `source`
- `scheduled_at`
- `sent_at`
- `status`

### `check_in_responses`

保存：

- `id`
- `check_in_job_id`
- `response_status`
- `responded_at`
- `response_channel`

## 8.10 数据安全规则

允许持久化：

- `LINE User ID`
- `Display Name`
- `头像 URL`
- 都道府县
- 市区町村
- 必要的业务状态数据

禁止持久化：

- LINE 密码
- LINE 聊天记录全文
- Access Token
- 未经确认的 ID Token 原文
- 与当前 MVP 无关的过度个人数据

## 9. 日志与错误处理规范

## 9.1 日志原则

- 关键流程必须记录日志
- 日志必须可定位模块
- 日志不得包含敏感 token、secret、密码

日志前缀建议：

- `[LIFF]`
- `[Auth]`
- `[Follow]`
- `[Invitation]`
- `[CheckIn]`
- `[Reminder]`
- `[Disaster]`

## 9.2 错误处理原则

- 用户可见错误提示必须使用自然日语
- 控制台日志可使用英文或中文，但尽量清晰
- 后端错误码必须稳定、可枚举
- 不允许把底层异常原文直接暴露给用户

## 10. 开发流程规范

每次开发前：

1. 先确认任务是否在 MVP 范围内
2. 先确认是否与 LINE 官方规范冲突
3. 再确认是否需要新增环境变量、接口、数据表
4. 拿不准时先询问开发者

每次开发中：

1. 优先完成当前任务
2. 不主动重构全系统
3. 不主动扩大需求范围
4. 不主动引入复杂基础设施

每次开发后：

1. 同步更新必要文档
2. 检查前后端边界是否变化
3. 检查 `.env.example` 是否需要更新
4. 检查是否新增了需要开发者确认的官方规范差异

## 11. 本项目当前实现对照

当前已落地的前端基础：

- `Next.js App Router`
- `TailwindCSS`
- `LIFF SDK` 接入壳层
- 首页 / 添加家人 / 详情 / 记录 / 设置 页面
- mock 数据驱动 MVP 前端

当前尚未正式落地：

- Cloudflare Workers 正式业务实现
- Supabase 正式数据接入
- 正式登录会话闭环
- 定时发送任务
- 未回复提醒任务
- 灾害联动生产能力

当前已新增但仍处于骨架阶段：

- `workers/` 目录与基础 API 路由
- `workers/.dev.vars.example` 环境变量模板
- `supabase/migrations/20260610_init.sql` 初始表结构草案

## 12. 官方参考

- LINE MINI App overview:
  - https://developers.line.biz/en/docs/line-mini-app/develop/web-to-mini-app/
- LIFF developing guide:
  - https://developers.line.biz/en/docs/liff/developing-liff-apps/
- LIFF overview:
  - https://developers.line.biz/en/docs/liff/overview/
- LINE MINI App policy:
  - https://terms2.line.me/LINE_MINI_App?lang=en

以上链接仅作为开发参考入口。实际开发时，应始终以 LINE 官方当下最新页面内容为准。
