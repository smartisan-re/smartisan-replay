# @sos/router

这个目录提供基于 `@solidjs/router` 的类型安全包装，统一处理路由声明、导航和 URL 序列化。

路由通过 `defineRoute` 手动声明。path params 从完整路由 pattern 自动推导，search params、hash 和 navigation state 可以通过 `withTypes` 补充类型。调用方使用结构化 target 传递 `to`、`params`、`search` 和 `hash`，不需要自行拼接 URL。

## 主要组件

- `MemoryRouter`：启用 `explicitLinks` 的 Solid MemoryRouter 包装。独立使用时保留 Solid 原生或调用方传入的 history；位于 `RouterHost.Scope` 内时使用 Scope 唯一管理的 history。
- `RouterHost.Root`：协调宿主环境与各个 Router Scope，只把当前活动窗口的路由历史投影到浏览器地址栏。
- `RouterHost.Scope`：为一个路由作用域保存独立的内存历史；`scopeId` 标识具体实例，`scopeKey` 标识可从外部地址定位的一类作用域。
- `Route`：接收 route contract，并为 params、location、preload data 和页面组件提供类型。
- `Link`：类型安全的链接组件，同时处理 MemoryRouter 场景下的点击隔离。
- `Navigate`：使用结构化 target 的声明式导航组件。
- `redirect`：使用结构化 target 的重定向函数。
- `hooks/`：类型化的 Router hooks，包括导航、匹配、参数、location 和当前 matches 等能力。

`registry.ts` 根据应用声明的 RouteRegistry 生成应用级 `RouterApi` 类型，使调用方无需导入具体 route object，也能根据 `to` pattern 获得对应的 params、search、hash 和 state 类型。

`utils/` 中的 URL 构造和 hash 解析仅供 Router 内部使用，不属于公共 API。

## 多窗口浏览器历史

每个独立路由实例仍使用 `MemoryRouter`，并在实例边界外增加 `RouterHost.Scope`。Scope 必须位于 `RouterHost.Root` 内，所有作用域共享同一个 Root：

```tsx
<RouterHost.Root activeScopeId={activeWindowId()} onInitialScope={handleInitialScope}>
	<RouterHost.Scope scopeId={windowId} scopeKey={app.metadata.appKey}>
		<NoteApp />
	</RouterHost.Scope>
</RouterHost.Root>
```

工作区通过 pnpm 补丁移除了 `@solidjs/router` 导航时的 `resetErrorBoundaries()` 调用，避免一个窗口的导航重置其他窗口的错误边界。导航也不会自动重置当前窗口的错误边界。

默认外部地址格式是 `/:scopeKey/*`，没有固定的路径前缀。活动作用域导航时，地址栏与浏览器历史同步变化；切换作用域时，Root 会用目标作用域保存的完整历史替换受控历史段。浏览器返回、前进、鼠标侧键和浏览器导航快捷键因此会驱动当前作用域的 MemoryRouter。每段作用域历史的第一条路由同时也是返回边界：继续返回不会离开当前作用域，也不会改变当前窗口或 URL。Router 不提供“回到桌面”动作。

Root 挂载时调用一次 `onInitialScope`，传入初始地址中的 `scopeKey`，没有作用域时传入 `undefined`。宿主决定打开哪些作用域。匹配初始地址的 Scope 会把剩余路径、查询参数和哈希作为该实例的第一条历史。

运行时测试和类型契约测试位于 `src/test/`。
