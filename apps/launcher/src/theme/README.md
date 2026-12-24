# Launcher theme assets

`src/theme` is singular because it is one architectural subsystem. Each child
directory whose name matches an original theme id is one complete selectable
theme pack; assets shared by the Launcher APK live under `shared`.

## Runtime contract

- `contract.ts` is the immutable renderer-facing contract. A pack supplies
  global assets/tokens plus one `LauncherThemeModeAssets` bundle for each of
  9, 12, 16 and 20. Background and surface discriminated unions describe
  rendering semantics instead of assuming every value is a texture URL:
  ordinary packs use `texture`; wallpaper appearances explicitly describe a
  mapping rule plus independent `scene` and optional `surface` outputs. A layer
  can keep the mapped source or derive the original Gaussian RenderTexture.
  `backdrop-composite` foregrounds sample the declared surface output in screen
  space and carry an explicit `exact` or Aero-only `cell-overlap-4` coverage
  policy. Every page-brick array is validated as a complete mode-level
  invariant: it must use only textures, or one uniform composite coverage.
  `PageMotionRenderer` consumes that validated result and never infers an entire
  page from `pageBricks[0]`. The same contract validator checks all four
  capacities, unlock modulation colors, unlock Cell-shadow RGBA and the availability of every semantic surface
  output. It also rejects `live-local-gaussian` unless all four page-brick
  bundles are complete backdrop composites and detached Cells use
  `follow-cell`; an enabled interaction cannot silently disappear at runtime.
  The bundle contains bricks, Dock, both original closed-folder surfaces
  (`folder_2_2.png` and `folder_3_3.png`) and an optional
  resolved `cellLift` group. A lifted group always owns a theme-local
  `brick_up_shadow.png` plus explicit geometry provenance: reachable phone
  branches select the original `standard | transparent` layout-XML family,
  while a documented dormant-asset adaptation may provide the owning package's
  exact shadow-canvas and nominal transparent-opening dimensions. Numeric asset
  geometry is validated as positive. Only non-Gaussian material packs may also own
  `brick_up_overlay.png`.
  Contract validation treats lift as an independent optional visual capability:
  when present it requires `follow-cell`, so a `page-only` branch cannot
  silently keep the other branch's lift effect. Current pack/factory tests then
  require it for every implemented textured mode. The global
  folder group combines the shared bookcase/cover with either a static backdrop
  or a semantic reference to one of the generated backdrop outputs.
  Tokens also carry theme-selected render constants such as the original
  rotate-icon, split-icon, gather-icon, rotate-page and louver background material tones; animation
  strategies never branch on concrete theme ids.
  Closed-folder selection is layout-owned: `FolderIcons.c()` and
  `FolderPageView.k(boolean)` choose 2×2 for a total member count of at most
  four, otherwise 3×3. The total membership—not the number visible on the
  current preview page—also selects all preview and transition geometry.
  Icon presentation is another resolved token: `family` is the original
  `dark | light | transparent` database column selected by
  `Constants.setIconType()`, and `blendColor` is the package integer divided by
  256 in `Constants.getIconBlendColor()` (0.5 when absent). The scene preloads
  the selected family and creates one `ThemeIconRenderer`; desktop Cells, Dock,
  opened-folder children and the static closed-folder preview all receive the
  same narrow texture resolver. The transition preview is only the selected
  bookcase surface; its moving icons remain the real opened-folder children.
  Non-neutral values use the original
  `TextureBlendModularColorMaterial` channel equation
  `(2*b-1)*(sqrt(c)-c)+c`, rendered once and cached per resolved provenance plus
  source URL instead of attaching a filter to every interactive Sprite. The
  current Web icon archive supplies one raw default URL per app. When
  `iconVariantUrls` lacks the selected family, the explicit `archive-default`
  branch reconstructs that family's ordinary 246px shadow canvas once, applies
  the same optional blend and caches the final texture. A real family URL
  bypasses shadow reconstruction so adding database blobs later cannot
  double-render their baked shadow—even if migration temporarily aliases a raw
  and family URL.
- `registry.ts` is the material-theme id lookup boundary. It intentionally
  rejects transparent appearances: `appearance.ts` owns the higher-level
  `material | transparent` category, a factory registry for transparent themes,
  wallpaper-dependent transparent token resolution, the original
  transparent-only page-effect policy, and each factory's development-control
  capabilities. `transparent.ts` owns the shared runtime wallpaper mapping and
  independent radius-10 blur switch; concrete transparent packs own their
  surfaces and tokens. The shared transparent page-brick reproduction branch is
  resolved into the same immutable
  interaction/surface contract as every material pack; render and animation
  modules consume capabilities such as detached-brick ownership, press feedback
  and slot-motion presentation instead of reading the development switch or
  inferring behavior from `appearanceMode`. `theme/d.java` lists both Trans and
  Glime in its transparent set, so a transparent appearance still carries a theme id.
  The Tweakpane adapter exposes one enabled theme selector for the active
  category. Its transparent registry contains Trans and the small-screen Glime
  adaptation. Both expose “显示页面砖块纹理” and “壁纸整体模糊”, while each
  factory declares its own defaults and the Tweakpane adapter remembers values
  independently per theme. Trans defaults to clear/unblurred; Glime defaults to
  clear/blurred. Neither development control leaks into render modules.
  The initial selection is material `smartisan_theme_light_blue`. Static
  material packs and every result returned by a transparent theme factory pass
  through the same contract validator. `MATERIAL_THEME_IDS` is the single
  catalog order consumed by both the registry and Tweakpane; an exhaustive
  id-to-theme lookup makes a missing pack a type error. Complete non-Gaussian
  phone packages use the narrow `shared/createCompleteMaterialTheme()`
  assembler for the common four-mode resource shape. Their package name,
  folder family and every visual token stay explicit; Classic Black, Aero,
  Mist and the transparent factories retain their different source-backed
  assembly paths.
- Render modules receive a resolved theme or a narrow asset group. They must not
  import a concrete pack, branch on a theme id, or read mutable global state.
- A material scene resolves one theme and one mode bundle, then preloads only
  that complete combination before constructing views. A transparent scene uses
  a two-stage transaction: it first loads only the selected wallpaper, analyzes
  its tone, resolves the final factory output, and only then enumerates and loads
  that theme's full asset set. This deliberately permits a future transparent
  pack to select tone-dependent files instead of assuming that tone changes
  tokens only. Generated render textures are not
  returned by `launcherThemeAssetUrls` and remain owned by the render layer.
  The root route replaces the complete scene when the non-persistent Tweakpane
  selection changes. In-place material mutation and persistence remain outside
  the current slice, so every scene keeps one internally consistent theme.

### Typography provenance

`ThemeTextStyle` carries an explicit resolved weight for every role; Pixi does
not provide a visual fallback. Launcher `view/d0.java i()` assigns the selected
theme's `text_typeface_bold` to both desktop paint `d0.g` and opened-folder
child paint `d0.p`. All 36 material packages plus Trans and Glime resolve that
integer to `1`, so those two roles are bold in all 38 themes. The phone
opened-folder title paint `d0.o` independently forces `Typeface.NORMAL`. Glime
is reachable only in the original large-screen branch,
but this project's explicit phone adaptation follows the phone title rule while
retaining Glime's package color and shadow.

Typography geometry remains layout-owned. MODE_9/12 use 36px desktop labels,
MODE_16/20 use 30px, and opened-folder children use the dedicated MODE_9
`_folder` overrides: `text_font_size_folder=27` and
`name_off_set_y_folder=-108`. `LayoutPropertyParser` tries each suffixed key
before the ordinary MODE_9 field, so treating the child paint as 36px is
incorrect. The title uses `folder_text_font_size=29` doubled by `d0.i()` to
58px. All packages except Glime omit `app_name_color_in_folder`, so their child
paint shares the main Launcher fallback `#9a262638` and the transparent
radius-1/dx-0/dy-3 shadow; Glime's explicit override remains `#ccffffff`.
The Web renderer intentionally keeps the user-approved
`Smartisan Compact CNS, sans-serif` family instead of introducing theme-level
font-family selection.

## Packs and provenance

### `smartisan_theme_black`

This is the default asset set extracted from Smartisan OS 8.5.3
`LauncherSmartisanNew.apk`. Pack-local files come from
`assets/Textures/1080p/12` or `assets/Textures/1080p` in that APK. The existing
Web assets were checked byte-for-byte against this source before being moved.

`folder_open_background.jpg` is the main APK
`Textures/1080p/folder/folder_open_bg_default.jpg`. `Utils.h()` deliberately
falls through to `Utils.g()` for `Constants.DEFAULT_THEME_ID`, so this is the
Classic Black opened-folder backdrop even though the theme-to-wallpaper map also
contains a default entry.

The recovered main Launcher APK contains mode-local families only for `/12` and
`/20`; it contains MODE_9/MODE_16 layout XML but no corresponding black texture
directories. The black pack therefore exposes exact 12/20 bundles and explicit
compatibility bundles 9→12 and 16→20, taking only the required positional
bricks from the same-column family. `sourceMode` records brick/Dock provenance,
while `folderSourceMode` independently records the closed-folder directory. Each
resolved directory contributes both `folder_2_2.png` and `folder_3_3.png`. These
are authentic ROM files but are not recovered black `/9` or `/16` families.
The same documented source-mode fallback applies to the package-owned
`brick_up_shadow.png` and `brick_up_overlay.png`; their rendered size still uses
the active 9/16 layout ratios rather than the fallback PNG dimensions.

### `smartisan_theme_light_blue`

This is the original “经典蓝” package:

- theme id: `smartisan_theme_light_blue`
- package: `com.smartisanos.launcher.theme.lightblue`
- APK: `LauncherSmartisanThemeLightBlue.apk`
- local decompile outputs beside the APK:
  `LauncherSmartisanThemeLightBlue-jadx` and
  `LauncherSmartisanThemeLightBlue-apktool`

Pack-local files are copied from the apktool result without Web-side color
adjustment. `assets/mode/{9,12,16,20}` contains each complete original brick and
Dock family plus its `brick_up_shadow.png`/`brick_up_overlay.png`; global
backgrounds, dots and system surfaces remain directly under the pack assets.
This follows `Constants.setSinglePageMode()` and
`ResourceValue.a(name, true)` rather than choosing by visual similarity.

The opened-folder backdrop is the theme-selected
`com.smartisanos.wallpapers:drawable/wallpaper_preview_1` rather than the theme
APK's normal `background.png`. `ThemeManager.f3022e` maps
`smartisan_theme_light_blue` to that resource and `Utils.h()` converts it into
the runtime `t_blur_background_folder` texture. The exact JPEG is stored as
`folder_open_background.jpg` inside this resolved theme pack while this file
records its original ownership by `SmartisanWallpapers.apk`.

