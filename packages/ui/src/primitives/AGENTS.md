# Primitive architecture

This directory contains the headless, behavior-first parts exported from
`@sos/ui/primitive`. Keep styling and product-specific composition in
`packages/ui/src/components`; primitives own DOM semantics, interaction, state
coordination, accessibility, and environment boundaries.

## Public API conventions

- A public family is exported as a namespace (`Popover`, `Dialog`, `Menu`,
  `ContextMenu`, `AlertDialog`, or `Window`) through its `index.parts.ts` and
  `index.ts` files.
- Public prop types live on the part namespace, for example
  `Popover.Root.Props` and `Window.ResizeHandle.Props`. Do not add duplicate
  standalone type exports to the package entry point.
- A `Root` normally renders no DOM. It owns controlled/uncontrolled state,
  generates IDs, coordinates its parts through a private context, and registers
  cross-cutting behavior.
- A rendered part normally owns one DOM node. Use `useRender` so callers can
  replace the intrinsic element with `render` without losing primitive props,
  refs, ARIA attributes, or handlers.
- Split user handlers before forwarding props and call them with `callHandler`.
  A user handler that calls `preventDefault()` cancels the primitive's default
  action. Preserve this convention for new interactions.
- Merge internal and caller refs with `mergeRefs`, and clear context-held DOM
  references during cleanup only when they still point at that instance.
- Keep tests beside their primitive family. Tests are behavioral contracts for
  keyboard operation, focus, dismissal, nesting, ARIA, and scoped overlays; do
  not reduce them to implementation assertions.

## Responsibility boundaries

For overlay-style primitives, keep these responsibilities separate:

| Responsibility                                       | Owner                                  |
| ---------------------------------------------------- | -------------------------------------- |
| Open state, IDs, dismissal policy, tree coordination | `Root`                                 |
| Opening interaction and trigger ARIA                 | `Trigger`                              |
| Mount target and logical portal registration         | `Portal`                               |
| Anchor geometry and collision handling               | `Positioner`                           |
| Accessible content role and focus behavior           | `Popup`                                |
| Accessible naming                                    | `Title` / `Description` / `GroupLabel` |
| Explicit close or selection action                   | `Close` / menu item                    |
| Scope boundary for all of the above                  | `Window.OverlayScope`                  |

Do not move focus management into `Root`, positioning into `Popup`, or mount
selection into `Positioner`. These parts are separate because a consumer may
need independent layout wrappers while preserving the same behavior.

### Open transitions and presence

- Overlay roots keep logical `open` separate from lifecycle `present`.
  `present` remains true while the Popup is transitioning out.
- `internal/transition/createOpenTransition.ts` coordinates this lifecycle. It
  supports CSS transitions only and observes the Popup element as the sole
  completion anchor; transitions on Backdrop, Viewport, Positioner, or children
  do not delay completion.
- Visual parts mirror the root state as `data-open` / `data-closed` and the
  transient `data-starting-style` / `data-ending-style` attributes. A fully
  closed part has no starting or ending attribute.
- A newly presented popup spends one frame in `data-starting-style` before
  returning to its ordinary open style. Reopening during exit clears
  `data-ending-style` directly and never returns to the starting style.
- `onOpenChangeComplete` reports completion after the Popup transition settles,
  or as soon as the browser confirms that it has no transition. Content-state
  retention remains a caller concern.
- Portal is the subtree's concrete presence boundary. Its `keepMounted` option
  retains the subtree after `present` becomes false; retained visual parts are
  `hidden` and expose only `data-closed`.
- Dismissal, modal isolation, and scroll locking follow `open`, so outside
  interaction and accessibility are restored when closing starts. Focus scope
  and portal presence follow `present` through exit; initial focus separately
  follows `open`, while return focus runs when presence ends.

## Shared internal layer

`internal` is private implementation shared by primitive families. Prefer
extending it when the same environment-level behavior is needed by more than
one family. Do not import it from application or styled component code.

