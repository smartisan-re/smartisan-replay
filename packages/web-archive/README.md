# @sos/web-archive

管理浏览器应用的网页归档清单、回放补丁和 ReplayWeb.page 静态资源。浏览器首页和承载回放的 [ReplayWebPage 组件](../../apps/browser/src/components/ArchiveWebPage/ReplayWebPage.tsx) 由 `@sos/app-browser` 维护。

## 本地回放

将 WACZ 文件放到本包的 [web-archives/](web-archives/) 目录。文件不随 Git 分发，文件名须与 [src/manifest.ts](src/manifest.ts) 一致。

| 文件                              | 内容                                                               |
| --------------------------------- | ------------------------------------------------------------------ |
| `20190115.t.tt.wacz`              | 多闪、马桶 MT、聊天宝集合下载页                                    |
| `smartisan-campaigns.wacz`        | 主站活动、专题及众测招募，含「科技爱你的方式」和「坚果心情博物馆」 |
| `smartisan_com.wacz`              | 锤子科技主站，包含手机、TNT、Smartisan OS、旅行箱及其他页面        |
| `smartisan-piaoliang.wacz`        | 「漂亮得不像实力派」桌面版、手机版海报制作页和微信说明页           |
| `changhuxi_com.wacz`              | 畅呼吸，两款空气净化器和智能落地式加湿器共用一个首页入口           |
| `smartisan-os-1x-standalone.wacz` | Smartisan OS 1.x 历史页面，部分恢复                                |
| `smartisan-os-4x-standalone.wacz` | Smartisan OS 4.x 历史页面，部分恢复                                |

在仓库根目录的 `.env.development.local` 中设置：

```dotenv
VITE_APP_BROWSER_ARCHIVE_SOURCE=local
```

在仓库根目录运行 `pnpm dev`，从 `/browser/` 的新标签页打开归档。开发服务器从 `/replay/web-archives/` 按需读取文件。只检查一个站点时可以只放对应文件；本地模式下构建会读取清单中的全部文件并输出到 `dist/replay/web-archives/`。

## 归档制作

以下是现有归档的处理记录。各站点使用的一次性脚本不随包分发，也不在 Vite 构建时执行。

### 20190115.t.tt