`icon_light_shadow=false` in the original package selects the dark closed-folder
surface, so Classic Blue intentionally shares the dark folder preview rather
than receiving a fabricated blue variant.

### `smartisan_theme_bamboo`

This is the original “竹青” material package:

- theme id: `smartisan_theme_bamboo`
- package: `com.smartisanos.launcher.theme.bamboo`
- APK directory: `system/system/app/LauncherSmartisanThemeBamboo`
- local decompile outputs beside the APK:
  `LauncherSmartisanThemeBamboo-jadx` and
  `LauncherSmartisanThemeBamboo-apktool`

The apktool `assets/Textures/1080p/{9,12,16,20}` directories provide complete
positional `backN`, Dock, `brick_up_shadow` and `brick_up_overlay` families for
all four phone grids. Root background, dots, status/navigation and trash files
are copied without Web-side color correction. Closed folders use the shared
Launcher Light surface because the package declares `icon_light_shadow=true`;
as with every shared folder family, missing closed `/9` and `/16` files resolve
to `/12` and `/20`. The opened-folder backdrop is the exact Wallpapers package
`wallpaper_preview_bamboo.jpg` selected by
`ThemeManager.f3022e[smartisan_theme_bamboo]`, not a generic overlay or the
normal theme background.

The same `icon_light_shadow=true` selects the original `light_icon` family.
`icon_blend_color=0x9b` is divided by `0x100`, then consumed by
`TextureBlendModularColorMaterial`; it is not an opacity or an empirical tint.
The renderer ports the material's nonlinear per-channel equation and caches the
result as a normal texture. Since the current icon archive has only one raw URL
per app, this theme explicitly declares `familyFallback=archive-default`:
source resolution reports `requested=light`, `resolved=archive-default`, then
the shared icon pipeline reconstructs the Light ordinary shadow before applying
the `0x9b` blend. A `familyFallback=reject` path is also enforced for exact
archives. Adding real Light blobs later requires only populating each app's
`iconVariantUrls`; the existing-family branch skips reconstruction. The recovered
parameters and compositing order are exact, while browser floating-point blur is
not claimed bit-identical to Android A8/Skia box-blur quantisation.

Package arrays set the unlock background from `[6,22,25]` to white and supply
`[78,86,86]` Cell/Dock colors only for 9 and 16; 12 and 20 preserve
`Constants.initThemeRes()`'s white fallback. Text resources are
`def_apps_text_color=#ccffffff`, `def_apps_shadow_color=#10000000`, with
`text_shadow_dx=0`, `dy=2`, `radius=1` and bold enabled. Folder children
instead use `FolderPage → d0.p`: bold `#9a262638` from the Launcher's
`app_name_color_in_folder` fallback and a zero-alpha radius-1/dx-0/dy-3
shadow. The opened title uses `FolderPageView.Z0() → d0.o`: on phones it is
normal weight and reuses the package's normal `#ccffffff/#10000000` text and
shadow values. Bamboo is outside the four rotate-page special ids, so
`PageScrollAnimationRotatePage.A()` resolves K=0.6.

### `smartisan_theme_leaf`

This is the original “叶绿” material package:

- theme id: `smartisan_theme_leaf`
- package: `com.smartisanos.launcher.theme.leaf`
- APK directory: `system/system/app/LauncherSmartisanThemeLeaf`
- local decompile outputs beside the APK:
  `LauncherSmartisanThemeLeaf-jadx` and `LauncherSmartisanThemeLeaf-apktool`

The package owns complete `/9`, `/12`, `/16` and `/20` positional brick, Dock,
`brick_up_shadow` and `brick_up_overlay` families. Root background, dots,
status/navigation and trash files are copied without Web-side adjustment. The
lift canvases and transparent openings use the normal phone layout family, so
the resolved contract uses `launcher-layout/standard`; no new rendering branch
or theme-specific geometry is required. Closed folders select the shared Dark
surface because `icon_light_shadow=false`, while 9/16 closed previews retain the
Launcher-owned 9→12 and 16→20 source fallback.

`ThemeManager.f3022e[smartisan_theme_leaf]` maps the opened-folder backdrop to
the Wallpapers package `wallpaper_preview_leaf.jpg`. The theme selects the
original Dark icon database family; it has no `icon_blend_color`, so
`Constants.getIconBlendColor()` uses the neutral `0x80/256=0.5`. The current Web
archive therefore reports the same explicit `archive-default` family fallback
as the other Dark-family material packs.

Its resource arrays match Classic Blue: unlock background
`[19,24,32]→[49,54,62]`, with `[70,76,84]` Cell/Dock channels for 9/16 and the
Launcher white fallback for 12/20. Normal labels are bold white over the
package's `#4c000000` radius-1/dx-0/dy-3 shadow. Folder children use
`FolderPage → d0.p`, hence the Launcher fallback `#9a262638`, bold type and a
transparent radius-1/dx-0/dy-3 shadow; the phone opened title is normal weight
and reuses the package's white text/shadow. Leaf is outside the four K=0.65
special ids in `PageScrollAnimationRotatePage.A()`, so it uses K=0.6.

### `smartisan_theme_raven`

This is the original “鸦青” material package:

- theme id: `smartisan_theme_raven`
- package: `com.smartisanos.launcher.theme.raven`
- APK directory: `system/system/app/LauncherSmartisanThemeRaven`
- local decompile outputs beside the APK:
  `LauncherSmartisanThemeRaven-jadx` and `LauncherSmartisanThemeRaven-apktool`

Like Leaf, Raven supplies complete four-mode brick, Dock and non-Gaussian lift
families with the standard phone geometry, plus its own background, dots,
system surfaces and trash pair. `icon_light_shadow=false` selects both the Dark
closed-folder family and the Dark icon database family; the missing blend
integer again resolves to the neutral 0.5 value. `ThemeManager.f3022e` selects
the exact Wallpapers `wallpaper_preview_raven.jpg` for the opened-folder
backdrop. Shared closed-folder previews keep only their documented 9→12 and
16→20 source fallback. Both 2×2 and 3×3 originals are retained within each
resolved family; runtime selection depends only on total folder membership.

Raven's unlock background is `[20,20,22]→[100,100,100]`. Its explicit 9/16
Cell/Dock arrays are white, and missing 12/20 arrays resolve to the same white
fallback. Cell labels are bold `#ffe6e6e6` with the package's `#4c000000`
radius-1/dx-0/dy-3 shadow. Folder children follow the same source-backed
`d0.p` fallback as Leaf; the phone title is normal-weight `#ffe6e6e6`. Raven is
also outside the rotate-page K=0.65 special list and therefore resolves K=0.6.

### `smartisan_theme_grid`

This is the downloaded “格子” material package:

- theme id: `smartisan_theme_grid`
- package: `com.smartisanos.launcher.theme.grid`
- source APK/decompile directory:
  `smartisan_launcher_themes/com.smartisanos.launcher.theme.grid_5.1.1-eng.wangdong.20180601.143623-{apktool,jadx}`

The package has one texture-density family, `assets/Textures/1080p`, with
complete `/9`, `/12`, `/16` and `/20` positional bricks, Dock surfaces and
non-Gaussian `brick_up_shadow`/`brick_up_overlay` pairs. Its root
`background.png` is 1080×1920 and is stretched by the ordinary material
background path; this is not a second Web output profile. Only files consumed
by the current Launcher runtime are copied into the pack. Package preview,
lock/eye animation, edit-button and dormant legacy folder files remain in the
decompile output rather than becoming dead Web assets.

`icon_light_shadow=true` selects both the Light icon family and the Launcher
Light closed-folder family. The package omits `icon_blend_color`, so
`Constants.getIconBlendColor()` returns the neutral 0.5 value. Its bundled
`icon_shadow_radius/color` arrays are not loaded by `Constants.initThemeRes()`;
ordinary icon-family shadows continue to use the Launcher preprocessing path,
not a new theme-specific renderer.

The opened-folder background follows the explicit
`ThemeManager.f3022e[smartisan_theme_grid] → wallpaper_preview_grid` mapping.
For the current 1080×2340 device configuration, Android selects Wallpapers'
`drawable-xxhdpi-2160x1080` variant, whose bitmap is 1080×2160, and the original
FolderPage stretches that selected bitmap over the full viewport. The 1080×1920
base drawable and the separate `smartisan_theme_grid.png` wallpaper families
are therefore not substituted into this path.

Grid labels are bold `#66000000` with the package's fully transparent
radius-1/dx-0/dy-3 shadow; its phone folder title uses the same color with the
normal-weight `d0.o` rule. Folder children use the main Launcher fallback.
Unlock starts the background at black and all Cell/Dock channels at white,
targets white, and initializes the Cell inner shadow with `[0,0,0,38]` percent.
Grid is outside every retired green/cyan/light-wood/yellow page-effect branch,
so it uses the ordinary 0.5/0.7/0.7/0.6/0.5 tone tuple.

### Downloaded complete material catalog

The following twenty-eight packages come from
`smartisan_launcher_themes/<apk-name>-{apktool,jadx}`. Each APK owns complete
`Textures/1080p/{9,12,16,20}` brick, Dock and non-Gaussian lifted-Cell
families, so they use `createCompleteMaterialTheme()` without a mode fallback.
Only resources consumed by the current contract were copied: root background,
dots, status/navigation, trash, every positional `backN`, `dock_back`,
`brick_up_shadow` and `brick_up_overlay`. Preview/edit/open-app/lock assets stay
in the decompile products.

