# xiaozheng

一个移动端优先、暗夜流光美学的炫酷动效图片展示画廊，基于 Vue 3 + Vite + TypeScript 构建，并沿用 `person-low-code` 的 Docker + Nginx + GitHub Actions 部署流水线体系。

## 页面亮点

- **3D 视差卡片流（3D Coverflow）**：针对移动端单手触摸优化，支持跟手左右滑动、3D 透视景深旋转、全息流光扫光、桌面端指针倾斜高光与自动放映进度条。
- **动态极光氛围背景**：背景双极光光球随当前选中作品的主题配色实时平滑变色。
- **流光错落画廊**：移动端双列错落网格 + 分类胶囊筛选 + 交错入场动画。
- **全屏电影感灯箱**：支持左右滑切图、下滑退出、Ken Burns 缓动推拉自动放映、1.4x 细节缩放与一键隐藏 HUD。
- **本地相册即时导入**：点击右上角「导入」即可选择手机/电脑本地图片，即刻加入 3D 动效画廊。

## 快速开始

```sh
pnpm install
pnpm dev
```

常用命令：

```sh
pnpm dev        # 启动本地开发服务（已开启 host: true，手机同局域网可直接访问）
pnpm build      # TypeScript 类型检查 + 生产构建
pnpm preview    # 预览生产构建产物
pnpm lint       # ESLint 自动修复
pnpm format     # Prettier 格式化 src/
```

## CI/CD 流水线与部署

部署配置参考 `person-low-code`，包含：

- [Dockerfile](./Dockerfile)：`node:20-alpine` + `pnpm@9.15.9` 多阶段构建，`nginx:1.27-alpine` 运行静态站点。
- [nginx.conf](./nginx.conf)：SPA 路由回退与静态资源强缓存。
- [deploy/docker-compose.prod.yml](./deploy/docker-compose.prod.yml)：默认映射 `8081:80`（可通过 `APP_PORT` 覆盖，避免与 `8080` 端口冲突）。
- [deploy/deploy.sh](./deploy/deploy.sh)：服务器拉取最新镜像并重启容器。
- [.github/workflows/deploy.yml](./.github/workflows/deploy.yml)：GitHub Actions 镜像构建推送至腾讯云 CCR 并 SSH 触发远端部署。

### 启用流水线步骤

当前 `.github/workflows/deploy.yml` **仅开启了 `workflow_dispatch` 手动触发**（`push` 触发已注释），因此在首次推送代码时不会自动运行。

准备好启用部署时：

1. 在 GitHub 仓库 `Settings -> Secrets and variables -> Actions` 配置 Secrets：
   - `TENCENT_CCR_NAMESPACE`
   - `TENCENT_CCR_USERNAME`
   - `TENCENT_CCR_PASSWORD`
   - `SERVER_HOST`
   - `SERVER_USERNAME`
   - `SERVER_SSH_KEY`
   - `SERVER_PORT`
2. 在服务器 `/opt/xiaozheng` 放置 `deploy/docker-compose.prod.yml` 与 `deploy/deploy.sh`。
3. 先在 GitHub Actions 页面点击 **Run workflow** 手动验证；验证通过后，取消 `.github/workflows/deploy.yml` 中 `push` 段落的注释即可实现推送 `main` 分支自动部署。