### Overlay scope and portals

- `internal/overlay/OverlayScopeContext.tsx` describes a logical overlay
  environment. It supplies a stable stack key, containment checks, the default
  portal mount, the interaction root, scroll-lock target, and collision
  boundary.
- With no inherited scope, overlays are document-scoped and portals default to
  `document.body`.
- `Window.OverlayScope` is the current public provider of a non-document scope.
  Its own DOM node is the overlay mount host. Its nested `Window.Viewport`
  becomes the interaction, scroll-lock, and collision boundary.
- `OverlayPortalCore` is shared by Dialog, Popover, and Menu portals. Solid's
  required portal wrapper is the public Portal DOM node: the core applies
  caller attributes and refs directly to it instead of rendering a nested
  primitive wrapper. It selects an explicit container or the inherited scope
  mount, registers the mounted subtree with the scope, and preserves logical
  parent-portal context across Solid's DOM portal boundary. Portal does not
  support `render` because Solid fixes this wrapper to a `div`.
- Portal context forms a lightweight logical overlay tree. Focus trapping,
  modal isolation, and dismissal containment include mounted descendant portal
  containers from that tree rather than maintaining family-specific branch
  registries.
- `createOverlayPortalRegistration` makes a portalled subtree count as inside
  its owning scope. Never replace this with a plain DOM `contains()` check.
- `OverlayPortalContext` identifies logical parent portals and carries the
  inherited scope to content rendered through a portal.

### Window activation and stacking

- `Window.Manager` owns two related but distinct concepts: the ordered visual
  layer list and the set of windows currently eligible to be active.
- A minimizing window leaves the active set immediately but retains its visual
  layer while its transform/opacity exit runs. This prevents it from jumping
  behind another window before the minimize animation finishes.
- `Window.Popup` requests activation for ordinary pointer and focus entry.
  `Window.Close` and `Window.Minimize` register themselves as activation
  exclusions, so pointer operation on either control does not raise its window
  or take DOM focus from the currently active window. Keyboard focus remains
  available. Keep this semantic registration inside the primitives rather than
  reproducing it with component-specific selectors.

### Dismissal and overlay ordering

- `createDismissableLayer` registers an active component in `OverlayStack`.
- `OverlayStack` installs one pointer and Escape listener per document and
  routes an event only to the top eligible layer. Scoped layers are selected by
  the event target or active element; unrelated windows must not dismiss each
  other's overlays.
- Outside press policy is either `sloppy` or `intentional`. Sloppy mouse/pen
  dismissal runs on primary main-button pointerdown; sloppy touch dismissal
  completes on pointerup or after scrolling away. Intentional dismissal waits
  for click, rejects a press that began inside or before the layer opened, and
  still accepts virtual clicks from keyboard or assistive technology.
- `eventOccurredInside` handles ordinary DOM and Shadow DOM composed paths.
- Each Root still owns its dismissal policy: Popover does not restore focus
  after an outside press, Dialog does, AlertDialog ignores outside presses,
  and Menu distinguishes a submenu press from a press outside the whole tree.
- Do not add new document-level outside-press or Escape listeners directly to
  a primitive family. Add or extend stack behavior instead.

### Focus

- `createFocusScope` owns initial focus, optional trapping, restoration, and a
  per-document/per-overlay-scope focus stack.
- The same environment keeps a bounded weak history of previously focused
  elements. Overlay-to-overlay handoffs can therefore skip disconnected or
  currently hidden/inert Popup nodes and recover the last usable external
  target. Temporary modal `aria-hidden` state does not delete history entries.
- A Popup keeps its focus scope active while `present`, but passes `open` as
  `initialFocusActive`. This prevents a queued initial-focus frame from pulling
  focus into a closing Popup and re-arms initial focus when an exit reverses.
- Dialog and root ContextMenu Popups use a trapped scope. Popover, ordinary
  Menu, and submenu Popups use an untrapped scope but still receive initial
  focus and optionally restore it.
