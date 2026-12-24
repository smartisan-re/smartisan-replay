import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Window } from "../../primitives/Window/index.ts";
import { Dialog } from "./index.ts";

let container: HTMLDivElement;
let dispose: (() => void) | undefined;

beforeEach(() => {
	container = document.createElement("div");
	document.body.append(container);
});

afterEach(() => {
	dispose?.();
	dispose = undefined;
	container.remove();
});

describe("composed Dialog", () => {
	it("uses the inherited window overlay scope and keeps nested dialogs logical descendants", () => {
		dispose = render(
			() => (
				<Window.OverlayScope data-testid="scope">
					<Window.Viewport>
						<Dialog.Root defaultOpen popupProps={{ "data-testid": "outer" }}>
							<Dialog.Root defaultOpen popupProps={{ "data-testid": "inner" }}>
								Nested
							</Dialog.Root>
						</Dialog.Root>
					</Window.Viewport>
				</Window.OverlayScope>
			),
			container,
		);
		const scope = container.querySelector("[data-testid=scope]")!;
		expect(scope.querySelector("[data-testid=outer]")).not.toBeNull();
		expect(scope.querySelector("[data-testid=inner]")).not.toBeNull();
		expect(scope.querySelector("[data-testid=outer]")?.getAttribute("aria-hidden")).not.toBe(
			"true",
		);
	});
});
