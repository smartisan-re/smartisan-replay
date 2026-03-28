---
name: organize-android-drawable-resource、
description: 将 Android 项目的 drawable 资源整理为 android-resource 代码生成器所需的目录结构，并生成 SCSS 代码。
---

# 整理 Android Drawable 资源

此技能将 Android drawable 资源整理为 `@workspace-utils/android-resource` 所期望的目录结构，并生成 SCSS 代码。

## 前提条件

用户必须提供：

- 资源名称：Android drawable XML 资源（例如 `dock_quick_ideapills_bg_selector.xml`）
- Android res 目录：Android 项目 `res/` 文件夹的路径
- 目标目录：整理后的文件应放置的路径

## 工作流程

### 步骤 1：确认资源的所有状态

用户提供的资源应当是一个 XML selector 文件（通常位于 `drawable/` 或 `drawable-xxx/` 文件夹下，例如 `drawable/dock_quick_ideapills_bg_selector.xml`），这通常是一个 `<selector>` 定义了各状态对应的 drawable。解析 XML，提取每个 `<item>` 的 `android:drawable` 引用及其对应的状态属性：

```xml
<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_hovered="true" android:drawable="@drawable/dock_quick_bg_hover" />
    <item android:state_pressed="true" android:drawable="@drawable/dock_quick_bg_p" />
    <item android:state_focused="true" android:drawable="@drawable/dock_quick_ideapills_bg_focus" />
    <item android:drawable="@drawable/dock_quick_bg_n" />
</selector>
```

从中提取出：

- `dock_quick_bg_n` — normal 状态（没有 `android:state_*` 限定，或显式 `state_enabled="true"`）
- `dock_quick_bg_p` — pressed 状态（`android:state_pressed="true"`）
- `dock_quick_bg_hover` - hover 状态（`android:state_hovered="true"`）
- `dock_quick_ideapills_bg_focus` - focus 状态（`android:state_focused="true"`）

**已知的 Android 状态名称：**

| 状态属性               | 后缀惯例           | 对应的 CSS 选择器        |
| ---------------------- | ------------------ | ------------------------ |
| `state_pressed`        | `_pressed` `_p`    | `:active`                |
| `state_focused`        | `_focused`         | `:focus-visible`         |
| `state_selected`       | `_selected`        | `[aria-selected="true"]` |
| `state_checked`        | `_checked`         | `:checked`               |
| `state_enabled`        | `_enabled`         | `:enabled`               |
| `state_disabled`       | `_disabled`        | `:disabled`              |
| `state_hovered`        | `_hovered`         | `:hover`                 |
| `state_activated`      | `_activated`       | 暂不支持                 |
| `state_window_focused` | `_window_focused`  | 暂不支持                 |
| 无状态限定 / 默认      | `_normal` 或无后缀 | 无                       |

如果发现暂不支持的状态后缀或不在此列表中的状态后缀，反馈给用户并等待下一步指令。

**确认状态后，对每一种状态分别执行后续所有步骤（步骤 2 ~ 5）。** 每种状态的文件名即为该状态的 drawable 资源名。

### 步骤 2：对每一个资源，搜索该资源的所有变体

根据资源名称（例如 `dock_quick_bg_hover`），在 Android `res/` 目录中搜索所有变体限定的 drawable 文件夹中的匹配文件：

```
drawable-mdpi/
drawable-hdpi/
drawable-xhdpi/
drawable-xxhdpi/
drawable-xxxhdpi/
```

同时检查 `drawable/`，但如果直接在 `drawable/` 文件夹下找到资源变体，应当告诉用户并等待下一步指令。

上面这个列表中包含了目前代码生成器已知的资源变体，但在搜索资源变体的时候，应当同时获取列表中暂未知的变体，比如 `drawable-ldrtl` `sw600dp` 等等，如果发现资源包含一种未知的变体，应当反馈给用户，并等待下一步指令。

### 步骤 3：对每一个资源，将 Android 密度文件夹映射到限定符后缀

| Android 文件夹      | 限定符后缀 |
| ------------------- | ---------- |
| `drawable-mdpi/`    | `@mdpi`    |
| `drawable-hdpi/`    | `@hdpi`    |
| `drawable-xhdpi/`   | `@xhdpi`   |
| `drawable-xxhdpi/`  | `@xxhdpi`  |
| `drawable-xxxhdpi/` | `@xxxhdpi` |
| `drawable/`         | `@mdpi`    |

### 步骤 4：对每一个资源，复制所有变体文件到输出目录

在复制文件之前，检查目标文件夹是否已有同名文件，如果有则应该反馈给用户，并等待下一步指令。

确认不会有文件复制冲突后，对每一个资源的所有变体，复制到目标文件夹，文件名格式为 `{状态对应的资源名}@{密度}.{扩展名}`。

部分资源包含多段后缀，比如 `.9.png`，那么目标文件应该保留多段后缀，密度限定符插入在第一个 `.` 之前。

目前已知的可能出现的多段后缀只有 `.9.png`，如果遇到其他多段后缀，请反馈给用户并等待下一步指令。

**示例：**

源（Android 项目），通过用户给定的 XML 分析，找到以下文件：

```
res/drawable-mdpi/search_bg_n.9.png
res/drawable-xxhdpi/search_bg_n.9.png

res/drawable-mdpi/dock_quick_ideapills_bg_focus.png
res/drawable-xxhdpi/dock_quick_ideapills_bg_focus.png
```

目标：

```
targetDir/
├── search_bg_n@mdpi.9.png
├── search_bg_n@xxhdpi.9.png
├── dock_quick_ideapills_bg_focus@mdpi.png
└── dock_quick_ideapills_bg_focus@xxhdpi.png
```

