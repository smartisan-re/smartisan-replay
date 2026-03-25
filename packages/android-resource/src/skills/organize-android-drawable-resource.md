---
name: organize-android-drawable-resource、
description: 将 Android 项目的 drawable 资源整理为 android-resource 代码生成器所需的目录结构。
---

# 整理 Android Drawable 资源

此技能将 Android drawable 资源整理为 `@workspace-utils/android-resource` 所期望的目录结构。

## 前提条件

用户必须提供：

- 资源名称：Android drawable 资源名称（例如 `wifi_menu_wired_icon`）
- Android res 目录：Android 项目 `res/` 文件夹的路径
- 目标目录：转换后的文件应放置的路径

## 工作流程

### 步骤 1：确认资源的所有状态

用户提供的资源可能是以下两种形式之一：

**情况 A：XML selector 文件**

如果资源指向一个 XML 文件（通常位于 `drawable/` 或 `drawable-xxx/` 文件夹下，例如 `drawable/wifi_menu_wired_icon.xml`），这通常是一个 `<selector>` 定义了各状态对应的 drawable。解析 XML，提取每个 `<item>` 的 `android:drawable` 引用及其对应的状态属性：

```xml
<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_pressed="true" android:drawable="@drawable/wifi_menu_wired_icon_pressed" />
    <item android:drawable="@drawable/wifi_menu_wired_icon_normal" />
</selector>
```

从中提取出：

- `wifi_menu_wired_icon_normal` — normal 状态（没有 `android:state_*` 限定，或显式 `state_enabled="true"`）
- `wifi_menu_wired_icon_pressed` — pressed 状态（`android:state_pressed="true"`）

如果遇到提取出的各个状态的文件名不一致,请反馈给用户并等待下一步指令。

**情况 B：图片文件**

如果用户直接提供的是图片资源名（例如 `wifi_menu_wired_icon`），在同一个 drawable 文件夹下搜索文件名前缀匹配、但带有状态后缀的其他文件：

```
drawable-hdpi/wifi_menu_wired_icon.png          ← 可能是 normal
drawable-hdpi/wifi_menu_wired_icon_pressed.png  ← pressed，也可能是_p
drawable-hdpi/wifi_menu_wired_icon_focused.png  ← focused，也可能是_f
```

搜索规则：使用 glob `{res_dir}/drawable*/{resource_name}*.png` 获取所有候选文件，然后将文件名中去掉资源名前缀后的部分作为状态后缀（例如 `_pressed`）。

**已知的 Android 状态名称：**

| 状态属性               | 后缀惯例           |
| ---------------------- | ------------------ |
| `state_pressed`        | `_pressed` `_p`    |
| `state_focused`        | `_focused`         |
| `state_selected`       | `_selected`        |
| `state_checked`        | `_checked`         |
| `state_enabled`        | `_enabled`         |
| `state_disabled`       | `_disabled`        |
| `state_hovered`        | `_hovered`         |
| `state_activated`      | `_activated`       |
| `state_window_focused` | `_window_focused`  |
| 无状态限定 / 默认      | `_normal` 或无后缀 |

如果发现不在此列表中的状态后缀，反馈给用户并等待下一步指令。

**确认状态后，对每一种状态分别执行后续所有步骤（步骤 2 ~ 5）。** 每种状态的文件名即为该状态的 drawable 资源名。

同时，需要生成一份 `.config.ts` 文件记录状态后缀映射（如果资源包含多个状态）。格式如下：

```ts
import type { AndroidResourceConfig } from "@workspace-utils/android-resource";

export default {
	stateSuffix: {
		pressed: "_pressed",
		focused: "_focused",
	},
} satisfies AndroidResourceConfig;
```

其中 key 为状态名，value 为资源名相对于基础名的后缀（例如基础名 `wifi_menu_wired_icon`，pressed 状态的完整名为 `wifi_menu_wired_icon_pressed`，后缀为 `_pressed`）。config 文件命名为 `{resource_name}.config.ts`，放在输出文件夹内。

如果资源只有一种状态（即 normal），则不需要生成 config 文件。

### 步骤 2：搜索资源的所有变体

根据资源名称（例如 `wifi_menu_wired_icon`），在 Android `res/` 目录中搜索所有变体限定的 drawable 文件夹中的匹配文件：

```
drawable-mdpi/
drawable-hdpi/
drawable-xhdpi/
drawable-xxhdpi/
drawable-xxxhdpi/
```