- Only the last trapped focus scope for the relevant environment may trap
  focus; a later untrapped logical child does not disable its ancestor trap.
  Trapped scopes include their logical descendant portal containers. Focus in
  one Window scope must remain independent from another Window scope.
- Return-focus intent is recorded by Root and consumed by Popup cleanup. This
  lets Escape, explicit actions, outside presses, and controlled state changes
  choose different restoration behavior.
- Default return focus only runs while focus remains inside the Popup or has
  fallen back to the document body. If the user moved focus elsewhere during
  an exit transition, that newer focus is preserved.

### Modal isolation and scroll locking

- `createModalIsolation` makes everything outside the top modal container
  `inert` and `aria-hidden`, either in the document or within an inherited
  Window scope. It restores the exact previous values on cleanup.
- Modal isolation reads logical descendant containers from the overlay portal
  tree, so a separately portalled Popover or submenu remains interactive inside
  its owning modal without family-specific registration.
- `createScrollLock` reference-counts locks and targets the inherited scope's
  viewport when present, otherwise `document.body`.
- Dialog, AlertDialog, and root ContextMenu are modal. An ordinary Menu is not
  focus-modal or accessibility-modal, but root Menu and ContextMenu currently
  keep the existing scroll lock; submenus do not create independent locks.
  Popover is non-modal.

### Anchored positioning

- `createAnchoredPositioner` is the shared Floating UI adapter for Popover and
  Menu/ContextMenu. It accepts an element or virtual anchor, applies offset,
  flip, shift, optional arrow middleware, scope collision boundaries, DPR
  rounding, and `autoUpdate` tracking.
- Positioner state derives the final `side` and `align` from Floating UI's
  computed placement after collision flipping. Popover and Menu expose them as
  `data-side` / `data-align` on their styling-relevant parts.
- Public Positioners render the geometry styles and keep family-specific
  defaults. Popover supports an Arrow; Menu defaults submenus to right/start;
  ContextMenu supplies a point-sized virtual anchor from its Trigger.
- `disableAnchorTracking` disables element-resize and layout-shift observation,
  but ancestor scroll and resize tracking remain active.
- Keep asynchronous geometry and observer lifecycle in this shared helper. Do
  not duplicate Floating UI setup in a new anchored primitive.

## Component families

### Animation.ScrollTimeline

- `Root` renders the scroll container and provides its axis (default `block`)
  through context. The caller supplies overflow and layout styles.
  Pass `contentElement` to track a content wrapper that can resize independently
  of the scroll container. The fallback does not scan the root's children.
- `Item` exposes `data-axis` and `data-timeline` and keeps the caller's `class`.
- On `[data-scroll-timeline="native"]`, Item binds `view()` or `scroll()` and sets
  `animation-duration: auto`. The caller supplies keyframes, range, and timing
  using animation longhands on the same selector.
- On `[data-scroll-timeline="fallback"][data-timeline="view"]`, Item exposes
  `--view-progress`, `--view-entry-progress`, `--view-contain-progress`, and
  `--view-exit-progress` as numbers from 0 to 1. Use `measureElement` to supply
  an untransformed box when the animation changes the item's visual bounds.
- On `[data-scroll-timeline="fallback"][data-timeline="scroll"]`, Item exposes
  `--scroll-progress` (0 to 1), `--scroll-offset`, `--scroll-remaining`, and
  `--scroll-item-size` (unitless CSS pixels along the axis). The distances
  are relative to the logical start and end, independent of scroll padding.
- Root shares scroll and resize observation across fallback items. The caller
  owns the visual effects.

### Popover

Popover is a non-modal, anchored dialog-like surface.

- `Popover.Root`: controlled/uncontrolled open state, IDs, element references,
  dismissal, and focus-restoration intent.
- `Popover.Trigger`: toggles the surface and provides `aria-controls`,
  `aria-expanded`, and `aria-haspopup="dialog"`.