| Display  | Theme id                     | Source APK                                                | Folder backdrop selected by ThemeManager | Closed-folder family |
| -------- | ---------------------------- | --------------------------------------------------------- | ---------------------------------------- | -------------------- |
| 湖绿     | `smartisan_theme_lake`       | `com.smartisanos.launcher.theme.lake_1.0.apk`             | `wallpaper_preview_lake`                 | Light                |
| 深灰     | `smartisan_theme_dark_gray`  | `com.smartisanos.launcher.theme.darkgray_1.0.apk`         | `wallpaper_preview_dark_gray`            | Dark                 |
| 深蓝     | `smartisan_theme_deep_blue`  | `com.smartisanos.launcher.theme.deepblue_1.0.apk`         | `wallpaper_preview_deep_blue`            | Dark                 |
| 浅金     | `smartisan_theme_light_gold` | `com.smartisanos.launcher.theme.lightgold_6.0.1.apk`      | `wallpaper_light_gold`                   | Light                |
| 酒红     | `smartisan_theme_wine_red`   | `com.smartisanos.launcher.theme.winered_6.0.1.apk`        | `wallpaper_preview_wine_red`             | Dark                 |
| 蓝绿     | `smartisan_theme_blue_green` | `com.smartisanos.launcher.theme.bluegreen_1.0.apk`        | `wallpaper_preview_blue_green`           | Dark                 |
| 靛蓝     | `smartisan_theme_indigo`     | `com.smartisanos.launcher.theme.indigo_1.0.apk`           | `wallpaper_preview_indigo`               | Dark                 |
| 皮革     | `smartisan_theme_leather`    | `com.smartisanos.launcher.theme.leather_1.0.apk`          | `wallpaper_preview_mocha`                | Dark                 |
| 胡桃木   | `smartisan_theme_dark_wood`  | `com.smartisanos.launcher.theme.darkwood_1.0.apk`         | `wallpaper_preview_dark_wood`            | Dark                 |
| 桦木     | `smartisan_theme_light_wood` | `com.smartisanos.launcher.theme.lightwood_1.0.apk`        | `wallpaper_preview_light_wood`           | Light                |
| 灰岩     | `smartisan_theme_strip`      | `com.smartisanos.launcher.theme.strip_1.0.apk`            | `wallpaper_preview_rock`                 | Dark                 |
| 红色     | `smartisan_theme_red`        | `com.smartisanos.launcher.theme.red_1.0.apk`              | `wallpaper_preview_2`                    | Light                |
| 橙色     | `smartisan_theme_orange`     | `com.smartisanos.launcher.theme.orange_1.0.apk`           | `wallpaper_preview_3`                    | Dark                 |
| 黄色     | `smartisan_theme_yellow`     | `com.smartisanos.launcher.theme.yellow_1.0.apk`           | `wallpaper_preview_4`                    | Light                |
| 绿色     | `smartisan_theme_green`      | `com.smartisanos.launcher.theme.green_1.0.apk`            | `wallpaper_preview_5`                    | Light                |
| 青色     | `smartisan_theme_cyan`       | `com.smartisanos.launcher.theme.cyan_1.0.apk`             | `wallpaper_preview_6`                    | Light                |
| 蓝色     | `smartisan_theme_blue`       | `com.smartisanos.launcher.theme.blue_1.0.apk`             | `wallpaper_preview_7`                    | Dark                 |
| 紫色     | `smartisan_theme_purple`     | `com.smartisanos.launcher.theme.purple_1.0.apk`           | `wallpaper_preview_8`                    | Dark                 |
| 褐色     | `smartisan_theme_clay`       | `com.smartisanos.launcher.theme.clay_1.0.apk`             | `wallpaper_preview_clay`                 | Dark                 |
| 浅灰     | `smartisan_theme_fibre`      | `com.smartisanos.launcher.theme.fibre_1.0.apk`            | `wallpaper_preview_fibre`                | Light                |
| 遠州鼠   | `LiteraryWhite`              | `com.smartisanos.launcher.theme.LiteraryWhite_6.0.1.apk`  | `wallpaper_preview_literary_white`       | Light                |
| 落栗     | `LiteraryBrown`              | `com.smartisanos.launcher.theme.LiteraryBrown_6.0.1.apk`  | `wallpaper_preview_literary_brown`       | Dark                 |
| 蘇芳     | `LiteraryRed`                | `com.smartisanos.launcher.theme.LiteraryRed_6.0.1.apk`    | `wallpaper_preview_literary_red`         | Dark                 |
| 石竹     | `LiteraryPink`               | `com.smartisanos.launcher.theme.LiteraryPink_6.0.1.apk`   | `wallpaper_preview_literary_pink`        | Light                |
| 枯草     | `LiteraryYellow`             | `com.smartisanos.launcher.theme.LiteraryYellow_6.0.1.apk` | `wallpaper_preview_literary_yellow`      | Light                |
| 柳煤竹茶 | `LiteraryGreen`              | `com.smartisanos.launcher.theme.LiteraryGreen_6.0.1.apk`  | `wallpaper_preview_literary_green`       | Dark                 |
| 錆青磁   | `LiteraryCyan`               | `com.smartisanos.launcher.theme.LiteraryCyan_6.0.1.apk`   | `wallpaper_preview_literary_cyan`        | Light                |
| 鳩羽紫   | `LiteraryPurple`             | `com.smartisanos.launcher.theme.LiteraryPurple_6.0.1.apk` | `wallpaper_preview_literary_purple`      | Dark                 |

Their colors, text paints, icon-family flags and unlock arrays are copied from
each package's recovered resource values and remain explicit in its `index.ts`.
Clay deliberately keeps its `def_apps_text_color=#fff8f2ee` Cell label distinct
from the white `page_title_text_color=#ffffffff` used by the folder title.
The packages declare Cell/Dock unlock arrays only for 9 and 16;
`Constants.initThemeRes()` therefore leaves the Launcher's white defaults for
12 and 20. Leather, Dark Wood and Clay additionally distinguish their explicit
Cell color from Dock; Fibre likewise has a distinct Dock value. The shared
helper accepts both instead of flattening them. The five recovered page-effect
branches explicitly group Green, Cyan, Light Wood and Yellow on the
`0.55/0.8/0.8/0.65/0.55` background-tone tuple; every other registered
material theme uses the ordinary `0.5/0.7/0.7/0.6/0.5` tuple. These are source
rules, not Web visual tuning.

The source packages also contain assets outside the current runtime contract.
Fibre's `page_cover_fg`, Literary Brown's mode-local status bars and Yellow's
lock-animation family have no recovered consumer in the currently implemented
phone scene, so they remain beside their APK decompile outputs rather than
being copied into the Web bundle. Their omission is explicit scope, not a
fallback or a synthesized replacement.

### `smartisan_theme_aero`

This is the original “毛玻璃” package:

- theme id: `smartisan_theme_aero`
- package: `com.smartisanos.launcher.theme.aero`
- APK: `LauncherSmartisanThemeAero.apk`
- local decompile outputs beside the APK:
  `LauncherSmartisanThemeAero-jadx` and `LauncherSmartisanThemeAero-apktool`

The complete `/9`, `/12`, `/16` and `/20` brick/Dock foreground families and
global dots/system/trash surfaces are copied from
`assets/Textures/1080p` without Web-side color adjustment. The current
wallpaper input is the user-selected
`apps/wallpapers/drawable-xxhdpi/smartisan_lockscreen_11.jpg`; it is referenced in place
rather than duplicated inside the theme pack.
Launcher `b0/b.java b(Bitmap)` and `a(theme.c, Bitmap)` center-crop that
1080×1705 input to the 1080×2340 runtime aspect ratio before scaling; the Web
backdrop uses the same crop rule and does not stretch the JPEG non-uniformly.

Main Launcher `theme.d` classifies Aero as Gaussian but not transparent.
`MainView.a(String,String)` creates `t_blur_background` at one sixth of the
1080×2340 window size with radius 20, while `GaussianBlurEffectMaterial` runs
three horizontal/vertical pass pairs. Its generated shader uses a normalized
41-tap kernel with `sigma=20/3`; the first pair keeps the full-window texel
offset while the following pairs use the 180×390 target texel size. The Web
renderer ports that sequence directly instead of approximating it with Pixi's
shorter stock blur kernel. This is an algebraically equivalent port of
`smengine/o0/g.java MaterialDef.a(int)`: JavaScript double precision is used to
emit the GLSL constants where the original generator used Java float, so the
formula and pass topology are source-exact but the decimal strings are not
claimed to be bit-for-bit identical. `b0/b.java a(Bitmap,float[])` darkens the
unblurred wallpaper outside surfaces with
`b0/b.java a(Bitmap,int[])` first downsamples both cropped dimensions to one
fifth without filtering, then calculates perceived brightness as
`0.21R + 0.72G + 0.07B`. The result drives
`min(0.55, (1-averageBrightness/256)^2*0.4 + 0.18)`. Cells, vacancies, Dock and
system bars place their package foreground over a screen-aligned sample of the
shared blurred texture. The opened folder references the same full-window blur.
If browser security or platform support prevents reading the wallpaper pixels,
scene construction fails; it never substitutes a guessed brightness and thereby
changes the source formula.

Aero's mode directories also supply `brick_up_shadow.png` and
`brick_up_overlay.png`, but the runtime renderer does not treat file presence as
proof of use. `CellOnPage.draw()` keeps `CellRect[16]` for normal-phone Aero and
explicitly guards `CellRect[18]` with `!Constants.sIsGaussianTheme`; the resolved
Aero contract therefore imports the shadow only and deliberately omits overlay.

The package's `gaussian.png` is deliberately not imported: no Launcher call
site references that filename, and runtime blur is produced by the material
pipeline above. It is not a precomputed replacement for `t_blur_background`.

The projective Web path has one explicitly non-ROM tuning value:
`PerspectiveMesh` uses a 12×12 subdivision grid. SMEngine submits a perspective
plane and relies on GPU interpolation; Pixi's CPU-projected mesh needs finite
subdivision to approximate that continuous surface. This value controls only
approximation precision. Camera geometry, page poses, lighting constants,
surface masks and compositing formulas remain source-backed, and the subdivision
is not exposed as a visual option.

### `smartisan_theme_mist`

This is the original “白雾” package:

- theme id: `smartisan_theme_mist`
- package: `com.smartisanos.launcher.theme.mist`
- APK: `smartisan_launcher_themes/com.smartisanos.launcher.theme.mist_1.0.apk`
- local outputs beside the APK:
  `com.smartisanos.launcher.theme.mist_1.0-jadx` and
  `com.smartisanos.launcher.theme.mist_1.0-apktool`

This package belongs to an older phone contract. Smartisan Launcher 3.7.5 lists
Mist in `Constants.GAUSSIAN_THEME_ID`, while 8.5.3 no longer registers it and
rejects packages missing `back12` and `back20`. The Web catalog therefore keeps
Mist as its own material-theme package and records the modern-grid adaptation
inside that package; it does not add an id check to any renderer.

The reachable legacy path uses the same radius-20, one-sixth-size, three-pair
Gaussian surface and the same `diffuse + blur × (1-diffuse.a)` screen-space
composition as Aero. Two material details differ. First,
`MainView.setBackgroundMaskColor()` adds the adaptive black mask only for Aero,
so Mist's scene output remains untoned. Second,
`PageWithRenderTarget.showOrHideGaussianBatchBackground()` explicitly removes
the auxiliary batch background for Mist, so its Cell foregrounds use `exact`
coverage rather than Aero's four-pixel expansion. Dock, status, navigation and
the opened-folder backdrop sample the same shared surface. The package's
`gaussian.png` is not copied: no recovered runtime call site consumes it.