### 步骤 5: 创建 SCSS 文件

参照下面的模板编写 scss 文件

```scss
/* 文件开头使用文档备注标记 generator 和 source，generator 是固定字符串 manual，source 是原始 xml 文件的路径 */
/**
 * @generator manual
 * @source SmartisanDesktopSystemUI/app/src/main/res/drawable/dock_quick_ideapills_bg_selector.xml
 * @author <你使用的模型的名字>
 */

/* 对每一个资源，使用 @use "./<资源名>.module.scss" as <资源名>; 引入，不必关心被引入的文件是否存在  */
@use "./dock_quick_bg_n.module.scss" as dock_quick_bg_n;
@use "./dock_quick_bg_p.module.scss" as dock_quick_bg_p;
@use "./dock_quick_bg_hover.module.scss" as dock_quick_bg_hover;
@use "./dock_quick_ideapills_bg_focus.module.scss" as dock_quick_ideapills_bg_focus;

/* @mixin 这一行固定使用下面的格式 */
@mixin style($selectorBeforeState: "", $selectorAfterState: "") {
	/* 对每一个状态生成对应的样式，选择器前后固定需要 #{$selectorBeforeState} 和 #{$selectorAfterState} */
	#{$selectorBeforeState}#{$selectorAfterState} {
		@include dock_quick_bg_n.style;
	}

	#{$selectorBeforeState}:focus-visible#{$selectorAfterState} {
		@include dock_quick_ideapills_bg_focus.style;
	}

	#{$selectorBeforeState}:hover#{$selectorAfterState} {
		@include dock_quick_bg_hover.style;
	}

	#{$selectorBeforeState}:active#{$selectorAfterState} {
		@include dock_quick_bg_p.style;
	}
}
```

### 步骤 6：报告结果

完成文件的复制之后, 就可以结束此次任务。用户会调用生成器去处理文件。

表格形式列出所有已复制的文件的来源和去处。

## 规则

- 只复制源中实际存在的变体，不要伪造缺失的变体。
- 如果只存在一个密度变体，仍将其放置在带有其限定符后缀的文件夹中。
- 如果目标文件夹已存在，请在覆盖前警告用户，并等待下一步指令。

## 示例会话

用户：“根据 ~/AndroidProject/app/src/main/res/xml/dock_quick_ideapills_bg_selector.xml 实现 SCSS 样式到 ~/web-project/src/resources”

步骤：

1. 分析 `~/AndroidProject/app/src/main/res/xml/dock_quick_ideapills_bg_selector.xml`
2. 发现需要：
   - `@drawable/dock_quick_bg_n`
   - `@drawable/dock_quick_bg_p`
   - `@drawable/dock_quick_bg_hover`
   - `@drawable/dock_quick_ideapills_bg_focus`
   -
3. 搜索：
   - `~/AndroidProject/app/src/main/res/drawable*/dock_quick_bg_n.png`
   - `~/AndroidProject/app/src/main/res/drawable*/dock_quick_bg_p.png`
   - `~/AndroidProject/app/src/main/res/drawable*/dock_quick_bg_hover.png`
   - `~/AndroidProject/app/src/main/res/drawable*/dock_quick_ideapills_bg_focus.png`

4. 找到：`drawable-mdpi/`、`drawable-xxhdpi/`
5. 复制：

- `drawable-mdpi/dock_quick_bg_n.png` → `dock_quick_bg_n@mdpi.png`
- `drawable-xxhdpi/dock_quick_bg_n.png` → `dock_quick_bg_n@xxhdpi.png`
- `drawable-mdpi/dock_quick_bg_p.png` → `dock_quick_bg_p@mdpi.png`
- `drawable-xxhdpi/dock_quick_bg_p.png` → `dock_quick_bg_p@xxhdpi.png`
- `drawable-mdpi/dock_quick_bg_hover.png` → `dock_quick_bg_hover@mdpi.png`
- `drawable-xxhdpi/dock_quick_bg_hover.png` → `dock_quick_bg_hover@xxhdpi.png`
- `drawable-mdpi/dock_quick_ideapills_bg_focus.png` → `dock_quick_ideapills_bg_focus@mdpi.png`
- `drawable-xxhdpi/dock_quick_ideapills_bg_focus.png` → `dock_quick_ideapills_bg_focus@xxhdpi.png`

6. 创建与 Selector XML 同名的 `.module.scss` 文件

```scss
/**
 * @generator manual
 * @source SmartisanDesktopSystemUI/app/src/main/res/drawable/dock_quick_ideapills_bg_selector.xml
 */

@use "./dock_quick_bg_n.module.scss" as dock_quick_bg_n;
@use "./dock_quick_bg_p.module.scss" as dock_quick_bg_p;
@use "./dock_quick_bg_hover.module.scss" as dock_quick_bg_hover;
@use "./dock_quick_ideapills_bg_focus.module.scss" as dock_quick_ideapills_bg_focus;

@mixin rootStyle($selectorBeforeState: "", $selectorAfterState: "") {
	#{$selectorBeforeState}#{$selectorAfterState} {
		@include dock_quick_bg_n.style;
	}

	#{$selectorBeforeState}:focus-visible#{$selectorAfterState} {
		@include dock_quick_ideapills_bg_focus.style;
	}

	#{$selectorBeforeState}:hover#{$selectorAfterState} {
		@include dock_quick_bg_hover.style;
	}

	#{$selectorBeforeState}:active#{$selectorAfterState} {
		@include dock_quick_bg_p.style;
	}
}
```
