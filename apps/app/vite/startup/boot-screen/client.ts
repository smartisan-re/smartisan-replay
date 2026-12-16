import background from "@sos/app-tnt/components/Background/index.module.scss";
import classes from "./index.module.scss";

export async function showBootScreen(bootScreen: HTMLElement, desktopReady: Promise<unknown>) {
	const appRoot = document.getElementById("root")!;
	const startTimer = setTimeout(startBootScreen, 300);
	const minimumDuration = new Promise<void>((resolve) => setTimeout(resolve, 1000));
	const wallpaper = new Image();
	wallpaper.src = background.wallpaper!.replace(/^url\(["']?|["']?\)$/g, "");
	const wallpaperReady = wallpaper.decode().catch(() => undefined);

	function startBootScreen() {
		appRoot.setAttribute("data-booting", "");
		appRoot.setAttribute("inert", "");
		appRoot.setAttribute("aria-hidden", "true");
		bootScreen.setAttribute("role", "status");
		bootScreen.setAttribute("aria-label", "正在启动");
		bootScreen.setAttribute("data-starting", "");
	}

	function removeBootScreen() {
		bootScreen.remove();
		appRoot.removeAttribute("data-booting");
		appRoot.removeAttribute("inert");
		appRoot.removeAttribute("aria-hidden");
	}

	await desktopReady;
	clearTimeout(startTimer);
	if (!bootScreen.hasAttribute("data-starting")) {
		bootScreen.remove();
		return;
	}

	await Promise.all([minimumDuration, wallpaperReady]);
	bootScreen.addEventListener("animationend", (event) => {
		if (event.animationName === classes.bootEnding) removeBootScreen();
	});
	bootScreen.setAttribute("data-ending", "");
}