The old runtime obtains the current lock-screen wallpaper before creating that
surface. `Utils.adjustLockscreenWallpaper()` first center-crops a mismatched
bitmap to the runtime window ratio, then scales it over the complete window. A
browser cannot read Android WallpaperManager, so the package's own 1080×1920
`background.png` is the documented default substitute and passes through that
same center-cover mapping. This is a source-backed fallback asset, not a claim
that the package bitmap replaced the user's wallpaper on Android.

Only `/9` and `/16` exist in the APK. The current Aero package exposes the
Launcher's later compatibility topology, which this pack follows explicitly:

- MODE_12 uses MODE_9 `back1..9`, then repeats `back7..9`; its Dock is the exact
  top 1080×420 crop of the 1080×461 MODE_9 Dock.
- MODE_20 uses MODE_16 `back1..16`, then repeats `back13..16`; its Dock and
  374×508 lifted shadow reuse MODE_16.
- MODE_12 has no source shadow. The compatibility asset resamples Mist's
  468×598 MODE_9 shadow onto the 468×564 canvas used by the later MODE_12
  contract. It is deliberately labelled a Web adaptation rather than an
  original Mist file.

Mist predates the gesture-navigation foreground. The 1080×95 navigation file
is therefore a documented compatibility derivative made by vertically
mirroring and resizing the package's 1080×79 status material; the real SystemUI
controls remain outside this project. Every other imported global and mode file
is byte-for-byte from the Mist APK. The Gaussian branch uses
`brick_up_shadow.png` but omits the package's dormant `brick_up_overlay.png`,
matching `CellOnPage`'s `!sIsGaussianTheme` guard.

`icon_light_shadow=true` selects the Launcher's Light icon family; the package
does not override the neutral blend scalar. Its labels and title use
`#66000000`, transparent radius-1/dx-0/dy-3 shadows, bold application labels and
the phone title's forced normal weight. Unlock resources specify black-to-white
background modulation, white 9/16 Cell and Dock channels, white fallback for
missing 12/20 arrays, and `[0,0,0,16]` percent for the unlock-only Cell shadow.

### `smartisan_theme_trans`

This is the original “透明” appearance package:

- runtime appearance id: `smartisan_theme_trans`
- package: `com.smartisanos.launcher.theme.trans`
- APK: `LauncherSmartisanThemeTrans.apk`
- local decompile outputs beside the APK:
  `LauncherSmartisanThemeTrans-jadx` and
  `LauncherSmartisanThemeTrans-apktool`

The package's compiled `theme_id` string incorrectly identifies Aero. The main
Launcher `ThemeManager` is authoritative: its Gaussian list `f` contains Aero,
Trans and Glime, while its transparent list `g` contains Trans and Glime.
Therefore `material | transparent` is a category choice rather than a theme
choice. Tweakpane keeps a theme selector active inside either category; the
transparent selector contains Trans and the implemented small-screen Glime
adaptation. `theme.d` sets
`Constants.isTransparentTheme`, and `data/k.java` then forces
`SCROLL_ANIMATION_TYPE=0`, so alternate desktop page effects remain disabled
while either transparent-category theme is active. The material theme and page
effect selections are preserved for a later switch back.

All `/9`, `/12`, `/16` and `/20` positional `backN.png` files and each
`dock_back.png` are copied byte-for-byte from the Trans apktool output. The root
dots, navigation surface and trash pair are likewise exact. The mode families
are complete, so `sourceMode` never falls back. Closed-folder previews remain
Launcher-owned shared resources; Trans selects both 2×2 and 3×3 files from
their transparent variant.

The ROM does not expose a page-brick switch. This replica does because two
different source artifacts conflict: the theme chooser's static `preview_*.jpg`
shows the package `backN.png` boundaries, while the reference handset and the
runtime Cell resolver produce clear page slots. Tweakpane's “显示页面砖块纹理” is
therefore a source-comparison branch, not a recovered Smartisan setting. It
defaults off to the source-confirmed runtime-clear behavior; turning it on
selects the preview-aligned textured reconstruction. Wallpaper-wide blur also
defaults off, matching the current reference handset setting. The factory
resolves each choice as one complete Cell presentation contract, so resources,
detached-brick ownership, press feedback and cross-row sorting cannot form the
previous accidental hybrid.

The current wallpaper input is the user-selected
`apps/wallpapers/drawable-xxhdpi/smartisan_lockscreen_11.jpg`, referenced in
place. `b0/b.a(theme, bitmap)` returns the complete WallpaperManager bitmap for
transparent mode instead of Aero's center crop; the background mesh maps that
complete image over the 1080×2340 window. Trans itself has no mandatory Gaussian
material: steady-state Cell paths `view/j0/h.J0()` and `m(boolean)` select
`background.png` directly, NavigationBar `view/x.c()` does the same, and
transparent Dock `view/h.d()` simply alpha-blends its package foreground over
that scene rather than sampling Aero's fixed blurred input.

`original_launcher_wallpaper_blur_on` is a separate Settings Global switch named
“桌面壁纸模糊效果”. `MainView.a(String,String)` can build a one-sixth-size,
radius-10, three-pair Gaussian output, and its completion callbacks replace the
shared `background.png` alias only when that switch and transparent mode are both
active. The first pair uses full-window texel steps and later pairs use the
180×390 target; its 21-tap kernel has the recovered `sigma=10/3`. When the switch
is off, scene, screen-space Cell/Dock/navigation samples and the opened-folder
backdrop all keep the raw mapped wallpaper and no Gaussian output is needed by
the Web renderer. Android's database fallback for this independent switch is 1,
but the user's reference handset has it disabled, so the non-persistent Web
control defaults to off. Package placeholder `background.png` and `gaussian.png`
are not runtime substitutes and are deliberately not imported.

`Constants.initGaussianDarkLight()` analyzes the complete original wallpaper,
its first 90px and its last 144px independently. Each input is reduced to one
fifth in both dimensions without filtering, then uses
`0.21R + 0.72G + 0.07B`; values below `0.6×256` are considered dark. The complete
image selects normal white `#ccffffff` labels with `#4c000000` shadow or light
`#9e000000` labels with a transparent shadow. Both variants use the package's
bold flag and the original `(dx=0, dy=3, radius=1)` geometry. Top/bottom results
select Android SystemUI icon contrast. Real status/navigation icons are outside
this replica, so those two results are retained only as diagnostic canvas data.
The analyzer calculates average RGB as an intermediate value, but the Launcher
does not propagate its hue into text paint: this is a two-variant luminance
decision, not continuous wallpaper-color extraction.

Trans uses exact Cell, Dock and navigation backdrop geometry. The 4px
`BatchBackground` expansion belongs only to normal-phone Aero pages and must not
leak into either Trans reproduction branch. The two branches are:

- **Clear (original runtime):** `Cell` initially receives positional
  `backN.png`, but `CellGaussianPart.b(int)` returns Launcher-owned `trans.png`
  when the Cell belongs to the active transparent page and `Cell.b(String,int)`
  substitutes it. The Trans package does not own that filename; the normal
  Launcher asset fallback resolves `Textures/1080p/trans.png`. The recovered
  5×5 RGBA bitmap is entirely `(0,0,0,0)`, so the steady page has neither fill
  nor border regardless of the independent wallpaper-blur setting. On detach,
  `CellGaussianPart.a(true, …)` hides `CellRect[10]`; the PageView/vacancy layer
  retains the (clear) slot surface and the moving Cell carries content only.
  Press feedback scales the icon to 0.99 immediately, waits for the original
  50ms event, then modulates icon and label to 0.7. Release restores content over
  100ms with interpolator 14 (Cubic.Out). Cross-row motion shrinks from 1 to
  0.001 over frames 0→13.333333, holds through frame 26.666666, and restores by
  frame 40 without the textured/non-transparent branch's 0.7 tint. It resolves
  no `cellLift`, so neither package shadow nor overlay is allocated.
- **Textured (preview-aligned reconstruction):** the resolver deliberately keeps
  the package positional `backN.png` over the transparent theme's resolved
  `background.png`. The package foreground contains the preview's thin boundary;
  the Web renderer does not synthesize an outline. Once retained, the brick uses
  the complete textured Cell presentation instead of transparent presentation:
  it follows the Cell through drag and passive sorting, press uses
  `CellRect[22]`'s black 0.1-alpha shade, and cross-row motion reaches scale 0.88
  with color multiplier 0.7 before restoring. Because Trans is also classified
  as Gaussian, the coherent non-transparent Cell branch enables the original
  local long-press post-effect: before the dragged Cell is drawn, its backdrop
  samples the already rendered lower desktop (bricks, icons, labels, Dock and
  system surfaces) and applies the mode-specific Gaussian. The dragged Cell
  itself lives outside that capture, so it cannot feed back into its own blur.
  The normal screen-space input remains in place while one exact-size local
  layer crossfades above it; the package `backN.png` foreground remains above
  both inputs. At the user's request, this comparison branch also resolves the
  package's mode-local `brick_up_shadow.png` with that bitmap's authored frame,
  so its lifted brick and stationary brick remain one coherent textured
  presentation. In particular, MODE_12's 468×564 canvas has a 360×420 clear
  Cell opening; applying the clear runtime's 468×544/360×400 `_trans` tuple
  enlarges the opening and visibly separates the bottom shadow from the retained
  brick. The other authored image/opening tuples are 468×624/360×480,
  374×508/270×366 and 376×494/270×346 for modes 9/16/20. It still omits
  `brick_up_overlay.png`: Trans remains
  Gaussian, and original `CellOnPage.draw()` gates CellRect[18] behind
  `!Constants.sIsGaussianTheme`.

Both branches keep the original `PageView.draw()` ordering: one shared brick
layer is rendered before one shared content layer, so moving page bricks remain
below all icons and labels instead of interleaving with Cell content. Passive
row/page-wrap items detach only when their individual 20/40ms stagger delay has
elapsed because `MultiPageAnimation` attaches `AnimationController.q`, whose
start callback calls `Cell.q(false)` and whose finish callback restores
`Cell.q(true)`. Runtime PageView ownership is therefore a per-frame motion
sample, not a static property assigned when a run is created. Inline displaced
Cells have no such callback and keep their full batched brick while moving.