- `Popover.Portal`: mounts into an explicit container, the closest overlay
  scope, or `document.body`; joins the logical overlay tree when nested and
  supports retaining the hidden subtree with `keepMounted`.
- `Popover.Positioner`: positions against Trigger, handles collision and anchor
  tracking, provides arrow geometry, and mirrors the open-transition data
  attributes without controlling lifecycle completion.
- `Popover.Arrow`: registers its element with Positioner and applies computed
  arrow styles. It must be inside Positioner.
- `Popover.Popup`: renders the accessible `dialog` container, wires the title
  and description IDs into ARIA, moves initial focus inside, and does not trap
  focus. Its own CSS transitions are the lifecycle anchor.
- `Popover.Title` / `Popover.Description`: register generated or explicit IDs
  for `aria-labelledby` / `aria-describedby`.
- `Popover.Close`: closes explicitly and requests focus restoration.

### Dialog

Dialog is a modal surface rather than an anchored surface.

- `Dialog.Root`: controlled/uncontrolled open state, modal dismissal policy,
  focus-restoration intent, modal isolation, and scoped scroll locking.
- `Dialog.Trigger`: toggles the dialog and exposes dialog trigger ARIA.
- `Dialog.Portal`: mounts and registers the modal container with the inherited
  overlay scope. It remains mounted through exit transitions and supports
  `keepMounted` for retaining its hidden subtree after close.
- `Dialog.Backdrop`: an `aria-hidden` visual/interactable layer beneath the
  popup. Dialog waits for an intentional primary click on this element or any
  of its descendants; Viewport and other outside elements are not dismissal
  targets. Root does not create a Backdrop automatically. It mirrors the root's
  open-transition data attributes but does not control lifecycle duration.
- `Dialog.Viewport`: presentation-only layout and scrolling wrapper for Popup.
- `Dialog.Popup`: `role="dialog"`, `aria-modal`, accessible naming, initial
  focus, focus trapping, and return focus. Its own CSS transitions are the sole
  enter/exit lifecycle anchor.
- `Dialog.Title` / `Dialog.Description`: register accessible naming IDs.
- `Dialog.Close`: closes explicitly and restores focus.

`DialogRootImpl` is intentionally the policy seam shared with AlertDialog. Keep
the reusable modal machinery here rather than copying Dialog parts.

### Drawer

Drawer is a swipe-dismissible modal variant built on the shared Dialog parts.
Its Root adds swipe direction and Provider reporting, Viewport arbitrates
pointer/touch dragging against controls and scrollable content, Popup publishes
swipe state and exit height variables, and Content excludes non-touch swipe
starts. Provider, Indent, and IndentBackground coordinate application-level
background indentation while any descendant Drawer is open.

Unlike Base UI's Drawer-specific Backdrop, this library's Drawer.Backdrop
intentionally inherits Dialog.Backdrop behavior and does not add
`pointer-events: none` while `open` is false but an exit transition remains
present. This is a known compatibility difference shared with the local Dialog
architecture; keep it documented unless the common Backdrop policy is changed.

### AlertDialog

AlertDialog is a Dialog policy variant for decisions requiring an explicit
response.

- `AlertDialog.Root`: delegates to `DialogRootImpl` with
  `role="alertdialog"` and pointer dismissal disabled. Escape still closes.
- `Trigger`, `Portal`, `Backdrop`, `Viewport`, `Popup`, `Title`, `Description`,
  and `Close` are direct Dialog part re-exports. Behavior fixes to these shared
  parts belong in Dialog unless they are specifically AlertDialog policy.

### Menu

Menu is an anchored, keyboard-navigable action/selection tree.

- `Menu.Root`: root open/disabled/loop state, anchor and return-focus targets,
  dismissal, root scroll lock, and the open-submenu tree. It also stores the
  active item and pointer/keyboard navigation mode. An ordinary Menu remains
  non-modal.
