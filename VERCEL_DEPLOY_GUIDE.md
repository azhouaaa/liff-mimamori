# Vercel 部署与 LIFF 联调指南

本文件用于把当前 `Mimamori` 项目部署到 `Vercel`，并将 LINE Developers 中的 `Endpoint URL` 改为真实 HTTPS 地址，以便启用真实 `LIFF` 登录测试。

## 1. 当前已准备好的配置

本地已写入：

```env
NEXT_PUBLIC_LIFF_ID=2010362710-ol2SLmos
LINE_LOGIN_CHANNEL_ID=2010362710
APP_SESSION_SECRET=<local-generated-secret>
```

说明：

- `NEXT_PUBLIC_LIFF_ID` 用于前端 `LIFF` 初始化
- `LINE_LOGIN_CHANNEL_ID` 用于后端验证 `ID Token`
- `APP_SESSION_SECRET` 用于签发本系统会话 Cookie

## 2. 本地启动前检查

在项目根目录执行：

```bash
npm install
npm run dev
```

确认首页可正常打开后，再开始部署。

## 3. 注册 Vercel 账号

1. 打开 [Vercel](https://vercel.com/)
2. 点击 `Sign Up`
3. 推荐使用 `GitHub` 注册
4. 完成邮箱或 GitHub 授权

推荐原因：

- 后续 `Import Project` 最方便
- 未来每次代码更新都可自动重新部署

## 4. 推荐部署方式

当前推荐使用：

- `GitHub -> Vercel Import Project`

不优先推荐：

- 本地 `Vercel CLI` 直接部署

原因：

- GitHub 导入方式更稳定
- 环境变量、域名、后续更新都更好维护
- 适合继续开发和多次迭代

## 5. 将项目推送到 GitHub

如果仓库还没初始化，可按以下顺序处理：

```bash
git init
git add .
git commit -m "Prepare LIFF + Vercel deployment"
```

然后：

1. 在 GitHub 新建一个空仓库
2. 复制仓库地址
3. 执行：

```bash
git remote add origin <your-github-repo-url>
git branch -M main
git push -u origin main
```

注意：

- `.env.local` 已经在 `.gitignore` 中，不会被提交
- 真实敏感配置必须在 `Vercel Dashboard` 中单独配置

## 6. 在 Vercel 中导入项目

1. 登录 `Vercel`
2. 点击 `Add New...`
3. 选择 `Project`
4. 选择你刚刚推送的 GitHub 仓库
5. 点击 `Import`

当前项目为 `Next.js`，通常会被自动识别。

构建配置建议：

- Framework Preset: `Next.js`
- Root Directory: 项目根目录
- Build Command: 保持默认
- Output Directory: 保持默认

## 7. 在 Vercel 中配置环境变量

在首次部署前或部署后，进入项目设置：

`Project -> Settings -> Environment Variables`

添加以下变量：

```env
NEXT_PUBLIC_LIFF_ID=2010362710-ol2SLmos
LINE_LOGIN_CHANNEL_ID=2010362710
APP_SESSION_SECRET=<generate-a-new-random-secret>
```

### 推荐说明

- `NEXT_PUBLIC_LIFF_ID`
  - 作用：前端初始化 LIFF
  - 必填

- `LINE_LOGIN_CHANNEL_ID`
  - 作用：服务端验证 LINE `ID Token`
  - 必填

- `APP_SESSION_SECRET`
  - 作用：服务端签发登录会话
  - 必填
  - 推荐重新生成一个新的随机值，不直接复用本地值

## 8. 获取真实部署地址

部署成功后，`Vercel` 会给你一个 HTTPS 地址，例如：

```text
https://mimamori-line-mini-app.vercel.app
```

这个地址就是下一步要填回 LINE Developers 的真实 `Endpoint URL`。

## 9. 回填 LINE Developers 的 LIFF Endpoint URL

在 LINE Developers Console 中：

1. 打开当前的 `LINE Login channel`
2. 切到 `LIFF` 标签页
3. 打开你创建的 LIFF App
4. 将原来的：

```text
https://example.com
```

改成：

```text
https://your-vercel-domain.vercel.app
```

保存后，LIFF 才会真正打开你的项目页面。

## 10. LIFF 设置建议

创建或编辑 LIFF App 时，建议确认：

- Size: `Full`
- Scopes:
  - `profile`
  - `openid`
- Add friend option: `Off`

当前阶段不要求：

- `chat_message.write`
- `Scan QR`
- `Module mode`

## 11. 真实登录测试流程

当 `Endpoint URL` 改成真实 Vercel 地址后：

1. 用 LINE 内打开 LIFF URL
2. 项目执行 `liff.init()`
3. 获取 `getProfile()` 与 `getIDToken()`
4. 前端请求 `/api/v1/auth/liff/login`
5. 服务端使用 `LINE_LOGIN_CHANNEL_ID` 校验 `ID Token`
6. 服务端签发本系统 Session Cookie
7. 页面进入登录态

## 12. 当前已实现的接口

当前仓库里已有最小登录闭环：

- `POST /api/v1/auth/liff/login`
- `GET /api/v1/auth/me`
- `POST /api/v1/auth/logout`

以及临时 mock 业务接口：

- `GET /api/v1/follows`
- `GET /api/v1/check-ins`

这些接口目前运行在 `Next.js Route Handlers` 中，后续再迁移到 `Cloudflare Workers`。

## 13. 当前已知限制

- 现在还没有 `Cloudflare Workers`
- 现在还没有 `Supabase`
- 当前业务数据仍然是 mock
- 当前重点是先跑通真实 `LIFF` 登录

## 14. 下一步计划

部署成功并完成 LIFF 测试后，下一阶段建议：

1. 抽离 `auth` 接口到 `Cloudflare Workers`
2. 建立 `Supabase` 数据表
3. 实现真实用户资料落库
4. 实现邀请、家人列表、记录接口
5. 接入消息发送与定时任务