On the reference Smartisan R2 (`kona`, hardware family DARWIN), the original
hardware-adaptation branch leaves the transparent status surface to Android
SystemUI. The Web layout still reserves the recovered 120px status region, but
does not load or draw the package `status_bar.png`. It does draw the exact
`navigation_bar.png` over the active 90px navigation inset; the real navigation
buttons remain outside scope.

### `smartisan_theme_glime`

This is the original “半明冰” package adapted to the replica's existing phone
desktop:

- runtime appearance id: `smartisan_theme_glime`
- package: `com.smartisanos.launcher.theme.glime`
- APK: `LauncherSmartisanThemeGlime.apk`
- local decompile outputs beside the APK: `LauncherSmartisanThemeGlime-jadx`
  and `LauncherSmartisanThemeGlime-apktool`

The adaptation boundary is explicit. In this ROM, `ThemeManager.d()` returns
Glime whenever `ENABLE_LARGE_SCREEN_MODE` is true, and `ThemeManager.g()` then
registers only Glime. `PageView.h()` creates `page_bg.png` only in that large
screen mode, while the Cell material also bypasses the normal phone two-texture
path. Those page cards, multi-page overview geometry, page masks, headers,
editing controls and large-screen interaction are not portable theme styling
and are not present in this phone implementation.

The package also contains complete `/9`, `/12`, `/16` and `/20` positional
`backN.png` plus `dock_back.png` families. They are valid package resources but
not proof of a reachable Glime phone runtime: all five Glime static previews are
byte-identical to Trans, and the current large-screen Cell resolver bypasses
`backN`. The replica therefore treats those bricks as a clearly labelled dormant
phone reconstruction. When enabled, each Web phone mode uses its exact matching
family with no source fallback. The package-owned dots, navigation foreground,
trash pair, open bookcase/cover, and both transparent closed-folder previews
(`folder_2_2.png`/`folder_3_3.png`) for 12/20 are copied unchanged. Legacy
folder modes map 9→12 and 16→20 because the
package contains no other closed-folder sizes. The four `dock_back.png` files
are byte-identical 386×10 strips: every row is identical, columns 0–381 are
white alpha 8, columns 382–383 are white alpha 23, and columns 384–385 are black
alpha 31. Thus the source contains only a right-side separator, not a complete
bottom-Dock frame. The original reachable large-screen `MainView` creates this
surface and immediately hides it; there is no reachable Glime phone placement
to recover. For this requested small-screen adaptation only, the contract
rotates the exact foreground counter-clockwise by 90°, mapping that right edge
to the phone Dock's top edge while leaving its screen-space backdrop and Dock
geometry unchanged. This is an explicit manual adaptation, not an original
visual parameter.

Glime's 1536×1962 bookcase and
5×5 cover belong to its reachable large-screen resource family, but the user
explicitly keeps them for this small-screen adaptation. They are normalized into
the standard 1080×1356 phone geometry and then use the Glime-only
`openTextureScale=0.89`; the phone children, title, dots, clip and transition
roots are not scaled. The initial 0.89 is the limiting-height match between the
normalized Glime Alpha bounds (about 1042×1310) and the Launcher phone bookcase
bounds (938×1167): `1167 / 1310 ≈ 0.89`.

The opened child scissor is adapted separately; reusing the phone bookcase
`110/642` frame would clip this rounded panel before its visible side edges.
In the only reachable Glime path, landscape MODE_9 `FolderPage.J0()` computes
its horizontal inset as `10dp page margin - 10dp scissor expansion = 0`, so the
original large-screen scissor reaches the complete 464dp geometry. That geometry
cannot be copied literally into the phone composition: the exact 1536×1962
package PNG has nonzero Alpha only at `x=27…1508`, leaving 27 fully transparent
pixels on both sides. A user screenshot confirmed that using the geometry edge
lets horizontally paging children appear outside the rounded panel. The
explicit small-screen adaptation therefore uses `left=right=27/1536`.

The three original folder rows are `3 × 184dp = 552dp` high and bottom-aligned
inside the 614dp panel, giving `top=(614-552)/614` and `bottom=0`. These values
define only the stable child scissor after the existing 0.89 texture scale.
Cell centers, page stride, gesture parameters and transition geometry retain
the established phone implementation.

Stable inside/outside input has a separate top edge. The original code exposes
the current `FolderPage` from `FolderPageView.getAllViewCanBeTouched()`, while
`FolderPage.J0()` stores its `C` rectangle as render scissor state; those are not
the same property. After the user found both phone compositions too inset at the
top, the assets were measured directly at their horizontal centers. The shared
1080×1356 bookcase starts at nonzero-Alpha row 125, while Glime's 1536×1962
panel starts at row 27. The theme contract records these as `125/1356` and
Glime-specific `27/1962` `openInputTopInset` values. They only expand the input
top; rendering, left/right and bottom bounds remain unchanged. This is a
user-verified Web input adaptation, not an original XML visual parameter.

Glime stays in the transparent category and therefore consumes the common
runtime WallpaperManager contract: the complete wallpaper is mapped over the
window, `background.png` aliases that scene, and the independent
`original_launcher_wallpaper_blur_on` switch may replace it with the existing
radius-10 output. Package placeholders `background.png`/`gaussian.png` are not
imported. `Constants.initLargeScreenMode()` forces
`Constants.isTransWallpaperBlur=true`, so this small-screen adaptation defaults
the shared blur option on; the option remains available because the user's
8.5.3 large-screen background appears nearly solid while 7.2 visibly shows the
blur. The large-screen `page_bg.png` is never a hidden underlay here.

The page-brick option also follows reachable code rather than the copied
previews. `CellGaussianPart.b(int)` checks `ENABLE_LARGE_SCREEN_MODE` first and
returns Launcher-owned transparent `trans.png`; consequently Glime defaults to
clear page slots. Turning the option on deliberately uses the dormant Glime
`backN` resources as exact-coverage screen-space foregrounds over the runtime
surface. The same branch resolves Glime's mode-local `brick_up_shadow.png` with
the package-authored shadow/back frame instead of the reachable phone XML
family. The exact image/content pairs are 468×598/360×460,
348×450/312×414, and 374×508/270×366 for modes 9, 12, and 16/20. Alpha-boundary
inspection confirms each shadow's transparent opening matches its paired
`backN` canvas; MODE_12 therefore has only 18px authored margins and must not be
expanded with the generic 468×544/360×400 transparent-phone ratio. This is an
explicit small-screen adaptation because original large-screen Glime renders
neither dormant surface. Clear resolves no lift asset. Overlay remains absent
because this adaptation still uses the Gaussian phone protocol. Dock remains
Glime-owned in either branch and receives the documented
manual quarter-turn in both. Trans and Glime use the same two complete Cell
protocols, but their Tweakpane values are remembered independently.

There is no reachable original “Glime + phone” interaction branch to copy
literally. The clear default therefore takes the complete transparent Cell
protocol: PageView owns the transparent slot, the detached item carries content
only, press feedback tints content to 0.7, and cross-row motion uses the
transparent collapse timeline. The optional textured reconstruction takes the
complete phone Gaussian protocol: the brick follows a detached Cell, uses the
normal Cell shade and textured stagger presentation, and its drag surface uses
the phone `CellGaussianPart` local-scene capture. This is an adaptation of
original phone algorithms and original Glime files, not a claim that the current
ROM executed the textured combination. Selecting surfaces and interaction in
one shared factory protocol prevents the earlier invalid hybrid.

Glime normal and `_light` text resources are intentionally identical: Cell,
folder-child and folder-title colors are `#ccffffff`, and their shadow colors
are fully transparent with the recovered `(radius=1, dx=0, dy=3)` geometry.
The application and folder-child roles use the package's bold flag; the explicit
phone adaptation uses the phone title paint's normal weight rather than the
only reachable large-screen branch's bold title. Unlock arrays specify
background 0→100 and all-white Cell/Dock
channels for 9/16; 12/20 use the Launcher's white fallback. Text therefore
ignores wallpaper tone, while the separate unlock inner-shadow array still
selects normal Alpha 0.38 or `_light` Alpha 0.16. The phone
adaptation follows the reference R2/DARWIN transparent status ownership and
therefore reserves the 120px region without creating a Launcher status surface;
the exact Glime navigation foreground still covers the 90px navigation space.

### `shared`

The original theme metadata class (`com.smartisanos.launcher.theme.c`) and
manager (`theme.d`) switch theme-package resources as one AssetManager, while
folder bookcases and page-transition textures remain owned by the main Launcher
APK. The Web structure preserves that boundary:

- `folder/`: mode-independent open bookcase/cover plus closed previews grouped
  under `mode/12` and `mode/20`. The ROM has no closed `/9` or `/16`; the resolver
  explicitly maps those legacy modes to the matching column family.
- `cell/trans.png`: Launcher-owned 5×5 fully transparent fallback selected by
  `CellGaussianPart.b(int)` for the active transparent page. It is not supplied
  by the Trans theme APK.
- `page-motion/`: rotate-icon, rotate-page and louver shadow atlases plus the
  shared top/bottom edge shadows.
- `animation/unlock{9,12,16,20}.xml`: verbatim source timelines parsed at runtime
  by `animation/unlock.ts`, including Cell, batch shadow, status/navigation,
  Dock and background tracks; no hand-copied timing table remains.

### Application-flip surface composition

`ResourceValue.path(ICON_SHOOTER_EDGE_ICON)` resolves
`Textures/1080p/flip_anim_side.png` through the active theme AssetManager.
Consequently every non-Gaussian material theme owns its own 18×72 side strip;
the near-black main-APK strip belongs only to Classic Black. Gaussian themes
take the other `drawSide()` branch and provide four live 18px edge samples from
their screen-space surface output. Both alternatives are explicit in
`LauncherThemeAssets.appLaunch.side` rather than inferred from a theme id.

The Java capture contract also confirms that the Gaussian branch really owns
left, top, right and bottom strips, so the Web prism must not remove its top or
bottom faces to hide an endpoint seam. The ROM exposes `sCubeNear=+40` and
`sCubeFar=-40`, but the proprietary `LayerSTAIconCell` clipping/rasterization
that assembles those planes is stripped. Original-video observation shows that
an off-axis Cell has no already-extruded side while either principal surface is
face-on. The Web geometry therefore treats ±40 as maximum planes: it keeps the
currently visible Cell/application plane fixed, unfolds the hidden plane by
`abs(sin(rotationY))`, reaches the complete 80-unit prism at 90 degrees, and
collapses onto the other principal plane at 180 degrees. This uses no material
alpha and no hand-tuned time threshold while preserving the recovered front and
back trajectories exactly.

