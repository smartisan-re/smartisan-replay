import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Prompt } from "./index.ts";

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
	if (!element) throw new Error("Prompt popup did not render");
	return element;
}

describe("styled Prompt", () => {
	it("composes a labelled dialog with default button actions", () => {
		dispose = render(
			() => (
				<Prompt.Root
					defaultOpen
					withChrome
					headerProps={{ children: () => <Prompt.Title>校准指南针</Prompt.Title> }}
					actions={[{ children: "确定" }]}
				>
					<p>请按图示移动设备</p>
				</Prompt.Root>
			),
			container,
		);

		const dialog = popup();
		const title = document.querySelector("h2");
		const action = Array.from(document.querySelectorAll("button")).find(
			(button) => button.textContent === "确定",
		);

		expect(dialog.hasAttribute("data-dialog-with-chrome")).toBe(true);
		expect(dialog.getAttribute("aria-labelledby")).toBe(title?.id);
		expect(action?.type).toBe("button");
		expect(action?.hasAttribute("data-dialog-action")).toBe(true);
		expect(dialog.textContent).toContain("请按图示移动设备");
	});

	it("renders content without chrome by default", () => {
		dispose = render(() => <Prompt.Root defaultOpen>Body</Prompt.Root>, container);

		const dialog = popup();
		expect(dialog.hasAttribute("data-dialog-with-chrome")).toBe(false);
		expect(dialog.querySelector("h2")).toBeNull();
		expect(dialog.querySelector("[data-dialog-action]")).toBeNull();
		expect(dialog.textContent).toBe("Body");
	});

	it("forwards props to every rendered DOM layer", () => {
		const onBodyClick = vi.fn();
		dispose = render(
			() => (
				<Prompt.Root
					defaultOpen
					withChrome
					actions={[
						{
							props: { "data-testid": "action", "aria-label": "confirm" },
							children: "Confirm",
						},
					]}
					portalProps={{ "data-testid": "portal" }}
					backdropProps={{ "data-testid": "backdrop" }}
					viewportProps={{ "data-testid": "viewport" }}
					popupProps={{ "data-testid": "popup", class: "custom-popup" }}
					headerProps={{
						"data-testid": "header",
						children: () => <Prompt.Title data-testid="title">Title</Prompt.Title>,
					}}
					bodyProps={{ "data-testid": "body", onClick: onBodyClick }}
					actionsProps={{ "data-testid": "actions" }}
				>
					Body
				</Prompt.Root>
			),
			container,
		);

		for (const testId of [
			"portal",
			"backdrop",
			"viewport",
			"popup",
			"header",
			"title",
			"body",
			"actions",
			"action",
		]) {
			expect(document.querySelector(`[data-testid=${testId}]`)).not.toBeNull();
		}

		expect(popup().classList.contains("custom-popup")).toBe(true);
		document.querySelector<HTMLElement>("[data-testid=body]")?.click();
		expect(onBodyClick).toHaveBeenCalledOnce();
		expect(document.querySelector("[data-testid=action]")?.getAttribute("aria-label")).toBe(
			"confirm",
		);
	});

	it("preserves action children when rendering the primitive Close", async () => {
		const onOpenChange = vi.fn();
		dispose = render(
			() => (
				<Prompt.Root
					defaultOpen
					withChrome
					headerProps={{ children: () => <Prompt.Title>Title</Prompt.Title> }}
					onOpenChange={onOpenChange}
					actions={[
						{
							props: {
								render: (props) => <Prompt.Close {...props} data-testid="close" />,
							},
							children: <span>确定关闭</span>,
						},
					]}
				>
					Body
				</Prompt.Root>
			),
			container,
		);

		const close = document.querySelector<HTMLButtonElement>("[data-testid=close]");
		expect(close?.textContent).toBe("确定关闭");
		close?.click();
		await Promise.resolve();

		expect(document.querySelector("[role=dialog]")).toBeNull();
		expect(onOpenChange).toHaveBeenLastCalledWith(false);
	});

	it("renders one to three actions without encoding their positions in markup", () => {
		dispose = render(
			() => (
				<Prompt.Root
					defaultOpen
					withChrome
					headerProps={{ children: () => <Prompt.Title>Title</Prompt.Title> }}
					actions={[{ children: "One" }, { children: "Two" }, { children: "Three" }]}
				>
					Body
				</Prompt.Root>
			),
			container,
		);

		const actions = popup().querySelectorAll("[data-dialog-action]");
		expect(actions).toHaveLength(3);
		expect(Array.from(actions, (action) => action.textContent)).toEqual(["One", "Two", "Three"]);
	});
});
