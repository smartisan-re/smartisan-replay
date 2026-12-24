import { showBootScreen } from "./boot-screen/client";
import classes from "./boot-screen/index.module.scss";

const bootScreen = document.querySelector<HTMLElement>(`.${classes.bootScreen}`);
if (bootScreen) {
	const desktopReady = import("../../src/index.tsx");
	void showBootScreen(bootScreen, desktopReady);
}
