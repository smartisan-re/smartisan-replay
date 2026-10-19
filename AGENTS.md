# 项目开发规范

本文件适用于整个仓库。所有开发、资源整理和样式实现都必须遵守以下规则。

## 通用工作规则

### 不确定性处理（强制）

- 如果需求、资源来源、资源变体、文件命名、单位换算、交互行为或实现方式存在任何不确定之处，必须立即向用户报告具体的不确定点，并等待用户回复后才能继续。
- 不得在存在不确定性时自行猜测、补全、替代、覆盖文件或继续实施。
- 遇到未知的 Android qualifier、状态、资源格式、同名文件冲突或生成器不支持的输入时，同样必须停止并向用户报告，等待回复。

## 样式开发规范

本章节适用于素材整理、SCSS、布局尺寸以及 JavaScript 中与视觉尺寸有关的实现。

### CSS 样式偏好

#### 布局

- 优先使用自然文档流。默认的自上而下排列已满足需求时，不额外引入布局机制。
- 需要显式排列但没有内容伸缩需求时，优先使用 Grid；可通过 `grid-auto-flow`、`grid-auto-columns` 和 `grid-auto-rows` 按内容尺寸组织排列。
- Flex 应用于确实需要内容伸缩或弹性空间分配的场景，不作为横向排列、纵向排列或对齐的默认选择。

### Android 素材与 `@sos/utils-resource`

- Android 工程中的素材必须通过 `@sos/utils-resource` 提供的 Vite 插件转换为前端素材和 SCSS；不要绕过该流程自行改写生成结果。
- 每个素材目录都必须在 Vite 配置中通过 `androidResource(...)` 显式注册。目录名本身不会使监听自动生效。
- 常规素材放在应用或组件的 `resources` 目录。横屏专用素材仅在确有横屏变体时放在 `resources-land`，并将该目录作为独立监听目录注册。
- 插件只处理已声明目录第一层中符合命名规则的文件。放入素材前必须确认目标目录确实已被监听。
- 普通图片使用 `{resourceName}@{density}.png` 或 `{resourceName}@{density}.webp`；Nine-patch 使用 `{resourceName}@{density}.9.png`。密度限定符使用生成器支持的 `mdpi`、`hdpi`、`xhdpi`、`xxhdpi`、`xxxhdpi` 或数值 DPI（例如 `400dpi`、`560dpi`）。
- Nine-patch 如需修正解析行为，可使用同名的 `{resourceName}@{density}.config.ts`。
- 生成的 SCSS、Nine-patch 切片和聚合文件与源素材放在同一个 `resources` 或 `resources-land` 目录中。生成文件不得被当作手写源码随意修改。
- 使用生成资源时，通过 SCSS `@use` 引入，并根据生成文件实际暴露的 mixin 使用 `metaStyles`、`layoutStyles`、`paintingStyles` 或 `styles`。仓库中的旧式 `style`、JPG 等历史产物不作为新增代码的规范依据。
- 从 Android selector 整理状态资源时，只复制源工程中实际存在的状态和密度变体，不得伪造缺失变体。状态组合样式可以手写，但必须引用生成的单项资源 SCSS。

### 素材来源与目录

- App 包：`resources` 放自身 APK 素材，`resources-framework` 放 `framework-res.apk` 素材，`resources-os-framework` 放 `framework-smartisanos-res.apk` 素材。
- UI 包：`framework-res.apk` 是默认来源，放 `resources`；`framework-smartisanos-res.apk` 素材放 `resources-os-framework`。
- 保留来源记录；不同 APK 的同名素材不得直接合并或覆盖。

### 通用图标

- 系统通用操作图标放 `packages/ui/src/icons`，按来源选择上述素材目录；组件专用素材放对应组件目录，应用专用图标留在应用内。
- 沿用现有 SCSS mixin 接口，由 `icons/index.scss` 导出，调用方通过 `@sos/ui/icons` 使用。
- 记录源 APK、selector 和密度，只提供原版实际存在的状态。

