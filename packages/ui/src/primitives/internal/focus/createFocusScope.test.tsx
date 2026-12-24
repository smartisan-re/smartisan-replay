import { createSignal, type Accessor } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFocusScope, type FocusTarget } from "./createFocusScope.ts";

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
	vi.restoreAllMocks();
});

interface FocusScopeHarnessProps {
	active: Accessor<boolean>;
	initialFocusActive?: Accessor<boolean>;
	trapped?: Accessor<boolean>;
	returnFocus?: Accessor<FocusTarget>;
	forceReturnFocus?: Accessor<boolean>;
}

function FocusScopeHarness(props: FocusScopeHarnessProps) {
	const [scopeElement, setScopeElement] = createSignal<HTMLElement>();
	createFocusScope({
		active: props.active,
		initialFocusActive: props.initialFocusActive,
		container: scopeElement,
		trapped: props.trapped,
		returnFocus: props.returnFocus,
		forceReturnFocus: props.forceReturnFocus,
	});

	return (
		<div ref={setScopeElement} tabIndex={-1}>
			<button type="button">First</button>
			<button type="button">Last</button>
		</div>
	);
}

function PortalledBranchHarness() {
	const [outer, setOuter] = createSignal<HTMLElement>();
	const [branch, setBranch] = createSignal<HTMLElement>();
	createFocusScope({
		active: () => true,
		container: outer,
		branches: () => (branch() ? [branch()!] : []),
		trapped: () => true,
	});
	createFocusScope({
		active: () => true,
		initialFocusActive: () => false,
		container: branch,
		trapped: () => false,
	});

	return (
		<>
			<div ref={setOuter} tabIndex={-1}>
				<button type="button">Outer action</button>
			</div>
			<div ref={setBranch} tabIndex={-1}>
				<button type="button">Branch action</button>
			</div>
		</>
	);
}

function FocusHistoryHarness(props: { active: Accessor<boolean>; suppressReturn?: boolean }) {
	const [scopeElement, setScopeElement] = createSignal<HTMLElement>();
	createFocusScope({
		active: props.active,
		container: scopeElement,
		returnFocus: () => (props.suppressReturn ? false : undefined),
	});

	return (
		<div ref={setScopeElement} hidden={!props.active()} tabIndex={-1}>
			<button type="button">History scope action</button>
		</div>
	);
}

