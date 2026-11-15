export interface MountableScene {
	mount(host: HTMLElement): Promise<void>;
	destroy(): void;
}

export interface LatestSceneMountCoordinatorOptions<Configuration, Scene extends MountableScene> {
	readonly host: HTMLElement;
	createScene(configuration: Readonly<Configuration>): Scene;
	onMountError(error: unknown): void;
	onSceneMounted?(scene: Scene, configuration: Readonly<Configuration>): void;
}

interface ActiveScene<Scene> {
	readonly scene: Scene;
	destroyed: boolean;
}

/**
 * Serializes expensive scene initialization while retaining only the latest
 * immutable configuration. A superseded mount is destroyed immediately; the
 * scene's async mount contract is responsible for observing that cancellation.
 */
export class LatestSceneMountCoordinator<Configuration, Scene extends MountableScene> {
	private active: ActiveScene<Scene> | undefined;
	private disposed = false;
	private drainPromise: Promise<void> | undefined;
	private readonly options: LatestSceneMountCoordinatorOptions<Configuration, Scene>;
	private pendingConfiguration: Readonly<Configuration> | undefined;

	constructor(options: LatestSceneMountCoordinatorOptions<Configuration, Scene>) {
		this.options = options;
	}

	get currentScene(): Scene | undefined {
		return this.active?.destroyed ? undefined : this.active?.scene;
	}

	request(configuration: Readonly<Configuration>): Promise<void> {
		if (this.disposed) return Promise.resolve();
		this.pendingConfiguration = configuration;

		if (this.drainPromise) {
			this.destroyActiveScene();
			return this.drainPromise;
		}

		this.drainPromise = this.drain().finally(() => {
			this.drainPromise = undefined;
		});
		return this.drainPromise;
	}

	dispose() {
		if (this.disposed) return;
		this.disposed = true;
		this.pendingConfiguration = undefined;
		this.destroyActiveScene();
	}

	private async drain() {
		while (!this.disposed && this.pendingConfiguration !== undefined) {
			const configuration = this.pendingConfiguration;
			this.pendingConfiguration = undefined;
			this.destroyActiveScene();

			let active: ActiveScene<Scene> | undefined;
			try {
				active = {
					scene: this.options.createScene(configuration),
					destroyed: false,
				};
				this.active = active;
				await active.scene.mount(this.options.host);
				if (!this.disposed && !active.destroyed && this.active === active) {
					this.options.onSceneMounted?.(active.scene, configuration);
				}
			} catch (error) {
				const canceled = this.disposed || active?.destroyed === true;
				if (active) this.destroyScene(active);
				if (this.active === active) this.active = undefined;
				if (!canceled) this.options.onMountError(error);
			}
		}
	}

	private destroyActiveScene() {
		if (!this.active) return;
		this.destroyScene(this.active);
	}

	private destroyScene(active: ActiveScene<Scene>) {
		if (active.destroyed) return;
		active.destroyed = true;
		active.scene.destroy();
	}
}
