import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AlertDialog } from "./index.ts";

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

function buttonWithText(text: string): HTMLButtonElement | undefined {
	return Array.from(document.querySelectorAll("button")).find(
		(button) => button.textContent === text,
	);
}

function mountAlertDialog(onOpenChange?: (open: boolean) => void): HTMLButtonElement {
	dispose = render(
		() => (
			<AlertDialog.Root onOpenChange={onOpenChange}>
				<AlertDialog.Trigger>Delete project</AlertDialog.Trigger>
				<AlertDialog.Portal>
					<AlertDialog.Backdrop data-testid="backdrop" />
					<AlertDialog.Popup>
						<AlertDialog.Title>Delete this project?</AlertDialog.Title>
						<AlertDialog.Description>This action cannot be undone.</AlertDialog.Description>
						<AlertDialog.Close>Cancel</AlertDialog.Close>
						<AlertDialog.Close>Delete</AlertDialog.Close>
					</AlertDialog.Popup>
				</AlertDialog.Portal>
			</AlertDialog.Root>
		),
		container,
	);

	const trigger = buttonWithText("Delete project");
	if (!trigger) throw new Error("Alert dialog trigger did not render");
	return trigger;
}

async function flushMicrotasks() {
	await Promise.resolve();
	await Promise.resolve();
}

describe("AlertDialog", () => {
	it("uses alertdialog semantics and accessible labels", async () => {
		const trigger = mountAlertDialog();
		trigger.click();
		await flushMicrotasks();

		const popup = document.querySelector<HTMLElement>("[role=alertdialog]");
		const title = document.querySelector("h2");
		const description = document.querySelector("p");
		expect(popup?.getAttribute("aria-modal")).toBe("true");
		expect(popup?.getAttribute("aria-labelledby")).toBe(title?.id);
		expect(popup?.getAttribute("aria-describedby")).toBe(description?.id);
		expect(document.querySelector("[role=dialog]")).toBeNull();
	});

	it("requires an explicit response to an outside press", async () => {
		const trigger = mountAlertDialog();
		trigger.click();
		await flushMicrotasks();

		document
			.querySelector("[data-testid=backdrop]")
			?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
		await flushMicrotasks();
		expect(document.querySelector("[role=alertdialog]")).not.toBeNull();

		buttonWithText("Cancel")?.click();
		await flushMicrotasks();
		expect(document.querySelector("[role=alertdialog]")).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("closes with Escape and restores focus", async () => {
		const trigger = mountAlertDialog();
		trigger.click();
		await flushMicrotasks();

		document.dispatchEvent(
			new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Escape" }),
		);
		await flushMicrotasks();
		expect(document.querySelector("[role=alertdialog]")).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("reports open changes from trigger and close actions", async () => {
		const onOpenChange = vi.fn();
		const trigger = mountAlertDialog(onOpenChange);
		trigger.click();
		await flushMicrotasks();
		expect(onOpenChange).toHaveBeenLastCalledWith(true);

		buttonWithText("Delete")?.click();
		await flushMicrotasks();
		expect(onOpenChange).toHaveBeenLastCalledWith(false);
	});
});
