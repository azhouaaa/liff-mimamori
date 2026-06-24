# Mimamori Workers

该目录用于承载 `安心守り` 的正式后端 API 骨架。

当前状态：

- 已建立 `Cloudflare Workers` 工程目录
- 已建立基础 API 路由
- 已建立内部任务入口
- 已建立环境变量模板
- 已建立 Supabase 初始表结构
- 业务逻辑尚未完全迁移完成

## 目录说明

```text
workers/
├── src/
│   ├── clients/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── types/
│   └── utils/
├── .dev.vars.example
├── package.json
├── tsconfig.json
└── wrangler.toml
```

## 当前可用路由

- `GET /health`
- `POST /api/v1/auth/liff/login`
- `GET /api/v1/auth/me`
- `POST /api/v1/auth/logout`
- `GET /api/v1/follows`
- `GET /api/v1/check-ins`
- `POST /internal/jobs/check-ins/daily`
- `POST /internal/jobs/check-ins/reminder`

说明：

- 这些路由当前主要用于搭骨架和联调
- 登录、会话、Supabase 读写的正式实现仍需继续补完

## 本地开发

1. 安装依赖

```bash
cd workers
npm install
```

2. 复制环境变量模板

```bash
copy .dev.vars.example .dev.vars
```

3. 启动本地 Workers

```bash
npm run dev
```

## 后续迁移顺序

建议按以下顺序继续推进：

1. 先实现 `Workers /auth` 正式登录与会话
2. 再让前端通过 `NEXT_PUBLIC_API_BASE_URL` 调用 Workers
3. 再接入 `Supabase` 用户与 follow relationship
4. 最后接入邀请、记录、消息发送与定时任务
