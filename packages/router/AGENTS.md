# Router context

这个包是 `@solidjs/router` 的薄包装，目标是在尽量保留原始运行时语义的前提下，提供应用级类型安全路由和多窗口浏览器历史。修改前先阅读同目录 `README.md`。

## 类型安全路由

- 路由通过 `defineRoute` 手动声明；`path` 是挂在父 Route 下的局部路径，`to` 是调用方使用的完整 pattern。
- path params 从 `to` 推导，search、hash、state 通过 `withTypes` 声明。当前只保证编译期类型，不对用户手动输入的 URL 做运行时校验。
- Link、Navigate、redirect 和导航 hooks 使用结构化 target；不要重新开放已拼接的 URL 字符串，也不要公开内部 `buildHref`。
- `registry.ts` 把应用声明合成为 `RouterApi`，让应用自己的 `router.api.ts` 可以只做类型收窄和 re-export，而组件无需导入每一个 route object。
- Route contract 的声明保留在对应路由文件；应用注册表使用 type-only import，避免页面模块进入公共导航组件的运行时依赖。

## 文件边界

- `hooks/` 一个 hook 一个文件，统一从 `hooks/index.ts` 导出。
- `utils/` 是 URL 序列化、hash 解析和事件辅助等内部实现，不从包入口公开。
- `src/test/Router.type.test.tsx` 是只编译的 API 契约测试；`@ts-expect-error` 同时证明错误调用仍被拒绝。
- Node 运行时测试都放在 `src/test/`，不要在 `package.json` 为单个功能写专用测试命令。

## 多窗口历史

- 每个 `RouterHost.Scope` 对应一个具体路由实例。`scopeId` 标识实例，`scopeKey` 标识可由直接地址打开的一类作用域；RouterHost 不应感知应用概念。
- Scope 必须位于 Root 内，并总是持有唯一的 managed memory history；作用域内的 `MemoryRouter` 自动复用它，不允许传入另一份 history。独立使用的 `MemoryRouter` 仍保留 Solid 原生或调用方传入的 history。
- `RouterHost.Root` 只把当前活动 Scope 的完整历史投影到浏览器。切换 Scope 时先回到内部边界，再写入目标历史，并恢复它原来的游标和 forward entries。边界使用第一条路由的 URL；用户在第一条路由继续返回时必须回弹到原 route state，不得暴露桌面地址。
- 对活动 Scope 的 push/replace 必须先写浏览器 History API，再提交内存历史；back/forward 必须先请求浏览器移动，等 `popstate` 后再提交内存游标。不要让两边短暂出现相反顺序。
- 浏览器实际落点可能因连续原生导航而不同于内部 `history.go` 请求；任何 `popstate` 都必须结算当前 traversal，不匹配时按实际 state 重新协调，不能让 traversal queue 永久等待。
- 原生 Back 到达作用域历史顶部时是 no-op。Router 不提供“回到桌面”动作，也不负责窗口集合的活动状态。
- 直接地址使用 `/:scopeKey/*`，没有固定前缀，并保留 search 和 hash。当前不公开自定义 URL codec。

## 验证

修改后至少运行：

```sh
pnpm --filter @sos/router typecheck
pnpm --filter @sos/router test
```

涉及 `RouterHost` 时，还要在宿主验证：作用域内导航、原生前进/后退、作用域顶部继续返回保持不变、切换作用域后恢复历史，以及直接地址冷启动。
