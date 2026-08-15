import { createSignal } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Window } from "./Window.tsx";
import { WindowMountScope } from "./WindowMountScope.tsx";

let container: HTMLDivElement;
let desktop: HTMLDivElement;
let dispose: (() => void) | undefined;

beforeEach(() => {
	container = document.createElement("div");
	desktop = document.createElement("div");
	document.body.append(container, desktop);
});

afterEach(() => {
	dispose?.();
	dispose = undefined;
	container.remove();
	desktop.remove();
});

describe("Window", () => {
	it("keeps animation styling outside the primitive geometry", async () => {
		dispose = render(
			() => (
				<WindowMountScope container={desktop}>
					<Window
						open
						onOpenChange={() => {}}
						size={{ inline: 320, block: 240 }}
						onSizeChange={() => {}}
						position={{ x: 12, y: 24 }}
						onPositionChange={() => {}}
						positionerProps={{ style: { "transition-duration": "400ms" } }}
						withBar={false}
						withResizer={false}
					/>
				</WindowMountScope>
			),
			container,
		);
		await Promise.resolve();

		const positioner = desktop.querySelector<HTMLElement>("[data-placement][style]");
		expect(positioner?.style.transitionDuration).toBe("400ms");
		expect(positioner?.style.transform).toBe("translate3d(12px, 24px, 0)");
	});

	it("keeps application content mounted when reactive part props change", async () => {
		const [zIndex, setZIndex] = createSignal(1);
		const mountScopeProps: WindowMountScope.Props = { container: desktop };
		let mountCount = 0;

		function Application() {
			mountCount += 1;
			return <div data-testid="stable-application">Application</div>;
		}

		dispose = render(
			() => (
				<WindowMountScope {...mountScopeProps}>
					<Window
						open
						onOpenChange={() => {}}
						size={{ inline: 320, block: 240 }}
						onSizeChange={() => {}}
						position={{ x: 12, y: 24 }}
						onPositionChange={() => {}}
						positionerProps={{ style: { "z-index": zIndex() } }}
						withBar={false}
						withResizer={false}
					>
						<Application />
					</Window>
				</WindowMountScope>
			),
			container,
		);
		await Promise.resolve();

		const application = desktop.querySelector("[data-testid=stable-application]");
		setZIndex(2);
		await Promise.resolve();

		expect(mountCount).toBe(1);
		expect(desktop.querySelector("[data-testid=stable-application]")).toBe(application);
		expect(desktop.querySelector<HTMLElement>("[style*='z-index']")?.style.zIndex).toBe("2");
	});

	it("configures each optional title-bar button through component props", async () => {
		const onMoreClick = vi.fn();
		dispose = render(
			() => (
				<WindowMountScope container={desktop}>
					<Window
						open
						onOpenChange={() => {}}
						size={{ inline: 320, block: 240 }}
						onSizeChange={() => {}}
						position={{ x: 12, y: 24 }}
						onPositionChange={() => {}}
						title="Test window"
						withReturnButton={false}
						withPinButton={false}
						withMoreButton
						moreButtonProps={{ "aria-label": "Window menu", onClick: onMoreClick }}
						withSeparator={false}
						withMinimizeButton={false}
						withMaximizeButton={false}
						withCloseButton={false}
						withResizer={false}
					>
						Application
					</Window>
				</WindowMountScope>
			),
			container,
		);
		await Promise.resolve();

		expect(desktop.textContent).toContain("Test window");
		expect(desktop.querySelectorAll("button")).toHaveLength(1);
		expect(desktop.querySelector("hr")).toBeNull();

		desktop.querySelector<HTMLButtonElement>('[aria-label="Window menu"]')?.click();
		expect(onMoreClick).toHaveBeenCalledOnce();
	});
});