- `Menu.Trigger`: opens from primary-button mousedown, virtual click, Enter,
  Space, ArrowDown, or ArrowUp and chooses first/last initial item focus. A
  physical mouse press opens without initially focusing an item; keyboard and
  virtual-click opening retain first/last initial focus. A held mouse press
  forms a root-shared gesture: after a 200 ms guard it can be released over an
  item to activate it, while release outside cancels the open. Gesture state
  records its button, starting point, activation delay, and movement threshold
  so ContextMenu can share the same item activation path.
- `Menu.Portal`: shared overlay portal. Submenu portals register as logical
  branches of their parent portal, and `keepMounted` retains a hidden menu
  subtree after close.
- `Menu.Positioner`: positions against the current element or virtual anchor;
  root defaults to bottom/center and submenu to right/start. A root menu also
  generates a private interaction Backdrop with a cutout around an ordinary
  Menu Trigger; ContextMenu receives a full Backdrop. Submenus do not generate
  another Backdrop. It mirrors open-transition and final placement data
  attributes without controlling lifecycle completion.
- `Menu.Popup`: `role="menu"`, root initial focus, Arrow/Home/End navigation,
  optional looping, typeahead, item activation, Tab closure, and submenu
  ArrowLeft behavior. Nested Popups do not move focus merely because controlled
  state mounts them; their Trigger interaction explicitly chooses item focus.
  Only a root ContextMenu traps focus. The Popup's own CSS transitions are the
  lifecycle anchor.
- `Menu.Item`: action item; disabled items remain focusable and navigable but
  cannot activate, while enabled items close the whole tree by default.
- `Menu.LinkItem`: anchor variant participating in menu navigation; it stays
  open by default unless `closeOnClick` is enabled.
- `Menu.SubmenuRoot`: another Menu root linked to the nearest parent root,
  including hover timers and whole-tree closure.
- `Menu.SubmenuTrigger`: menu item that owns a submenu anchor, hover opening,
  keyboard opening, ARIA, and return focus.
- `Menu.CheckboxItem`: controlled/uncontrolled boolean selection item; it stays
  open by default.
- `Menu.CheckboxItemIndicator`: conditionally renders, or remains hidden when
  `keepMounted`, according to the nearest checkbox item.
- `Menu.RadioGroup`: controlled/uncontrolled string selection state, disabled
  state, and optional accessible group label.
- `Menu.RadioItem`: selects its value from the nearest RadioGroup and stays open
  by default.
- `Menu.RadioItemIndicator`: selection indicator for the nearest RadioItem.
- `Menu.Group`: `role="group"` wrapper for related items.
- `Menu.GroupLabel`: registers its ID as the nearest Group or RadioGroup label.
- `Menu.Separator`: non-interactive horizontal separator.

`MenuItemMetadata` is a private WeakMap that supplies explicit or derived item
labels to typeahead without exposing styling state in the DOM.

`createMenuItemInteraction` coordinates item focus, pointer navigation, and
`data-highlighted`. In pointer-navigation mode, leaving an item without entering
another item clears the active item. Focus returns to the Popup only when it is
still inside that Popup; it must not be stolen from a portalled child overlay.
Submenu `data-open` is independent of highlight.
Keep this behavior shared by all item variants, not in styled components.
Item, LinkItem, and SubmenuTrigger use this helper; CheckboxItem and RadioItem
inherit it through Item. Ordinary and link items default to `tabIndex=0` only
while open and highlighted; otherwise they default to `-1`.

### ContextMenu

ContextMenu is Menu with a different root trigger and anchor source.

- `ContextMenu.Root`: delegates to `Menu.Root`.
- `ContextMenu.Trigger.Props<Tag>` defaults to `div`; `li` requires an explicit
  `render`. Native attributes, event targets, render callbacks, and refs follow
  the chosen tag rather than a union of both element types.
