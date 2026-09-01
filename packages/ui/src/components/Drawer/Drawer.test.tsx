import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import classes from "./index.module.scss";
import { Drawer } from "./index.ts";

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

function popup(): HTMLElement {
	const element = document.querySelector<HTMLElement>("[role=dialog]");
	if (!element) throw new Error("Drawer popup did not render");
	return element;
}

describe("styled Drawer", () => {
	it("composes a bottom-only full-screen drawer", () => {
		dispose = render(
			() => (
				<Drawer.Root defaultOpen popupProps={{ "aria-label": "添加城市" }}>
					Add city
				</Drawer.Root>
			),
			container,
		);

		const dialog = popup();
		expect(dialog.getAttribute("data-swipe-direction")).toBe("down");
		expect(dialog.getAttribute("aria-label")).toBe("添加城市");
		expect(dialog.textContent).toBe("Add city");
		expect(document.querySelector("[aria-hidden=true]")).not.toBeNull();
		expect(dialog.parentElement?.getAttribute("role")).toBe("presentation");
	});

	it("forwards props and classes to every rendered DOM layer", () => {
		const onPopupClick = vi.fn();
		dispose = render(
			() => (
				<Drawer.Root
					defaultOpen
					portalProps={{ "data-testid": "portal", class: "custom-portal" }}
					backdropProps={{ "data-testid": "backdrop", class: "custom-backdrop" }}
					viewportProps={{ "data-testid": "viewport", class: "custom-viewport" }}
					popupProps={{
						"data-testid": "popup",
						class: "custom-popup",
						"aria-label": "Drawer",
						onClick: onPopupClick,
					}}
				>
					Body
				</Drawer.Root>
			),
			container,
		);

		for (const testId of ["portal", "backdrop", "viewport", "popup"]) {
			expect(document.querySelector(`[data-testid=${testId}]`)).not.toBeNull();
		}

		expect(document.querySelector("[data-testid=portal]")?.classList).toContain("custom-portal");
		expect(document.querySelector("[data-testid=backdrop]")?.classList).toContain(
			"custom-backdrop",
		);
		expect(document.querySelector("[data-testid=viewport]")?.classList).toContain(
			"custom-viewport",
		);
		expect(popup().classList).toContain("custom-popup");
		popup().click();
		expect(onPopupClick).toHaveBeenCalledOnce();
	});

	it("keeps the primitive content and close behaviors available", async () => {
		const onOpenChange = vi.fn();
		dispose = render(
			() => (
				<Drawer.Root
					defaultOpen
					onOpenChange={onOpenChange}
					popupProps={{ "aria-label": "Drawer" }}
				>
					<Drawer.Content data-testid="content">
						<Drawer.Close>完成</Drawer.Close>
					</Drawer.Content>
				</Drawer.Root>
			),
			container,
		);

		expect(
			document.querySelector("[data-testid=content]")?.hasAttribute("data-drawer-content"),
		).toBe(true);
		document.querySelector<HTMLButtonElement>("button")?.click();
		await Promise.resolve();
		expect(onOpenChange).toHaveBeenLastCalledWith(false);
	});

	it("coordinates the styled background indentation parts through Provider", () => {
		dispose = render(
			() => (
				<Drawer.Provider>
					<Drawer.IndentBackground
						data-testid="indent-background"
						class="custom-indent-background"
					/>
					<Drawer.Indent data-testid="indent" class="custom-indent">
						<Drawer.Root defaultOpen popupProps={{ "aria-label": "Drawer" }}>
							Body
						</Drawer.Root>
					</Drawer.Indent>
				</Drawer.Provider>
			),
			container,
		);

		const background = document.querySelector("[data-testid=indent-background]");
		const indent = document.querySelector<HTMLElement>("[data-testid=indent]");

		expect(background?.classList).toContain(classes.indent_background);
		expect(background?.classList).toContain("custom-indent-background");
		expect(background?.hasAttribute("data-active")).toBe(true);
		expect(indent?.classList).toContain(classes.indent);
		expect(indent?.classList).toContain("custom-indent");
		expect(indent?.hasAttribute("data-active")).toBe(true);
		expect(indent?.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
	});
});
