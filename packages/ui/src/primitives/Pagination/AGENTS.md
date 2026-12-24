# Pagination primitive

This directory implements the headless `Pagination` family exported from
`@sos/ui/primitive`. Preserve the behavior below when changing these files.
The parent `../AGENTS.md` continues to apply.

## Parts and ownership

- `Pagination.Root` renders no DOM. It coordinates controlled value requests
  and `disabled` state through private context. It does not infer page order or
  keep an uncontrolled value.
- `Pagination.List` renders the gesture surface and accessible group. It owns
  Item registration, DOM-order keyboard navigation, roving focus, pointer-step
  recognition, and the behavioral `touch-action` style.
- `Pagination.Item` renders one `button` by default. It requests an exact page
  value, registers with its nearest List, and exposes current and disabled
  state. An Item must be inside both Root and List.
- Keep the namespace exports in `index.parts.ts` and `index.ts`. Public prop
  types remain available as `Pagination.Root.Props`, `Pagination.List.Props`,
  and `Pagination.Item.Props`.

## Ordering and state contract

- Visual placement is unrestricted. Items may be horizontal, vertical, nested
  in layout wrappers, or visually scattered.
- Keyboard previous/next order is current DOM order, not geometry or CSS
  position.
- Pointer paging is layout-independent. List reports signed relative steps
  through `onPageStep`; the consumer maps those steps to application state and
  decides how to clamp at data boundaries.
- `onValueChange` requests an exact Item value. Root ignores requests while
  disabled and requests for the already-current value.
- Item values are expected to be unique within a List.

## Pointer behavior

- A gesture may begin only from a primary pointer using the main button and
  with a finite `stepDistance` greater than zero.
- `stepDistance` is measured in CSS pixels. The distance and `gestureAxis` are
  snapshotted at pointerdown so a gesture cannot change meaning midway.
- Left and up movement produce negative steps. Right and down movement produce
  positive steps. Do not make this sign caller-configurable.
- Emit every whole boundary crossed in one move. Advance the internal anchor
  only by the consumed distance so the fractional remainder is retained,
  including after reversing direction.
- Capture the original pointer target rather than List. This preserves native
  Item click targeting. If capture fails, do not start the gesture.
- Observe `lostpointercapture` on the target document because a disconnected
  capture target reports the event there. Always clear capture monitoring and
  dragging state on end, cancellation, lost capture, and cleanup.
- Once at least one page step is emitted, suppress the single compatibility
  click that follows pointerup. Movement below one complete step remains an
  ordinary Item click.
- Horizontal gestures default to `touch-action: pan-y pinch-zoom`; vertical
  gestures default to `pan-x pinch-zoom`. Caller styles may deliberately
  override this behavioral default.
- A user `pointerdown` or `pointermove` handler that prevents default cancels
  the corresponding primitive action. Pointer termination still performs
  mandatory cleanup.

## Keyboard and accessibility

- List owns the non-overridable `radiogroup` role. Consumers must give it an
  accessible name with `aria-label` or `aria-labelledby`.
- Item owns the non-overridable `radio` role, `aria-checked`, and roving
  `tabIndex`. Consumers must give icon-only Items an accessible name.
- Only the current enabled Item is in the page Tab sequence. If no Item value
  is current, the first enabled Item is the fallback Tab stop. Disabled Items
  are skipped.
- `ArrowLeft` and `ArrowUp` select the previous enabled Item;
  `ArrowRight` and `ArrowDown` select the next. Arrow navigation wraps at both
  ends. `Home` and `End` select the first and last enabled Items.
- Keyboard navigation requests selection before moving focus. Focus the target
  only if it remains connected after the controlled callback.
- When controlled `value` changes and focus is already inside the List, move
  focus to the new current enabled Item. Never pull focus into an unfocused
  List.
- Native button activation provides Enter and Space behavior. Do not duplicate
  it with key handlers.
- `role`, `tabIndex`, and `aria-checked` stay excluded from Item's public props;
  `role` stays excluded from List. Do not reopen escape hatches that can break
  the radio-group contract.

## Accepted limits

- Changing Root to disabled during an active gesture cancels on the next
  pointer movement or normal pointer termination, not at the instant the prop
  changes.
- Removing the currently focused Item does not force focus onto another Item.
  The browser may place focus on its normal fallback.
- These limits are intentional current scope. Do not change them incidentally;
  require an explicit product decision and regression tests.

## Tests and maintenance

- `Pagination.test.tsx` is the behavioral contract. Keep coverage for exact
  selection, fixed ARIA semantics, one Tab stop, DOM-order keyboard navigation,
  boundary wrapping, disabled Items, signed axes, multi-step movement,
  retained remainder, capture failure/loss, click suppression, prevented user
  handlers, controlled-value focus synchronization, and touch-action merging.
- Add a regression test before changing gesture lifecycle, focus ownership, or
  event ordering.
- Keep `createPageStepGesture.ts` independent of Item geometry and application
  page arrays.
- Do not add product styling, weather-specific behavior, or application data to
  this directory.
