import { describe, expect, it, vi } from "vitest";
import { LatestSceneMountCoordinator, type MountableScene } from "./LatestSceneMountCoordinator";

function deferred() {
	let resolve!: () => void;
	let reject!: (error: unknown) => void;
	const promise = new Promise<void>((resolvePromise, rejectPromise) => {
		resolve = resolvePromise;
		reject = rejectPromise;
	});
	return { promise, reject, resolve };
}

interface TestConfiguration {
	id: string;
}

function createHarness() {
	const mounts = new Map<string, ReturnType<typeof deferred>>();
	const scenes: Array<
		MountableScene & {
			configuration: Readonly<TestConfiguration>;
			destroy: ReturnType<typeof vi.fn>;
		}
	> = [];
	const errors: unknown[] = [];
	const mounted: string[] = [];
	const coordinator = new LatestSceneMountCoordinator({
		host: {} as HTMLElement,
		createScene: (configuration: Readonly<TestConfiguration>) => {
			const mount = deferred();
			mounts.set(configuration.id, mount);
			const scene = {
				configuration,
				destroy: vi.fn(),
				mount: vi.fn(() => mount.promise),
			};
			scenes.push(scene);
			return scene;
		},
		onMountError: (error: unknown) => errors.push(error),
		onSceneMounted: (_scene, configuration) => mounted.push(configuration.id),
	});
	return { coordinator, errors, mounted, mounts, scenes };
}

describe("LatestSceneMountCoordinator", () => {
	it("cancels an in-flight scene and mounts only the latest queued configuration", async () => {
		const { coordinator, mounted, mounts, scenes } = createHarness();
		const idle = coordinator.request({ id: "black-12" });

		void coordinator.request({ id: "blue-9" });
		void coordinator.request({ id: "blue-20" });
		expect(scenes.map(({ configuration }) => configuration.id)).toEqual(["black-12"]);
		expect(scenes[0]!.destroy).toHaveBeenCalledTimes(1);

		mounts.get("black-12")!.resolve();
		await vi.waitFor(() => expect(mounts.has("blue-20")).toBe(true));
		expect(mounts.has("blue-9")).toBe(false);
		mounts.get("blue-20")!.resolve();
		await idle;

		expect(mounted).toEqual(["blue-20"]);
		expect(coordinator.currentScene).toBe(scenes[1]);
	});

	it("destroys a mounting scene once when disposed", async () => {
		const { coordinator, mounted, mounts, scenes } = createHarness();
		const idle = coordinator.request({ id: "black-12" });

		coordinator.dispose();
		coordinator.dispose();
		expect(scenes[0]!.destroy).toHaveBeenCalledTimes(1);
		mounts.get("black-12")!.resolve();
		await idle;

		expect(mounted).toEqual([]);
		expect(coordinator.currentScene).toBeUndefined();
	});

	it("cleans up and reports a failed mount without rejecting the request", async () => {
		const { coordinator, errors, mounts, scenes } = createHarness();
		const failure = new Error("WebGL unavailable");
		const idle = coordinator.request({ id: "broken" });

		mounts.get("broken")!.reject(failure);
		await expect(idle).resolves.toBeUndefined();

		expect(scenes[0]!.destroy).toHaveBeenCalledTimes(1);
		expect(errors).toEqual([failure]);
		expect(coordinator.currentScene).toBeUndefined();
	});
});