- `ContextMenu.Trigger`: renders a region without adding tabIndex, suppresses
  the native context menu before mounting the custom menu, and opens at a
  virtual point anchor on right click or single-finger long press. While open,
  another right click over the same
  Trigger region reanchors the existing menu even though its modal internal
  Backdrop remains uncut. The Backdrop's right pointerdown closes the current
  menu; once its pointer events are disabled, the later native contextmenu event
  is hit-tested again and can naturally reach the Trigger underneath. A
  document-level listener checks the actual DOM target and only suppresses
  native menus on this Trigger or its Internal Backdrop. It never opens or
  reanchors, and a Popup/item target remains available to the browser context
  menu even when its coordinates overlap the Trigger. A held right press can
  move to an item and activate it on release through Menu's shared press
  session, while an in-place release only leaves the menu open. It also supports
  Shift+F10 and the ContextMenu key when focus is available, and leaves
  return-focus capture to the shared focus scope. Every ContextMenu opening
  initially focuses the Popup itself without highlighting an item; pointer
  movement, typeahead, or an arrow key establishes the active item afterward.
- Unlike other overlays, ContextMenu treats a primary pointer's secondary mouse
  button as an eligible sloppy outside press. The current root closes on that
  pointerdown, letting the following native contextmenu event naturally reach
  another Trigger or the browser instead of forwarding through the Backdrop.
- All Portal, Positioner, Popup, item, selection, group, separator, and submenu
  parts are direct Menu re-exports. Fix shared behavior in Menu; keep only
  context-menu invocation policy in ContextMenu.

### Window

Window is both a controlled movable/resizable surface and the provider of an
independent overlay environment. Collection management, layout boundaries,
window mounting, and overlay scoping are separate concepts.

- `Window.Manager`: context-only owner of the managed window registry,
  activation stack, z-index assignment, Stage and WorkArea measurements, the
  single fullscreen owner, and minimize anchors. A managed Root must have a
  stable `id`. Applications must not maintain a parallel active-window,
  z-index, or fullscreen-owner stack. `onFullscreenChange` reports only whether
  the collection is fullscreen; the owner's identity stays private. The
  fullscreen owner remains the active window while other windows are created
  or restored, and every other managed window stays inert.
- `Window.Stage`: renders and measures the complete desktop boundary used by
  application-fullscreen windows. It is also the fallback mount for
  `Window.Portal` when no explicit MountScope is present. The consumer remains
  responsible for Stage layout CSS such as positioning. It exposes fullscreen
  presence through a data attribute so sibling desktop UI can react.
- `Window.WorkArea`: renders and measures the usable desktop region filled by
  maximized windows, commonly the Stage minus a Dock. It exposes
  `data-window-has-fullscreen` so the styled layout can raise its window
  stacking context above sibling chrome while a fullscreen window is present.
- `Window.MountScope`: context-only provider for the desktop DOM container into
  which descendant Window Portals mount. It replaces the former Window config
  mounting behavior and renders no DOM. Keep it when the Stage itself should
  not be the containing block for normal windows.
- `Window.Root`: controlled open, size, and position state plus minimum
  dimensions and optional aspect ratio. It also owns three independent state
  axes: `placement` (`normal` / `maximized`), `visibility` (`visible` /
  `minimized`), and `presentation` (`windowed` / `fullscreen`). These axes
  preserve normal geometry and the pre-minimize/pre-fullscreen layout without
  copying restore rectangles. `presentation` expresses the requested state;
  within a Manager, exclusive ownership determines the effective state exposed
  to parts. A controlled window whose request is still `fullscreen` can
  explicitly reclaim ownership after another window replaced it.
- `Window.Portal`: moves the whole window into the nearest MountScope, falling
  back to the current Manager's Stage. This is unrelated to where
  Dialog/Popover/Menu portals mount.