### DP 单位与 JavaScript 尺寸换算

- Android UI 中以 dp 表达的尺寸，在 SCSS 中必须使用 `@sos/utils-resource/styles/utils.scss` 暴露的 `dp()` 函数，不得直接改写为固定 `px`。
- `dp()` 通过 CSS 变量 `--dp` 将设计 dp 转换为 CSS px。当前换算关系由设备 PPI 和 DPR 决定，不能假设 `1dp` 永远等于 `1px`，也不能在业务代码中写死固定换算比例。
- JavaScript、TypeScript、Canvas、SVG 或动画逻辑需要长度单位时，设计值应优先以 dp 保存；只在需要使用 DOM/CSS 像素的边界处转换为 px。
- JavaScript 中优先选择一个已知 dp 尺寸的实际元素作为参照，通过 `getBoundingClientRect()` 获取其 CSS px 尺寸，并用 `实测 px / 已知 dp` 得到当前 dp 比例。
- 如果没有合适的参照元素，应创建一个由 SCSS 设置为已知 `dp()` 尺寸的不可见探针元素，再测量它的实际尺寸。不要仅解析 `--dp` 的字符串，也不要复制一套独立的换算公式。
- 如果设备参数、容器缩放或响应式布局可能在运行期间变化，必须在相应变化后重新测量 dp 比例，不能永久缓存首次测量结果。

## 单个 App 开发规范

### 多页面 App 与路由组织

- 包含多个页面的 App 必须使用 `@sos/router` 提供的类型安全路由。路由的实际运行和注册仍由 Solid Router 负责，文件目录只采用 Next.js 风格的组织与命名约定。
- App 内的内存路由必须使用 `@sos/router` 导出的 `MemoryRouter`，不得直接使用 `@solidjs/router` 原始的 `MemoryRouter`。项目封装会强制启用 `explicitLinks`，以隔离桌面容器中并列或嵌套的多个路由实例。
- App 内用于路由导航的链接必须使用应用级 `router.api.ts` 导出的 `Link`，不得直接使用 `@solidjs/router` 的 `A` 代替。项目的 `Link` 会序列化结构化 route target，在当前路由上下文中完成站内导航并阻止事件传播，同时保留组合键、外部链接、`target`、`download` 和 `rel="external"` 等原生链接行为。
- 每个页面或布局在对应文件中通过 `defineRoute` 声明 route contract，并扩充应用的 route registry。`Route` 和 `MemoryRouter` 从 `@sos/router` 导入；`Navigate`、导航 hooks 和 `Link` 从应用级 `router.api.ts` 导入。不要自行拼接内部 URL，也不要绕过这些包装使用原始 Solid Router API。
- 路由代码统一放在 `src/routes` 目录中。目录名必须使用复数 `routes`，不得使用 `src/route`。
- 每个可访问页面使用对应路由段目录中的 `page.tsx` 作为页面入口；页面样式与页面文件放在同一路由目录中。
- 共享布局使用 `layout.tsx`，并按照其所在目录作用于对应的路由层级。
- 动态路由段参考 Next.js 命名为 `[param]`；不得使用 TanStack Router 风格的 `$param` 文件名。
- 只被某个路由或布局使用的组件、工具、Hook、类型等代码必须就近存放在相应路由目录的私有子目录中，例如 `_components`、`_utils`、`_hooks` 或 `_types`。
- 私有目录使用下划线前缀，表示其内容不构成路由段。不得使用 TanStack Router 风格的 `-components` 等负号前缀目录。
- 只有确实被多个不同路由层级共同使用的代码，才能提升到 `src` 下的应用级共享目录。不要为了可能出现的复用提前把路由私有代码抽到全局目录。
- 仓库中已有的 `__root.tsx`、`route.tsx`、路由页面 `index.tsx`、`$param.tsx`、`-components` 等参考 TanStack Router 文件路由的历史结构，不作为新增或重构代码的参考。
