# dock_quick_ideapills_bg

Android 侧 `dock_quick_ideapills_bg_selector.xml` 引用了四个 drawable，其中三个在工程里原本名为 `dock_quick_bg_n`、`dock_quick_bg_p`、`dock_quick_bg_hover`，与 `dock_quick_ideapills_bg_focus` 前缀不一致，无法直接按单一「基础名 + stateSuffix」交给本仓库的 android-resource 生成器解析。

因此在本目录中把四个 nine-patch 统一为 **`dock_quick_ideapills_bg_*` 前缀**（将上述三个从 `dock_quick_bg_*` 复制并重命名），与 `dock_quick_ideapills_bg.config.ts` 中的 `stateSuffix` 一致
