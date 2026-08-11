# @sos/router

这个目录提供基于 `@solidjs/router` 的类型安全包装，统一处理路由声明、导航和 URL 序列化。

路由通过 `defineRoute` 手动声明。path params 从完整路由 pattern 自动推导，search params、hash 和 navigation state 可以通过 `withTypes` 补充类型。调用方使用结构化 target 传递 `to`、`params`、`search` 和 `hash`，不需要自行拼接 URL。

## 主要组件

- `MemoryRouter`：启用 `explicitLinks` 的 Solid MemoryRouter 包装。
- `Route`：接收 route contract，并为 params、location、preload data 和页面组件提供类型。
- `Link`：类型安全的链接组件，同时处理 MemoryRouter 场景下的点击隔离。
- `Navigate`：使用结构化 target 的声明式导航组件。
- `redirect`：使用结构化 target 的重定向函数。
- `hooks/`：类型化的 Router hooks，包括导航、匹配、参数、location 和当前 matches 等能力。

`registry.ts` 根据应用声明的 RouteRegistry 生成应用级 `RouterApi` 类型，使调用方无需导入具体 route object，也能根据 `to` pattern 获得对应的 params、search、hash 和 state 类型。

`utils/` 中的 URL 构造和 hash 解析仅供 Router 内部使用，不属于公共 API。

运行时测试和类型契约测试位于 `src/test/`。
