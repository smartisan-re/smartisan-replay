# Smartisan Icons

`icons/` 保存图标源文件和清单，是所有图标构建的数据源。

## 构建

```sh
pnpm --filter @sos/packages-icons build
```

Vite 会对图标进行哈希和去重，并将结果写入 `dist`。该命令只生成本地产物，不会连接或修改远程存储。

## 上传

安装 `rclone` 1.59 或更高版本，然后在仓库根目录的 `.env` 中设置：

```dotenv
CLOUDFLARE_ACCOUNT_ID=your-account-id
CLOUDFLARE_R2_ACCESS_KEY_ID=your-access-key-id
CLOUDFLARE_R2_SECRET_ACCESS_KEY=your-secret-access-key

PACKAGES_ICONS_R2_BUCKET=your-bucket-name
PACKAGES_ICONS_R2_REMOTE=r2
PACKAGES_ICONS_R2_PREFIX=icons
```

前三项可以从 Cloudflare Dashboard 的 R2 API Token 页面获得。`PACKAGES_ICONS_R2_REMOTE` 和 `PACKAGES_ICONS_R2_PREFIX` 可以省略，默认值分别为 `r2` 和 `icons`。脚本会通过环境变量为 rclone 创建临时 remote，不需要运行 `rclone config`，也不会写入 rclone 配置文件。

运行：

```sh
pnpm --filter @sos/packages-icons upload
```

上传脚本会先调用 Vite 重新构建，将 `dist/objects` 复制到 R2 的 `<prefix>/objects/` 路径，最后将 `manifest.json` 发布到 `<prefix>/manifest.json`。例如，默认配置会上传到 `icons/objects/` 和 `icons/manifest.json`。

- 使用 `copy`，不会删除远端已有对象。
- 已存在的哈希对象不会重复上传。
- manifest 最后上传，避免发布引用尚未上传对象的新清单。
- manifest 使用 `Cache-Control: no-store`，避免编译阶段读取旧清单。
- `_build/` 只服务于图标构建，不会上传。

## 配置

```dotenv
VITE_PACKAGES_ICONS_SOURCE=r2
VITE_PACKAGES_ICONS_R2_BASE_URL=https://static.example.com/icons
```

`VITE_PACKAGES_ICONS_R2_BASE_URL` 必须包含与 `PACKAGES_ICONS_R2_PREFIX` 相同的路径前缀。R2 模式会在 Vite 编译阶段从该地址读取 `manifest.json` 并嵌入图标映射，运行时不会请求 manifest，也不依赖本地 `packages/icons/dist`。Launcher 和应用入口使用的核心图标仍保留在本地产物中。

## 图标阴影生成

图标的阴影最早通过 `drop-shadow()` 实现，但在大列表的场景下，滤镜拖慢了整个 WebKit，故选择预生成阴影。

```sh
pnpm --filter @sos/packages-icons generate:shadows
```

更新图标源文件后，单独运行此命令并一同提交 `generated/shadows/`。阴影雪碧图由应用打包，不上传到 R2。