从 Wayback Machine 恢复 2019 年 1 月的[跳转入口](https://web.archive.org/web/20190118104337id_/http://20190115.t.tt/)和 2020 年 9 月的[集合下载页](https://web.archive.org/web/20200923032737id_/https://www.zidanduanxin.net/download/?utm_source=20190115ttt&utm_medium=lianjie&utm_content=ttt&utm_campaign=2019fabuhui)。按下载页引用的原始 URL 补齐脚本、样式和桌面、手机两张背景图，用 Python 打包为独立 WACZ。未收录安装包和统计请求。

入口脚本指向 `/download`，而现存快照位于 `/download/`。[回放补丁](archive-patches/20190115.js) 在跳转时补上末尾斜杠，保留原查询参数。页面按回放窗口宽度切换布局，不超过 750px 使用手机版。保留菜单开合，禁用下载和其他页面跳转。

### 主站活动与专题

按原始 URL 收录 `/events/` 下的 7 个活动和 `/special/` 下的 10 个专题。浏览器首页只列出「锤友线下聚会地图」「科技爱你的方式」和「坚果心情博物馆」。活动包与主站包独立回放，公共资源各自收录。

用 Playwright 和 Chromium 录制桌面版、手机版，按原站脚本和样式补录资源。将原主站归档中的「坚果 Pro 2 纯白色限量版」及其补录资源迁入活动包。拆分时按照 WARC 引用的 URL、时间和正文摘要取回跨包 `revisit` 的正文，保留原请求地址，分别重建索引。锤友聚会地图只保留活动展示信息，移除个人联系方式和二维码。

[活动补丁](archive-patches/smartisan/campaigns.js) 按路径加载对应逻辑。专题页恢复原站已撤下的众测招募和心情博物馆路由，不提交招募表单。心情博物馆使用归档里的背壳、标志和项目字体在本地生成海报，不连接旧图库、分享或下单服务。

#### 科技爱你的方式

用 Playwright 驱动移动端模拟环境下的 Chromium，从 `/special/may.html` 翻页并提交测评，录制原站页面、脚本和无参数的 `may-share.html`。按样式表补录各结果的图片，并单独获取完整背景音乐。最初用 Python 打包为 `smartisan-may.wacz`，现已合并至 `smartisan-campaigns.wacz`，不包含浏览器本地 Override、Cookie 或统计请求。

[回放补丁](archive-patches/smartisan/may.js) 跳过桌面端引导页，将滚轮和键盘操作转成原站的滑动事件。回放库会在导航时重建虚拟 `sessionStorage`，因此补丁用 `#type=8` 这样的片段传递原站计算的结果编号，在结果页脚本运行前写回 `evaluate_type`。8 种结果共用同一份 HTML。

### 主站与畅呼吸

1. **录制。** 用 ArchiveWeb.page 浏览器扩展录制并导出 WACZ，保留原始导出文件。当前两份归档的原件由 ArchiveWeb.page 0.17.3（warcio.js 2.4.12）生成。
2. **盘点。** 用 Python 和 Node.js 从 HTML、CSS、JS 及 JSON 中提取资源地址，与 WACZ 的 CDX 索引比对。保留区分资源变体的查询参数，去掉不随请求发送的 URL 片段。静态引用只作为候选，结合实际回放请求确认哪些资源需要补录。
3. **补录。** 用 Playwright 驱动 Chromium，分别以桌面和移动视口进入页面，改变宽度和像素密度，滚动到底，切换子页面和产品型号。部分原站只在首次加载时选择布局，仅缩放已打开的窗口会漏录。用 curl 和 Python 的 `http.client` 请求缺失的原始地址，核对状态码、内容类型、文件内容及可用的摘要。主站还补录了 `/r1` 等短地址的重定向和落地页，让回放从原始入口开始。
4. **打包与去重。** 用 Python 的 `zipfile` 和 `gzip` 处理 `archive/data.warc.gz`，把补录的请求与响应写入独立的 `*-supplement.warc.gz`。对确认内容相同的重复响应使用 WARC `revisit` 记录，保留各自的 URL、时间和响应头，正文引用同一归档内的原始响应。不以文件名相似为由替换资源。
5. **清理录制数据。** 从 WARC 和 CDX 中移除统计上报请求及对应的响应或 `revisit` 记录，保留原站引用的脚本。删除录制的 `Cookie`、`Set-Cookie` 和 `X-Wabac-Preset-Cookie` 头，重新计算受影响记录的长度与摘要。原始导出文件仅作私有备份，不用于发布。
6. **重建索引。** 按写入后的 WARC 记录偏移和长度重建 CDX。主站使用分块压缩的 `indexes/index.cdx.gz` 和 `indexes/index.idx`，畅呼吸使用 `indexes/index.cdx`。更新 `datapackage.json` 中的大小、摘要和 `modified`，重新生成 `datapackage-digest.json`。
7. **验证后替换。** 先输出新文件，校验包内资源摘要及索引指向的记录，再用项目的 ReplayWeb.page 对照新旧文件。检查正文、图片、视频分段请求、子页面导航和窗口缩放。主站去重时还逐项比较了 1,953 个资源的回放正文摘要，其中 119 个视频另行比较了 Range 响应。

### 历史 OS 页面

OS 1.x 和 4.x 是从 Internet Archive 的 Wayback Machine 等来源恢复的独立归档，不合入主站。它们组合了不同时期的原始资源，重建了 HTTP 响应头，资源来源记录在 `WARC-Source-URI` 中。两份文件均使用 `indexes/index.cdx`，都不是完整的单次快照。

- **OS 1.x**：首页入口 `http://www.smartisan.com/#/os` 使用 2014 年 10 月的站点框架和 2015 年 1 月的正文模板。另有一份 2015 年 7 月的页面，不单列入口。首屏背景、标题和介绍图缺失，原站又将文字移出屏幕，因此首屏留白。正文找回了 15 张配图中的 14 张，缺少便签；回放补丁让高清屏也使用现存的 1x 图。
- **OS 4.x**：除历史页面和资源外，还从主站归档的坚果 Pro 2 目录复制了 46 个文件名和内容摘要均匹配的图片、视频，按 OS 页面的原始 URL 收录。回放不依赖主站归档。

### 漂亮得不像实力派

从 Wayback Machine 恢复 2015 年 8 月 28 日的[手机版制作页](https://web.archive.org/web/20150828224702id_/http://piaoliang.smartisan.com:80/proudm/)和[微信 SDK](https://web.archive.org/web/20150828094016id_/http://res.wx.qq.com/open/js/jweixin-1.0.0.js)，以及 8 月 29 日的[微信说明页](https://web.archive.org/web/20150829194254id_/http://piaoliang.smartisan.com/proudm/static/weixin.html)。手机版其余脚本、样式和图片来自原站 CDN 的 `proudm/asset1440644876678/` 目录。

桌面版 `/proud/` 的原始 HTML 未能找回。[页面结构](reconstructions/piaoliang/proud/index.html) 依据原站脚本、样式和[当年的图文教程](https://jingyan.baidu.com/article/49ad8bce4898575834d8faad.html) 重建。脚本、样式和 25 张图片原样取自 `proud/asset1440599057840/`。用 Python 重建 HTTP 响应和 WACZ 索引，来源记录在 `WARC-Source-URI` 中，只有桌面版 HTML 标为 `urn:smartisan-replay:reconstruction:piaoliang:proud`。

首页只列一个入口。[回放补丁](archive-patches/smartisan/piaoliang.js) 按回放视口宽度选择制作页：不超过 736px 使用手机版，超过则使用桌面版。跨过断点时，通过当前回放实例临时传递两套文案、称谓、颜色、原图、裁剪状态和正在展示的成品，不持久化草稿。裁剪区域按原图像素记录，手机版在窗口尺寸变化时重新布局。补丁依赖上述两个版本的 `main.js` 闭包变量，更换归档脚本后需重新核对。

[手机版](archive-patches/smartisan/piaoliang-mobile.js) 跳过设备跳转和微信 SDK 初始化，用本地文件选择器和本地响应替代微信选图、上传及签名接口。[桌面版](archive-patches/smartisan/piaoliang-desktop.js) 跳过微博登录，保留原版选图、裁剪和更新图片流程，支持下载 PNG，不提供微博和微信分享。

原站的 `getMask.php` 未归档。[本地预览图层](archive-patches/smartisan/piaoliang-mask.js) 参考[当年的桌面版裁剪截图](https://exp-picture.cdn.bcebos.com/fb738d9c2cf7dfb25456359fd01b1edef5dc13e7.jpg) 还原，[标题](archive-patches/smartisan/piaoliang-title.svg) 由造字工房朗宋体常规体转为路径。裁剪和缩略图始终显示六条占位线，与成品共用配色。

海报配色为取样近似值。红、橙、绿分别参考[陈道明](https://exp-picture.cdn.bcebos.com/acfda02f477046187c951f88b08602214e5776e7.jpg)、[梁欢](https://weibo.com/1788441355/CBTOotq0T)、[李宗盛](https://n.sinaimg.cn/transform/20150901/3KhT-fxhkpcu4927282.jpg)海报。蓝、紫取自[同一条微博中的两张海报](https://weibo.com/3718339540/DsIoVFHxD)，分别用[锤子科技发布会海报](https://weibo.com/2968634427/CxuOc7YOW)和[另一位用户的海报](https://weibo.com/2879028740/CxWRDf6a2)核对。黄、青沿用表单色块。

原版脚本校验通过后，补丁读取发往 `getInfo.php` 的表单参数，在[本地合成海报](archive-patches/smartisan/piaoliang-poster.js)，照片和表单均不上传。原版服务端和手机版结果页未能恢复。成品文字位置按教程相框内的画面校准，姓名留空时省略整行是本地约定。

根据[微博分享原图](https://weibo.com/2879028740/CxWRDf6a2)测量，990 × 1620 的成品四边各占 29px，从外到内为 2px 浅灰线、25px 米白边、2px 深灰线，内部画面为 932 × 1562。[桌面版原始样式](https://static.smartisanos.cn/marketing/piaoliang/proud/asset1440599057840/css/style.css) 通过负偏移裁掉图片自带的边框，另用网页相框展示。[手机版结果页](archive-patches/smartisan/piaoliang-result.css) 沿用原脚本的 `#no_bottom_btn` 片段，直接展示带边框的成品。阴影不写入图片。

## 更新与发布

在 [src/manifest.ts](src/manifest.ts) 中按归档文件维护入口。新增文件时同步更新 [web-archives/.gitignore](web-archives/.gitignore)。`pages` 是浏览器要展示的入口，不是归档内所有页面的列表。

- `version` 使用最终 WACZ 文件的完整 MD5（32 位小写十六进制）。每次打包完成后计算一次并写入清单，构建时不再计算。在 macOS 上可从仓库根目录运行 `md5 -q packages/web-archive/web-archives/smartisan_com.wacz`。
- `url` 是实际打开的原始地址，保留站内路由需要的片段；`ts` 是入口的回放时间戳（UTC）。补录其他资源不改变原入口的捕获时间。

### 上传到 R2

安装 `rclone`，在仓库根目录的 `.env` 或当前终端环境中配置：

```dotenv
CLOUDFLARE_ACCOUNT_ID=your-account-id
CLOUDFLARE_R2_ACCESS_KEY_ID=your-access-key-id
CLOUDFLARE_R2_SECRET_ACCESS_KEY=your-secret-access-key

PACKAGES_WEB_ARCHIVE_R2_BUCKET=your-bucket-name
PACKAGES_WEB_ARCHIVE_R2_REMOTE=r2
PACKAGES_WEB_ARCHIVE_R2_PREFIX=web-archives
```

前三项与图标上传脚本共用。`PACKAGES_WEB_ARCHIVE_R2_BUCKET` 只填写桶名。`PACKAGES_WEB_ARCHIVE_R2_REMOTE` 是临时 remote 名称，默认值为 `r2`，无需运行 `rclone config`。

`PACKAGES_WEB_ARCHIVE_R2_PREFIX` 指定桶内的上传目录，默认为 `web-archives`。支持多级路径，首尾不加 `/`。此配置不影响本地目录。

在仓库根目录运行：

```sh
pnpm --filter @sos/web-archive upload
```

[上传脚本](scripts/upload.ts) 按清单将本地 `web-archives/` 中的 WACZ 逐个复制到指定的上传目录。同名文件有变化时会更新，不删除其他对象。应用构建不会触发上传。

### 远端回放

默认使用 R2。在仓库根目录的环境配置或部署环境中设置：

```dotenv
VITE_APP_BROWSER_ARCHIVE_SOURCE=r2
VITE_APP_BROWSER_ARCHIVE_R2_BASE_URL=https://static.example.com/web-archives
```

将示例地址换成归档目录的公开地址，路径须包含 `PACKAGES_WEB_ARCHIVE_R2_PREFIX` 指定的前缀。R2 模式只打包回放程序和补丁。跨域访问时，确认站点能读取归档的 HEAD 和 GET 响应，以及 Range 请求返回的 `206 Partial Content` 和 `Content-Range`。

[createArchivePages](src/archive.ts) 在归档地址后加上 `?v=<version>`。ReplayWeb.page 根据完整地址区分 IndexedDB 中的索引。替换文件时同步更新版本号，否则访问过的用户可能用旧偏移读取新文件。查询参数不保留旧文件，发布时应避免在用户读取过程中覆盖同名对象。

## 回放补丁

- [archive-patches/](archive-patches/) 修改回放时的页面行为，不改写 WACZ。公共脚本静音归档页面的控制台输出，并限制跨站导航。站点脚本通过 [vite/replay-page-patches.ts](vite/replay-page-patches.ts) 注册，再将对应的 `/replay/patches/…` 路径加入归档的 `injectScripts`。
- [patches/](patches/) 存放 ReplayWeb.page 本身的 pnpm 补丁，由 [pnpm-workspace.yaml](../../pnpm-workspace.yaml) 注册。升级依赖时检查重试按钮、回放 iframe 布局和 WebKit 脚本重写兼容性。还要在桌面触发 `window.load` 后首次打开浏览器，确认按需加载的 ReplayWeb.page 能注册 Service Worker 并正常回放，不会一直等待已触发的 `load` 事件。

部分响应式补丁依赖录制时的 Webpack 模块编号。更换原站脚本后，检查相应模块和页面行为，尤其是窗口宽度跨过 736px 时的布局切换。调试原站日志时，可临时打开 [console.js](archive-patches/console.js) 中的 `enableConsole`。

回放库会保存首次加载时的注入脚本列表。增删脚本后，旧环境可能仍使用旧列表；可在独立浏览器配置中对照首次加载。若手动删除 IndexedDB 后出现 `The database connection is closing`，在开发者工具中停止 `/replay/` 下的 Service Worker，再刷新整个页面。