describe("createFocusScope", () => {
	it("focuses the first tabbable element when activated", async () => {
		const [active] = createSignal(true);
		dispose = render(() => <FocusScopeHarness active={active} />, container);

		await vi.waitFor(() => {
			expect(document.activeElement?.textContent).toBe("First");
		});
	});

	it("cancels and re-arms initial focus independently of the scope lifetime", () => {
		let nextFrameId = 1;
		const frames = new Map<number, FrameRequestCallback>();
		vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
			const frameId = nextFrameId++;
			frames.set(frameId, callback);
			return frameId;
		});
		vi.spyOn(window, "cancelAnimationFrame").mockImplementation((frameId) => {
			frames.delete(frameId);
		});
		const runAnimationFrames = () => {
			const pending = [...frames.values()];
			frames.clear();
			for (const callback of pending) callback(performance.now());
		};

		const outside = document.createElement("button");
		document.body.append(outside);
		outside.focus();
		const [active] = createSignal(true);
		const [initialFocusActive, setInitialFocusActive] = createSignal(true);
		dispose = render(
			() => <FocusScopeHarness active={active} initialFocusActive={initialFocusActive} />,
			container,
		);

		setInitialFocusActive(false);
		runAnimationFrames();
		expect(document.activeElement).toBe(outside);

		setInitialFocusActive(true);
		runAnimationFrames();
		expect(document.activeElement?.textContent).toBe("First");
		outside.remove();
	});

	it("restores focus to the requested element when deactivated", async () => {
		const trigger = document.createElement("button");
		document.body.append(trigger);
		trigger.focus();
		const [active, setActive] = createSignal(true);
		dispose = render(
			() => <FocusScopeHarness active={active} returnFocus={() => trigger} />,
			container,
		);
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("First"));

		setActive(false);
		await Promise.resolve();

		expect(document.activeElement).toBe(trigger);
		trigger.remove();
	});

	it("preserves focus moved outside the scope before it deactivates", async () => {
		const trigger = document.createElement("button");
		const outside = document.createElement("button");
		document.body.append(trigger, outside);
		trigger.focus();
		const [active, setActive] = createSignal(true);
		dispose = render(
			() => <FocusScopeHarness active={active} returnFocus={() => trigger} />,
			container,
		);
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("First"));

		outside.focus();
		setActive(false);
		await Promise.resolve();

		expect(document.activeElement).toBe(outside);
		trigger.remove();
		outside.remove();
	});

	it("honors a forced return target after focus moves outside the scope", async () => {
		const target = document.createElement("button");
		const outside = document.createElement("button");
		document.body.append(target, outside);
		target.focus();
		const [active, setActive] = createSignal(true);
		dispose = render(
			() => (
				<FocusScopeHarness
					active={active}
					returnFocus={() => target}
					forceReturnFocus={() => true}
				/>
			),
			container,
		);
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("First"));

		outside.focus();
		setActive(false);
		await Promise.resolve();

		expect(document.activeElement).toBe(target);
		target.remove();
		outside.remove();
	});

	it("falls back through focus history when an overlay handoff target becomes hidden", async () => {
		const outside = document.createElement("button");
		document.body.append(outside);
		outside.focus();
		const [firstActive, setFirstActive] = createSignal(false);
		const [secondActive, setSecondActive] = createSignal(false);
		dispose = render(
			() => (
				<>
					<FocusHistoryHarness active={firstActive} suppressReturn />
					<FocusHistoryHarness active={secondActive} />
				</>
			),
			container,
		);

		setFirstActive(true);
		await vi.waitFor(() =>
			expect(document.activeElement?.textContent).toBe("History scope action"),
		);
		const firstScopeAction = document.activeElement;
		setFirstActive(false);
		setSecondActive(true);
		await vi.waitFor(() => {
			expect(document.activeElement?.textContent).toBe("History scope action");
			expect(document.activeElement).not.toBe(firstScopeAction);
		});

		setSecondActive(false);
		await Promise.resolve();

		expect(document.activeElement).toBe(outside);
		outside.remove();
	});

	it("loops Tab at both ends when trapped", async () => {
		const [active] = createSignal(true);
		dispose = render(() => <FocusScopeHarness active={active} trapped={() => true} />, container);
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("First"));
		const [first, last] = Array.from(container.querySelectorAll("button"));
		if (!first || !last) throw new Error("Focus scope buttons did not render");

		last.focus();
		last.dispatchEvent(
			new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Tab" }),
		);
		expect(document.activeElement).toBe(first);

		first.dispatchEvent(
			new KeyboardEvent("keydown", {
				bubbles: true,
				cancelable: true,
				key: "Tab",
				shiftKey: true,
			}),
		);
		expect(document.activeElement).toBe(last);
	});

	it("redirects programmatic focus back into a trapped scope", async () => {
		const outside = document.createElement("button");
		document.body.append(outside);
		const [active] = createSignal(true);
		dispose = render(() => <FocusScopeHarness active={active} trapped={() => true} />, container);
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("First"));

		outside.focus();

		expect(document.activeElement?.textContent).toBe("First");
		outside.remove();
	});

	it("keeps the last trapped scope active across an untrapped logical branch", async () => {
		const outside = document.createElement("button");
		document.body.append(outside);
		dispose = render(() => <PortalledBranchHarness />, container);
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Outer action"));

		const branchAction = Array.from(container.querySelectorAll("button")).find(
			(button) => button.textContent === "Branch action",
		)!;
		branchAction.focus();
		expect(document.activeElement).toBe(branchAction);

		outside.focus();
		expect(document.activeElement).toBe(branchAction);
		outside.remove();
	});
});
