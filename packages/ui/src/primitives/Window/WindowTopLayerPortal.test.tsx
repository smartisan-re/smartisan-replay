import { createSignal, type JSX } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, beforeEach, expect, it } from "vitest";
import { Dialog } from "../Dialog/index.ts";
import { Window } from "./index.ts";

let container: HTMLDivElement;
let dispose: (() => void) | undefined;
const geometry = {
	open: true,
	onOpenChange() {},
	size: { inline: 320, block: 240 },
	onSizeChange() {},
	position: { x: 20, y: 20 },
	onPositionChange() {},
};

beforeEach(() => {
	container = document.createElement("div");
	document.body.append(container);
});
afterEach(() => {
	dispose?.();
	dispose = undefined;
	container.remove();
});

for (const scoped of [false, true]) {
	it(`keeps a logical descendant interactive inside a ${scoped ? "window" : "document"} modal`, async () => {
		const [open, setOpen] = createSignal(true);
		function Content() {
			return (
				<Dialog.Root open={open()} onOpenChange={setOpen}>
					<Dialog.Portal>
						<Dialog.Popup aria-label="Dialog">
							<button>Inside dialog</button>
							<Window.TopLayerPortal>
								<button data-top-layer-content="">TopLayerContent</button>
							</Window.TopLayerPortal>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			);
		}
		function Scope(props: { children?: JSX.Element }) {
			return scoped ? (
				<Window.OverlayScope>
					<Window.Viewport>{props.children}</Window.Viewport>
				</Window.OverlayScope>
			) : (
				props.children
			);
		}
		dispose = render(
			() => (
				<Window.Root {...geometry}>
					<Window.Positioner>
						<Window.Popup>
							<Window.TopLayer />
							<Scope>
								<Content />
							</Scope>
						</Window.Popup>
					</Window.Positioner>
				</Window.Root>
			),
			container,
		);
		await Promise.resolve();
		const topLayerContent = container.querySelector<HTMLButtonElement>("[data-top-layer-content]")!;
		expect(topLayerContent).not.toBeNull();
		expect(topLayerContent.closest("[inert]")).toBeNull();
		topLayerContent.focus();
		expect(document.activeElement).toBe(topLayerContent);
		topLayerContent.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
		expect(open()).toBe(true);
		topLayerContent.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
		expect(open()).toBe(false);
	});
}