同时检查 `drawable/`，但如果直接在 `drawable/` 文件夹下找到资源变体，应当告诉用户并等待下一步指令。

使用 glob 搜索：`{res_dir}/drawable*/{resource_name}.png`

上面这个列表中包含了目前代码生成器已知的资源变体，但在搜索资源变体的时候，应当同时获取列表中暂未知的变体，比如 `drawable-ldrtl` `sw600dp 等等，如果发现资源包含一种未知的变体，应当反馈给用户，并等待下一步指令。`

### 步骤 3：将 Android 密度文件夹映射到限定符后缀

| Android 文件夹      | 限定符后缀 |
| ------------------- | ---------- |
| `drawable-mdpi/`    | `@mdpi`    |
| `drawable-hdpi/`    | `@hdpi`    |
| `drawable-xhdpi/`   | `@xhdpi`   |
| `drawable-xxhdpi/`  | `@xxhdpi`  |
| `drawable-xxxhdpi/` | `@xxxhdpi` |
| `drawable/`         | `@mdpi`    |

### 步骤 4：创建输出目录并复制文件

创建一个以资源基础名命名的文件夹。同一个资源的所有状态、所有密度变体都放在同一个文件夹内。文件名格式为 `{状态对应的资源名}@{密度}.{扩展名}`。

**单状态示例：**

源（Android 项目）：

```
res/drawable-mdpi/wifi_menu_wired_icon.png
res/drawable-hdpi/wifi_menu_wired_icon.png
res/drawable-xxhdpi/wifi_menu_wired_icon.png
```

目标：

```
wifi_menu_wired_icon/
├── wifi_menu_wired_icon@mdpi.png
├── wifi_menu_wired_icon@hdpi.png
└── wifi_menu_wired_icon@xxhdpi.png
```

**多状态示例：**

源（Android 项目）：

```
res/drawable/search_bg.xml                    ← selector，引用 search_bg_n 和 search_bg_p
res/drawable-mdpi/search_bg_n.9.png
res/drawable-hdpi/search_bg_n.9.png
res/drawable-xxhdpi/search_bg_n.9.png
res/drawable-mdpi/search_bg_p.9.png
res/drawable-hdpi/search_bg_p.9.png
res/drawable-xxhdpi/search_bg_p.9.png
```

目标（所有状态和密度在同一个文件夹内）：

```
search_bg/
├── search_bg.config.ts                       ← stateSuffix: { pressed: "_p" }
├── search_bg_n@mdpi.9.png
├── search_bg_n@hdpi.9.png
├── search_bg_n@xxhdpi.9.png
├── search_bg_p@mdpi.9.png
├── search_bg_p@hdpi.9.png
└── search_bg_p@xxhdpi.9.png
```

部分资源包含多段后缀，比如 `.9.png`，那么目标文件应该保留多段后缀，密度限定符插入在第一个 `.` 之前。

目前已知的可能出现的多段后缀只有 `.9.png`，如果遇到其他多段后缀，请反馈给用户并等待下一步指令。

### 步骤 5：报告结果

完成文件的复制之后, 就可以结束此次任务。用户会调用生成器去处理文件。

表格形式列出所有已复制的文件的来源和去处。

## 规则

- 只复制源中实际存在的变体，不要伪造缺失的变体。
- 如果只存在一个密度变体，仍将其放置在带有其限定符后缀的文件夹中。
- 如果目标文件夹已存在，请在覆盖前警告用户，并等待下一步指令。

## 示例会话

用户：“从 ~/AndroidProject/app/src/main/res 导入 @drawable/wifi_menu_wired_icon 到 ~/web-project/src/resources”

步骤：

1. 搜索 `/Users/me/AndroidProject/app/src/main/res/drawable*/wifi_menu_wired_icon.png`
2. 找到：`drawable-mdpi/`、`drawable-hdpi/`、`drawable-xxhdpi/`
3. 创建 `/Users/me/web-project/src/resources/wifi_menu_wired_icon/`
4. 复制：

- `drawable-mdpi/wifi_menu_wired_icon.png` → `wifi_menu_wired_icon/wifi_menu_wired_icon@mdpi.png`
- `drawable-hdpi/wifi_menu_wired_icon.png` → `wifi_menu_wired_icon/wifi_menu_wired_icon@hdpi.png`
- `drawable-xxhdpi/wifi_menu_wired_icon.png` → `wifi_menu_wired_icon/wifi