- `Window.TopLayer`: provides a general-purpose layer above this window's body.
  Both share the styled content container's layout and existing rounded clip.
  Both styled Window variants use the primitive directly; it only renders/registers
  its mount and supplies no layout or pointer styles. Content establishes the shared
  containing block for absolute/fixed descendants through position:relative and
  contain:layout. OverlayScope and TopLayer do not establish separate positioning
  or stacking contexts. Mounted content owns its pointer behavior.
  Do not measure or copy another layer's geometry.
  Window transforms, opacity, stacking, inert state and lifetime apply through
  DOM ancestry. Capture boundaries belong to host/application composition,
  not this UI primitive.
- `Window.TopLayerPortal`: selects its Root's TopLayer automatically, with no
  caller-supplied target or body fallback. It retains logical overlay ancestry;
  activation and content focus history are handled by the ancestor Popup using
  the window's registered logical overlay scope, including its portal members.
  Do not duplicate Popup interaction handlers in this Portal. Portal forwards
  caller props without merging styles or prescribing pointer behavior.
- `Window.Positioner`: conditionally renders while open and resolves size,
  translated position, and layer from Root and Manager. Normal geometry comes
  from Root, maximized geometry from WorkArea, and minimized geometry from
  MinimizeAnchor. Fullscreen geometry expands and offsets the Positioner so its
  registered Viewport—not the outer window frame—matches Stage. Manager asks
  Root to snapshot the current content insets once before granting each
  fullscreen request; ordinary geometry updates never remeasure them. It
  exposes the target state immediately, then commits its derived visual
  geometry on the next animation frame after transition lifecycle attributes
  are present. This gives the styled component layer a reliable CSS transition
  start without delaying ordinary position or size changes. Positioner never
  owns animation duration, easing, CSS transitions, or WAAPI effects. A
  minimized Positioner, and every other
  managed Positioner while a fullscreen owner exists, is native `inert`.
  Its `data-placement`, `data-visibility`, and `data-presentation` attributes
  are stable target states. During a state-axis change, Root observes only the
  CSS transitions running on Positioner and mirrors `data-transitioning` plus
  the corresponding `data-*-transitioning` attribute to Positioner and Popup.
  It never creates an animation; it only observes transitions that the styled
  layer creates. `onPlacementChangeComplete`,
  `onVisibilityChangeComplete`, and `onPresentationChangeComplete` report the
  latest target after those transitions settle; a reversal supersedes the
  previous completion. These markers differ from the open/presence
  `data-starting-style` and `data-ending-style` phases because the window stays
  mounted at both endpoints.
- `Window.Popup`: focusable window root. Pointer or focus inside it requests
  activation from Manager, while activity remains independent of raw DOM
  focus. It records the last focused content element through the registered
  OverlayScope's membership check, after caller cancellation and activation
  exclusions. OverlayScope and individual portal mounts do not record focus.
  It exposes active, placement, visibility, and presentation data
  attributes for window styling.
- `Window.DragRegion`: captures the primary pointer, focuses Popup, and updates
  controlled position continuously. Its top edge is clamped to the current
  WorkArea while dragging; horizontal and bottom overflow remain unrestricted.
  It marks document drag state only for the active gesture, disables movement
  outside normal windowed placement, and toggles maximization on double click.
- `Window.ResizeHandle`: resizes one edge/corner, updates position for north or
  west edges, applies minimum sizes and optional aspect ratio, and exposes its
  edge through `data-edge`. Resizing is disabled outside normal windowed
  placement.
- `Window.Close`: requests controlled close.
- `Window.Minimize`: changes visibility to `minimized`; it is disabled while
  its window owns fullscreen.
- `Window.Maximize`: toggles normal/maximized placement and exposes pressed
  state through ARIA.
- `Window.Fullscreen`: toggles windowed/application-fullscreen presentation and
  exposes pressed state through ARIA. It requests exclusive ownership from the
  Manager and does not invoke the browser Fullscreen API or respond to Escape.
- `Window.ExitFullscreen`: a Manager-level button intended for floating desktop
  or system UI outside a Root. It is hidden and disabled when no window owns
  fullscreen.
