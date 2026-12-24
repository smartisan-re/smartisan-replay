import { createEffect, createSignal, onCleanup, onMount } from "solid-js";

export function useScreenWakeLock() {
	const supported = "wakeLock" in navigator;
	const [enabled, setEnabled] = createSignal(false);
	const [visible, setVisible] = createSignal(document.visibilityState === "visible");

	onMount(() => {
		const updateVisibility = () => setVisible(document.visibilityState === "visible");
		document.addEventListener("visibilitychange", updateVisibility);
		onCleanup(() => document.removeEventListener("visibilitychange", updateVisibility));
	});

	createEffect(() => {
		if (!supported || !enabled() || !visible()) return;

		let disposed = false;
		let lock: WakeLockSentinel | undefined;
		onCleanup(() => {
			disposed = true;
			void lock?.release();
		});

		void navigator.wakeLock.request("screen").then(
			(sentinel) => {
				// 申请完成前可能已关闭、切到后台或离开路由。
				if (disposed) {
					void sentinel.release();
					return;
				}
				lock = sentinel;
				sentinel.addEventListener(
					"release",
					() => {
						// 后台释放保留开关；前台被系统撤销则同步关闭。
						if (!disposed && document.visibilityState === "visible") setEnabled(false);
					},
					{ once: true },
				);
			},
			(error) => {
				if (disposed) return;
				setEnabled(false);
				console.warn("无法开启屏幕常亮", error);
			},
		);
	});

	return { supported, enabled, toggle: () => setEnabled((current) => !current) };
}