The 3.7.5 source contains an alpha track, but it is a compositor value rather
than a per-material instruction. `SmartisanFlipAnimation.initAnimation()`
creates a local Cubic.InOut track from 1 to 0 and
`FlipDecor.prepareSurfaceLocked()` writes it once to the complete proprietary
`STAIconCellSurface`. The transformed application windows and dim plane are
separate WindowManager surfaces. The vendor `LayerSTAIconCell` implementation
is stripped from SurfaceFlinger, so Java does not expose the final overlap and
rasterization details; original-video observation nevertheless shows no
visible front/side material fade.

The Web adapter co-renders the captured Cell front and the white application
back in one physical prism, unlike Android's overlapping SurfaceControls.
Applying the recovered composite alpha separately to front, four sides and
the background patch exposed a fade and dark seams that are absent from the
reference. The prism's six material faces therefore retain their texture
opacity. The sole absolute `1 - Cubic.InOut(progress)` handoff remains only on
the Launcher-matching `shadowRect` compensation patch, while the dim remains
the independent `Cubic.InOut(progress)` plane. This is an equivalent Web
composition for the current combined prism, not a claim that the stripped
vendor shader omitted `SurfaceControl.setAlpha()`.

The absolute handoff is still required by the user-requested unlimited
redirection. A fresh original exit initializes another local 1-to-0 track,
whereas `setReverse()` only rewinds one existing timeline and rejects a second
reversal. One reversible Web progress must instead produce one appearance;
closing and every later reversal therefore retrace the same compensation and
dim values without introducing a direction-specific fade program.

Android composes the Launcher window, dim plane, captured Cell and application
windows as distinct surfaces. Pixi would otherwise draw the live source Cell
and its captured texture in one tree. The Web adapter therefore transfers the
exact source Cell's two render roots to the captured surface after capture and
keeps them suppressed throughout opening, the stable app state, closing and
all reversals. Only the progress-0 terminal hand-off restores their exact prior
visibility. This is a compositor-ownership translation, not a new opacity
curve; it prevents a second stationary Cell from showing through and preserves
already-hidden transparent brick roots.

Pixi render groups cache mesh and texture bindings across frames. The launch
renderer consequently owns one stable six-face `MeshGeometry`, one multi-
texture shader and a stable set of Cell/side/background capture RenderTextures
for its entire Scene lifetime. All faces are submitted in one draw with their recovered per-vertex
clip depth and homogeneous W, preserving perspective-correct interpolation,
plus depth writes and GPU back-face culling. A session resizes and
overwrites the texture but does not destroy it; destroying per-session GPU
objects left cached null bindings and made a second launch fail. Session end
only hides the prism and releases its logical source. During the user-requested
closing-input extension, paging may move the source while the affine Cell tree
is hidden by a projective page backend. The Scene therefore retains the exact
total `PageMotionFrame` it presented: whole-page effects project the Cell's
local region through the page pose, per-slot effects project that slot pose,
and a source no longer emitted as a visible face continues along its logical
off-screen page offset. The return target never reads the stale hidden affine
transform; targets outside the viewport remain valid after the initial capture.

### Original availability and input lock

The 3.7.5 Launcher also does not offer the flip for applications launched from
an open folder. `MainView.getPageView()` resolves the active `FolderPageView`,
and `IconCellShoter.verifyEnv()` rejects that exact type before creating an
`IconCellShotInfo`. This is reinforced by
`MainView.showCellClickShadow()`: `ItemInfo.isInFolder()` receives only the
in-folder icon press feedback and invokes the activity-launch callback
immediately, without creating the open-app shadow rectangle. The Web replica
therefore hands the HTML slot directly to the stable application endpoint for
a folder child. It must not hide the child, capture the folder surface, or wait
for the configurable 300ms flip duration; returning directly restores the
still-open folder.

The 3.7.5 Launcher does not offer the flip under a transparent theme.
`IconCellShoter.verifyEnv()` returns false whenever
`Constants.isTransparentTheme` is true, before a Cell shot is requested. This
check does not inspect wallpaper blur, package preview bricks, or a textured
comparison branch: both transparent packages are gated as one category. The
current Web replica deliberately leaves the flip available while those theme
comparison controls are being evaluated; that is not evidence of an original
“transparent + textured” flip path.

The original also calls `InputManager.lockTouchAndHardKey()` for the transition,
so it does not permit page gestures or a second application request while a
fresh close is running. The Web replica intentionally differs at the user's
request: opening and the stable application state still own input exclusively,
but closing allows page gestures and ordinary app taps while suppressing long-
press sorting. The same app reverses the existing run. A different app first
commits the old surface at the desktop terminal, then begins a new single-
surface session; two HTML surfaces and two launch clocks never coexist.

The HTML semantic projection follows that same ownership boundary. Opening and
the stable app endpoint mark the complete Launcher tree inert and aria-hidden,
and the Scene rejects semantic commands. Closing removes that obstruction so
keyboard/assistive paging follows the same intentional Web extension as Canvas;
continuous flip progress is not copied into the semantic model.

Backend application is transactional. A frame becomes controller state only
after the backend accepts it; a newly mounted slot whose first frame fails is
unmounted and unclaimed. At the desktop endpoint the backend first applies the
terminal frame, then unmounts, and only then does the controller publish the
settled desktop/no-surface state. This keeps a failed adapter from leaving a
hidden Launcher with no recoverable application session.

## Asset behavior recovered from the original

- `back1.png` through `back<capacity>.png` are positional, mode-local families.
  Classic Blue `/9` sources are 360×460 and `/12` sources are 360×420. Original
  `CellOnPage` maps the selected bitmap over
  the runtime `LayoutProperty.cell_width × cell_height` mesh. Navigation mode
  stretches the already selected family vertically; it does not change page
  mode or select another texture directory.
- Launcher icons are theme-selected data, not just a shared `iconUrl` Sprite.
  `Constants.setIconType()` maps `icon_light_shadow` to the `dark_icon` or
  `light_icon` database blob and gives transparent themes `transparent_icon`;
  `Constants.getIconBlendColor()` independently resolves the modular color
  scalar. Domain resolution returns both requested and resolved families;
  `ThemeIconRenderer` caches the final result while its ordinary-shadow and Pixi
  blend passes own separate derivation stages. The blend pass detaches each
  transient family texture before returning, so the owner can release that
  intermediate without invalidating the reusable Pixi resource binding. Every
  icon-bearing view consumes that one resolver. A theme must explicitly allow
  `archive-default` or reject a missing family, so fallback remains diagnosed
  source provenance—not evidence that the original families were identical.
- Ordinary family shadows are database preprocessing, not Cell-level effects.
  `data/g.java` always authors a MODE_9 246×246 bitmap around a 192×192 icon,
  placing the icon at `(27,13.5)`. The reference 1080×2340 resources select
  Dark radii/Alpha `9,3 / 0x21,0x29`, inherited Light
  `9,3 / 0x12,0x12`, and Transparent `16,10 / 0x0b,0x0f`.
  For each radius, `data/g.java` first pads the 192px source by that radius,
  then `extractAlpha()` expands it by Skia's finite mask border and returns
  offset `(-border,-border)`. The helper cancels only X with `offsetx=border`;
  it keeps Y at `-border` when writing the same-sized layer. Launcher draws that
  layer at `13.5 + round(sqrt(radius))`; Transparent adds another 2px, making
  the effective shadow-core displacement
  `radius + round(sqrt(radius)) + transparentExtra`. The helper extracts two
  visible NORMAL masks. It clears `glowShape` before the nominal OUTER extract,
  so that bitmap is empty in the shipped implementation and contributes no
  third shadow layer. Launcher multiplies each radius by 1.5 for
  `BlurMaskFilter`; the Web
  Canvas pass converts that legacy radius with Skia's
  `sigma=0.57735×legacyRadius+0.5`, then reconstructs the `PlanGauss` odd/even
  box-pass border before Canvas sampling. Canvas Gaussian sampling is the
  explicit backend adaptation and is not described as byte-identical to
  Android's A8 mask output. Desktop nodes display the complete canvas at 246px
  in 9/12 and 178px in 16/20; opened-folder children use the `_folder` 216px
  override, and closed previews scale the same canvas to their 2×2/3×3 slot
  side.
- `dot_fix.png`, `dot_move.png`, and `dot_shadow.png` are shared by desktop and
  folder pagination. The current Pixi implementation reconstructs
  `dot_mask.png` stencil geometry with `Graphics` and never preloads that PNG;
  older imported packs may retain the unused source file for provenance while
  newer packs omit it.
- Where the Launcher owns `status_bar.png`, it maps that file over Android's
  runtime status-bar height. The reference ROM reports 120 px; the main
  Launcher bitmap is 1080×60, while Classic Blue, Aero, Bamboo, Leaf and Raven
  each provide a 1080×79 package bitmap. Trans and the Glime phone adaptation
  on R2/DARWIN omit this surface.
- Unlock node colors come from Android resource arrays rather than PNG pixels.
  Main-APK Classic Black uses white Cell/Dock modulation and background
  `[10,10,12]→[100,100,100]`. Classic Blue supplies `[70,76,84]` Cell/Dock
  arrays for legacy 9/16 and background `[19,24,32]→[49,54,62]`; its missing
  12/20 Cell/Dock arrays follow `Constants.initThemeRes()` and fall back to
  white. Leaf has the same unlock arrays as Classic Blue. Bamboo supplies
  `[78,86,86]` for 9/16 and `[6,22,25]→[100,100,100]` for the background,
  with the same 12/20 white fallback. Raven uses `[20,20,22]→white` for its
  background and white Cell/Dock channels in every mode. Values are percentages
  and live in the immutable theme token contract.
- `cell_ScreenUnlockShadow_rect` is a separate unlock-only node, not
  `brick_up_shadow.png`, the XML batch-shadow track, or the touch-down shade.
  Its theme RGBA comes from `shadow_init_color_for_unlock_animation`: Classic
  Black `[0,0,2,27]`, Classic Blue/Leaf `[0,5,15,27]`, Bamboo `[0,14,16,32]`,
  Raven `[10,10,11,50]`, and Aero/Trans/Glime `[0,0,0,38]` or `_light`
  `[0,0,0,16]`. `Constants` converts these integer percentages with `×0.01`.
  `view/i0/h.java t()` compares the current Cell Z with its four neighbours and
  sets each UV ramp width to `max(0, neighbourZ-currentZ)/(cell_width×3)`;
  `MaterialDef.g()` combines both axes with `min(nx+ny,1)`. The Web renderer
  ports those formulas directly, shares one program/geometry per scene, draws
  the result after icon content but before labels, and hides it when intro ends.