- `Window.FullscreenInert`: wraps non-window desktop content (for example,
  desktop files) that must become native `inert` while any managed window is
  fullscreen. System UI that remains interactive must stay outside this part.
- Window coordinates focus only for window operations such as activation,
  restore, and entering or exiting fullscreen. A transient component that
  temporarily takes focus—such as a Drawer, notification, Dialog, or
  Popover—owns its own return-focus lifecycle regardless of fullscreen state.
- `Window.MinimizeAnchor`: a Manager-level target and restore trigger identified
  by `for`. Positioner measures it for minimize/restore geometry. It may
  exist before its Window Root, as pinned Dock items do.
- `Window.OverlayScope`: renders the window's overlay host and provides the
  generic OverlayScopeContext, registering it with its owning Window Root.
  It tracks its Window Viewport and every nested
  overlay portal so focus, dismissal, modality, scroll locking, and collision
  handling remain local to this window. Its Escape boundary includes the
  owning Window Popup/chrome.
- `Window.Viewport`: renders the bounded application content region and
  registers itself with the nearest Window OverlayScope. It is the interaction,
  scroll-lock, and collision boundary. Styled composition supplies the
  positioning and clipping boundary. Both styled Window and Window853 place
  OverlayScope and TopLayer inside the shared WindowContent container, expose
  its external attributes through contentProps, and apply their own resource
  styling to that container. Sampling can replace the OverlayScope root; the
  inner OverlayScope remains the ordinary portal host. Each overlay remains
  responsible for its own content size, position, stacking and pointer behavior.

The normal conceptual composition is:

```tsx
<Window.Manager>
	<Window.Stage>
		<Window.WorkArea>
			<Window.MountScope container={workArea}>
				<Window.Root id="settings" {...controlledWindowGeometry}>
					<Window.Portal>
						<Window.Positioner>
							<Window.Popup>
								{/* title bar / window chrome */}
								<Window.OverlayScope>
									<Window.Viewport>{/* application content */}</Window.Viewport>
								</Window.OverlayScope>
							</Window.Popup>
						</Window.Positioner>
					</Window.Portal>
				</Window.Root>
			</Window.MountScope>
		</Window.WorkArea>
		<Window.MinimizeAnchor for="settings">Settings</Window.MinimizeAnchor>
	</Window.Stage>
</Window.Manager>
```

Styled Window components may compose this structure internally, but must not
collapse the semantic distinction between Manager, Stage, WorkArea, MountScope,
the whole-window Portal, OverlayScope, and Viewport.

### Switch

Switch is intentionally a smaller API than Base UI's form-oriented switch.

- `Switch.Root`: renders a native button with `role="switch"`, owns controlled
  or uncontrolled checked state, and reports `onCheckedChange(checked)`.
  Custom `render` functions must preserve the native button. Keyboard
  activation and focus follow the browser; user `onClick` handlers can cancel
  the default toggle with `preventDefault()`.
- `Switch.Thumb`: always-mounted, presentation-only indicator. Root and Thumb
  expose checked, unchecked, disabled, and readonly data attributes.
- `readOnly` prevents toggling while retaining focus and the normal appearance;
  `disabled` uses the native button's disabled behavior.
- There is no hidden input, native form submission, field validation, label
  discovery, or drag gesture. Consumers supply an accessible name explicitly.
- Styling, bitmap masking, pressed visuals, and transitions belong entirely in
  `components/Switch`, not in these primitives.

## Change checklist

When changing or adding a primitive:

1. Decide which public part owns the behavior using the responsibility table.
2. Check whether the behavior belongs in `internal` because another family
   already needs it.
3. Test both document scope and Window scope for overlay changes.
4. Test nested overlays and logical portals, not only a single open surface.
5. Test pointer, keyboard, controlled state, focus restoration, and ARIA.
6. Run `pnpm --filter @sos/ui test` and
   `pnpm --filter @sos/ui typecheck` from the repository root.
