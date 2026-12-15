import background from "@sos/app-tnt/components/Background/index.module.scss";
import classes from "./index.module.scss";

const appRoot = document.getElementById("root")!;
const bootScreen = document.querySelector<HTMLElement>(`.${classes.bootScreen}`)!;
const startTimer = setTimeout(startBootScreen, 300);
const minimumDuration = new Promise<void>((resolve) => setTimeout(resolve, 1000));
const desktopReady = import("../../src/index.tsx");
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

void desktopReady.then(async () => {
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
});