- `navigation_bar.png` covers the 1080×90 three-button-navigation inset.
  Navigation controls themselves belong to SystemUI and are not recreated.
- Page touch-down feedback is not a theme bitmap. Original `Cell.C(22)` creates
  a black global-color surface at alpha 0.1; render code must not invent a
  pressed-brick texture.
- Lifted-Cell surfaces are distinct theme bitmaps. `Cell.C(16)` loads
  `brick_up_shadow.png`; `Cell.C(18)` loads `brick_up_overlay.png`, and
  `CellOnPage.draw()` draws the latter only when `!Constants.sIsGaussianTheme`.
  `CellHelperUtils.b(Cell)` sizes the shadow from the active runtime Cell using
  `cell_up_shadow_image_width/content_width` and
  `cell_up_shadow_image_height/content_height`, not the PNG's encoded size.
  The recovered standard image/content tuples are 468×676/360×520,
  468×564/360×420, 374×578/270×416 and 374×478/270×346 for modes 9/12/16/20;
  the transparent height pairs are 624/480, 544/400, 624/458 and 624/458.
  Width ratios are unchanged. Those values remain the only path for reachable
  original phone branches. The Web contract's separate `theme-assets` geometry
  source exists only for an explicitly documented adaptation such as the Trans
  textured comparison or dormant Glime, where a retained package shadow encodes
  a different frame. For Glime the opening also equals the `backN` canvas; Trans
  uses the shadow bitmap's nominal transparent opening instead.
  Page long-press uses the original 200ms
  Cubic.Out lift and pointer-up uses the existing 300ms fall. In the Web Cell,
  shadow sits below the normal/transition surface and overlay above it, while
  icon/text stay in the coordinated content root. Both nodes inherit
  `brickRoot` shrinking in Dock/trash; neither is a short-press state.
- `page_scroll_rotate_page.png` shades the original expanded six-vertex fold
  surface; page content lighting is a separate directional-light calculation.
- `PageScrollAnimationRotatePage.A()/u()` selects base tone K per theme and
  applies `K - abs(abs(phase * 2) - 1) * 0.4` directly as a material color
  multiplier. Green, Cyan, Light Wood and Yellow are the four current material
  ids explicitly named by the recovered special branch and use K=0.65; the
  other 32 material themes use K=0.6. The top/bottom edge-shadow sprites remain
  at full material color while this effect is active.
  Their shared bounds follow `PageScrollAnimationGatherIcon.adustBackground()`:
  the 155px top texture starts at the page's top boundary and extends into the
  content, while the 32px bottom texture ends at the page's bottom boundary.
- `page_scroll_rotate_icon.png` is copied byte-for-byte from Smartisan OS 3.7.5
  `LauncherSmartisanNew.apk` at
  `assets/Textures/1080p/page_scroll_rotate_icon.png` (200×249 RGBA; SHA-256
  `e537976c8e0ce8a37c115ac8438a17a6aa962689ced28cd9b897db42bd192838`).
  `PageScrollShadowRotateIcon.createMesh()` divides it across the original
  90-sample Cell silhouette, expands the projected hull by 10% on both axes and
  keeps the shadow plane at `z=-cellWidth`. The four 30px side faces come from
  `PageScrollAnimationRotateIcon.createAssistNode*()`: ordinary material captures
  the stable vacancy-brick page once per effect renderer, while the Gaussian
  branch borrows the declared scene surface with the original
  `30px × cellHeight` screen-space sample. `PageScrollAnimationRotateIcon.u()`
  uses K=0.55 only for the explicitly named green/cyan/light_wood/yellow ids.
  Those four current material themes therefore use K=0.55; the other 32 use
  K=0.5.
- `PageScrollAnimationGatherIcon` is the retired value-5 Cell aggregation
  effect recovered from the same Smartisan OS 3.7.5 Launcher.
  `Page.createCellsInList()` creates a Cell for every physical slot, using
  `cell_empty` when no app is assigned, and `getAllPageCell()` returns that
  complete grid. The effect therefore moves and shades both populated and
  empty-brick Cell captures toward the page center.
  MODE_9 uses the original compact X/Y spacing `0.6666667/0.67391306`,
  Z=`index-8` and modular color `0.6 + index*0.05`; MODE_16 uses
  `0.7037037/0.72677594`, Z=`index-15` and
  `0.625 + index*0.025`. The Web-only MODE_12/MODE_20 extension preserves the
  corresponding three-/four-column family, extends only the row count and
  normalizes the same brightness endpoints over the actual capacity. The
  cosine Cell spread and linear `brick_up_shadow` Alpha both derive from the
  original distance to the half-page point. The shadow uses the selected
  mode's existing `cellLift.shadow` texture and source-backed geometry, but a
  dedicated motion renderer owns its Sprites; it is not ordinary long-press
  lift state. Green, Cyan, Light Wood and Yellow select background K=0.8; the
  other 32 current material themes use the original default K=0.7.
- `page_scroll_louver_v.png` is the phone-horizontal shadow atlas consumed by
  `PageScrollShadowLouver` (`x/v/k.java`); the unused `_h` asset belongs to the
  alternate vertical-page branch. `PageScrollAnimationLouver` (`x/v/f.java`)
  forms each physical Cell slot into a three-face prism: adjacent faces differ
  by 120 degrees and use radius `cellWidth * tan(30deg) / 2`. Its normal-theme
  base tone is K=0.5; only Green, Cyan, Light Wood and Yellow select K=0.55.
  The other 32 current material themes retain 0.5.
- Louver release keeps one Linear.INOUT page pivot and one Back.OUT track per
  physical column. Forward columns use overshoot `[3,2,1,0]`; reverse uses
  `[1,2,3]` in three-column layouts and `[0,1,2,3]` in four-column layouts.
  The shadow renderer follows the original 60 two-degree samples, six-vertex
  vertical hull, `cellWidth * 0.18` expansion, and `z=-cellWidth` shadow plane.
  This atlas shadow is separate from face lighting: `PageScrollAnimationLouver.n()`
  also installs model-space light `(0,0,-1)`, so every visible prism face uses
  the same recovered `TextureBatchWithDirLightMaterial` vertex response as the
  rotate-page surface. No louver-specific strength coefficient is introduced.
  The first/last overscroll pages are `PageScrollAnimationLouver`'s independent
  L/M empty nodes and are render sources only, never logical desktop pages.
- `FolderPageView.Q0()` creates a full-window `gaussianbackground_folder` node.
  For normal themes it displays `Utils.h()`'s resolved 1080×1920 bitmap stretched
  over the runtime window; `FolderPageView.l()` fades it between alpha 0 and 1
  over 250ms with interpolator 14. It is not a persistent translucent black
  overlay.
- Wallpaper-backed page and Dock surfaces are two-texture composites. `CellOnPage`
  (`view/i0/h.java`) and page batching (`view/j0/h.java`) calculate a second UV
  from the current projected screen rectangle, sample `t_blur_background`, and
  place the package foreground over it. `CellGaussianPart.h()` repeats that UV
  update from the Cell's current world translation and size while it belongs to
  the drag node, so dragged cells retain a live backdrop sample as they move.
  For normal-phone Aero pages, `BatchBackground` expands each underlying
  Gaussian quad by 4px in both dimensions; the Web surface Shader keeps that
  explicit coverage while leaving the package foreground at the exact runtime
  Cell size. Trans, Dock and system surfaces remain exact.
  All affine surfaces share one GPU Shader/geometry and compute the secondary
  UV from their final world position, so drag frames do not allocate crop
  textures or update per-Cell UV buffers. Projective Web page capture stores
  foreground content separately and uses a shared slot mask so the final 3D
  mesh can resample the blur in 1080×2340 screen space instead of rotating a
  flattened blur image with the page.
- Long-press Cell blur has a different source and lifetime from those static
  surfaces. `CellGaussianPart.e()` creates node 24 with
  `GaussianBlurEffectMaterial`; when that material has no explicit texture,
  `GaussianBlurEffectMaterial.e()` binds `Constants.sCurrentRenderTarget`.
  `CellGaussianPart.b(true, …)` promotes the dragged Cell to render queue 3,
  so the sampled target already contains the lower desktop (other bricks,
  icons and labels) but not the dragged Cell itself. The Web renderer mirrors
  this with a `baseSceneRoot` capture that excludes drag/trash/folder roots,
  followed by a local Gaussian texture used by only the dragged surface.
- The original does not expose a blur-Alpha interpolation: in
  `CellGaussianPart.f()`, `new a(100)` changes node 24's render state after
  100ms, while landing callback `CellAnimation.q.f()` removes the Gaussian
  node at completion. At the user's request, the Web reconstruction makes
  this handoff continuous. It uses that 100ms cadence and the existing Cell
  release interpolator 14 (Cubic.Out) to crossfade static and live layers from
  the currently sampled value. This is an explicit presentation improvement,
  not a recovered original Alpha track. `LiveDragBackdropController` owns this
  reversible timeline plus attach, pointer-up detach, landing freeze and
  teardown; `LauncherScene` only resolves the current Cell/surface/frame, while
  `LiveDragBackdropRenderer` owns capture and Gaussian GPU resources.
- Release-time slot texture commits affect the positional `backN` diffuse
  foreground, not the independent screen-space `t_blur_background` input.
  Accordingly, the Web Cell owns one complete discriminated `ThemeSurfaceView`;
  opaque texture themes retain the original 300ms old-texture cover as a
  foreground-only `ThemeSurfaceForegroundOverlay`. Aero, Mist and other
  backdrop-composite surfaces instead interpolate the two package foreground
  samples in one `ThemeSurfaceForegroundBlend` draw over the unchanged backdrop.
  The overlay factory accepts only texture surface specs; a composite spec
  cannot recreate the old two-foreground cover through this API.
  This is a Web compositing correction: their translucent, light `backN` PNGs
  would otherwise overlap at the start of the commit and briefly brighten the
  Cell. The original 300ms timing and final positional texture remain unchanged;
  the transition never owns a second backdrop, including during projective
  capture.
- The local target is mode-specific. The original xxhdpi portrait layout XML
  supplies radius 20 and widths 102/102/77/77 for modes 9/12/16/20;
  `CellGaussianPart.e()` truncates
  `blur_width * cell_height / cell_width` for its height. The Gaussian material
  performs three H/V pairs, using 1080×2340 texel offsets for the first pair
  and local-target offsets thereafter. The capture and blur exist only while
  a desktop drag has a visible brick, and all render targets are owned by the
  scene rather than by individual Cells. Capture continues while the live
  layer fades out and stops only when its Alpha reaches zero. If a zero-distance
  landing reattaches the Cell first, the last local texture is frozen so the
  now base-scene-owned Cell cannot feed back into its own capture.

When adding another material theme, copy only original package-owned resources
into its id directory, record the APK/package/source location here, create one
immutable pack module, and register it in `registry.ts`. Transparent-category
packs belong in the `appearance.ts` factory registry and share only the runtime
wallpaper policy from `transparent.ts`; a pack-specific comparison control must
be declared as a factory capability rather than inferred by Tweakpane. Shared
Launcher resources remain in `shared`; interaction and layout code must not
change.

## Asset audit (2026-08-18)

Every file below was compared byte-for-byte with the listed decompile output,
and its selection path was checked against `ResourceValue` (`p.java`) and the
actual renderer call sites:

| Runtime group                                             | Original resolver                                                 | Current source                                                             | Result                                                                                                                                                                                                                                                                      |
| --------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Classic Blue bricks and Dock                              | `p.a(name, true)` after mode selects path                         | theme APK `Textures/1080p/{9,12,16,20}`                                    | Exact for all four modes                                                                                                                                                                                                                                                    |
| Classic Blue background, dots, status/navigation surfaces | `p.a(name)`                                                       | theme APK `Textures/1080p`                                                 | Exact                                                                                                                                                                                                                                                                       |
| Bamboo bricks, Dock and lifted pair                       | `p.a(name, true)` + `Cell.C(16/18)`                               | Bamboo APK `Textures/1080p/{9,12,16,20}`                                   | Exact files for all four modes; standard Launcher lift geometry                                                                                                                                                                                                             |
| Bamboo globals and folder backdrop                        | `p.a(name)` + `ThemeManager.f3022e`/`Utils.h()`                   | Bamboo APK root + Wallpapers `wallpaper_preview_bamboo`                    | Exact package files and mapped wallpaper                                                                                                                                                                                                                                    |
| Bamboo icon presentation                                  | `setIconType()` + `data/g.java` + `getIconBlendColor()`           | raw archive → recovered Light ordinary shadow → `0x9b/256` RenderTexture   | Family selection, geometry, resources and blend exact; browser blur is formula-equivalent, not A8 bit-identical                                                                                                                                                             |
| Grid bricks, Dock and lifted pair                         | `p.a(name, true)` + `Cell.C(16/18)`                               | downloaded Grid APK `Textures/1080p/{9,12,16,20}`                          | Exact package files for all four modes; standard Launcher lift geometry                                                                                                                                                                                                     |
| Grid globals and opened-folder backdrop                   | `p.a(name)` + `ThemeManager.f3022e`/`Utils.h()`                   | Grid APK root + Wallpapers `2160x1080/wallpaper_preview_grid`              | Exact package files and current 1080×2340 resource-qualified wallpaper                                                                                                                                                                                                      |
| Trash and trash shadow                                    | `p.a(name)`                                                       | theme/main APK `Textures/1080p` (identical bytes)                          | Exact                                                                                                                                                                                                                                                                       |
| Black background, dots, system surfaces, trash            | `p.a(name)`                                                       | main APK `Textures/1080p`                                                  | Exact                                                                                                                                                                                                                                                                       |
| Black bricks and Dock                                     | mode-local resolver                                               | main APK `Textures/1080p/{12,20}`                                          | 12/20 exact; 9→12 and 16→20 documented fallback                                                                                                                                                                                                                             |
| Black/Classic Blue lifted shadow and overlay              | `Cell.C(16/18)` + non-Gaussian draw branch                        | owning APK mode directories                                                | Blue exact 9/12/16/20; Black exact 12/20 with documented 9→12 and 16→20 fallback                                                                                                                                                                                            |
| Open folder bookcase and cover                            | `p.a("folder/…")`                                                 | main APK `Textures/1080p/folder`                                           | Exact and mode-independent                                                                                                                                                                                                                                                  |
| Open-folder full-window backdrop                          | `FolderPageView.Q0()` → `Utils.h()/g()`                           | main APK default / Wallpapers preview 1                                    | Exact per registered theme                                                                                                                                                                                                                                                  |
| Closed folder surfaces                                    | `p.a(mode, …)`                                                    | main APK `folder/{dark,light,trans}/{12,20}`                               | 12/20 exact; 9→12 and 16→20 documented fallback                                                                                                                                                                                                                             |
| Rotate-page and edge shadows                              | global Launcher path                                              | main APK `Textures/1080p`                                                  | Exact                                                                                                                                                                                                                                                                       |
| Application-flip capture surfaces                         | `DrawCellToPrePareRenderTarget` + `IconCellShoter`                | active theme/main APK `flip_anim_side.png` + runtime scene/surface outputs | Exact package-owned 18×72 strip for `sideCount=1`; `sideCount=4` samples four 18px Cell edges; `shadowRect` samples the scene background; only page/Dock sources reach this path because `FolderPageView` is rejected; Pixi cropped-pass origin correction is a Web adapter |
| Unlock source timelines                                   | Launcher asset                                                    | main APK `assets/unlock{9,12,16,20}.xml`                                   | Exact                                                                                                                                                                                                                                                                       |
| Unlock RGB modulation arrays                              | `Constants.initByTheme/initThemeRes()`                            | main/theme APK compiled array resources                                    | Exact, including documented 12/20 white fallback                                                                                                                                                                                                                            |
| Unlock Cell inner-shadow arrays and material              | `CellRect[17]` + `view/i0/h.t()` + `InnerShadowColorMaterial`     | main/theme APK arrays + formula-equivalent WebGL shader                    | Exact RGBA/edge formula and render phase; WebGL 2/Pixi resource binding is the platform adaptation                                                                                                                                                                          |
| Aero bricks, Dock and global foregrounds                  | Gaussian theme package resolver                                   | Aero APK `Textures/1080p/{9,12,16,20}` + root                              | Exact for all four modes                                                                                                                                                                                                                                                    |
| Aero lifted shadow                                        | `Cell.C(16)`; CellRect[18] skipped for Gaussian                   | Aero APK mode `brick_up_shadow.png`                                        | Exact for all four modes; unused overlay deliberately not imported                                                                                                                                                                                                          |
| Aero wallpaper input                                      | runtime wallpaper crop                                            | `apps/wallpapers/.../smartisan_lockscreen_11.jpg`                          | User-selected source; referenced in place                                                                                                                                                                                                                                   |
| Aero blur/tone pipeline                                   | MainView + Gaussian material + `b0/b.java`                        | runtime RenderTexture and semantic surface layer                           | Formula/pass exact; JS/Java float strings may differ                                                                                                                                                                                                                        |
| Mist 9/16 bricks, Dock and global foregrounds             | legacy Gaussian theme package resolver                            | Mist 1.0 APK `Textures/1080p/{9,16}` + root                                | Exact package files; `gaussian.png` and unused overlay omitted                                                                                                                                                                                                              |
| Mist 12/20 mode compatibility                             | later Aero mode topology                                          | Mist 9/16 files + documented 12 Dock/shadow derivatives                    | Row/Dock mapping source-backed; MODE_12 shadow is a labelled Web resample; MODE_20 reuses MODE_16                                                                                                                                                                           |
| Mist wallpaper/blur/tone pipeline                         | legacy MainView + Gaussian material                               | package `background.png` fallback + runtime RenderTexture                  | Blur formula/pass exact; WallpaperManager substituted by package fallback; no Aero dark mask                                                                                                                                                                                |
| Mist gesture-navigation foreground                        | user-requested phone navigation-space support                     | vertical mirror/resize of Mist `status_bar.png`                            | Explicit compatibility asset; original package predates this resource                                                                                                                                                                                                       |
| Trans preview-branch bricks and Dock                      | package mode resolver; brick branch bypasses runtime substitution | Trans APK `Textures/1080p/{9,12,16,20}`                                    | Exact files; `backN` is used only by the documented reconstruction branch                                                                                                                                                                                                   |
| Trans textured-branch lifted shadow                       | user-requested coherent comparison branch                         | Trans APK mode `brick_up_shadow.png`                                       | Exact files for all modes; clear branch loads none; Gaussian overlay remains omitted                                                                                                                                                                                        |
| Trans runtime-clear Cell surface                          | `CellGaussianPart.b(int)` → Launcher fallback                     | main APK `Textures/1080p/trans.png`                                        | Exact 5×5 all-transparent RGBA bitmap                                                                                                                                                                                                                                       |
| Trans dots, navigation and trash foregrounds              | transparent package global resolver                               | Trans APK `Textures/1080p`                                                 | Exact                                                                                                                                                                                                                                                                       |
| Trans wallpaper input                                     | runtime WallpaperManager bitmap                                   | `apps/wallpapers/.../smartisan_lockscreen_11.jpg`                          | User-selected source; referenced in place                                                                                                                                                                                                                                   |
| Trans blur/tone pipeline                                  | MainView + `Constants.initGaussianDarkLight`                      | runtime scene/surface outputs + pixel analyzer                             | Formula/pass/regions exact; browser sampling API port                                                                                                                                                                                                                       |
| Glime dormant phone bricks and Dock strip                 | package mode families; explicit small-screen comparison branch    | Glime APK `Textures/1080p/{9,12,16,20}`                                    | Exact files; bricks opt-in; Dock foreground gets documented manual CCW quarter-turn; no `page_bg`                                                                                                                                                                           |
| Glime textured-branch lifted shadow                       | user-requested small-screen comparison branch                     | Glime APK mode `brick_up_shadow.png` + `backN` dimensions                  | Exact files; package-authored frame ratios preserve 9/12/16/20 margins; clear loads none; Gaussian overlay omitted                                                                                                                                                          |
| Glime dots, navigation, trash and folder surfaces         | package resolver + user-requested phone adaptation                | Glime APK `Textures/1080p`                                                 | Exact files; open pair uses 0.89 inner scale, closed 9→12/16→20 fallback                                                                                                                                                                                                    |
| Glime wallpaper and optional blur                         | transparent `background.png` runtime alias                        | shared transparent wallpaper pipeline                                      | Original phone algorithm reused by the documented small-screen adaptation                                                                                                                                                                                                   |

The ROM inventory explains the real-device options: the main Launcher ships 12
and 20 mode textures, while Classic Blue and Bamboo each contain complete 9,
12, 16 and 20 families.
The implemented runtime treats page mode as an explicit input and selects one
complete mode bundle plus one immutable `DesktopLayout`; no flattened
`pageBricks + dockBackground` pair or mutable active-mode singleton remains.
