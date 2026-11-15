import classes from "@sos/app-lock-screen/App.module.scss";
import LockScreen680New from "@sos/app-lock-screen/components/LockScreen680New/LockScreen680New";
import LockScreen720 from "@sos/app-lock-screen/components/LockScreen720/LockScreen720";
import LockScreen853 from "@sos/app-lock-screen/components/LockScreen853/LockScreen853";
import LockScreenClassic from "@sos/app-lock-screen/components/LockScreenClassic/LockScreenClassic";
import { Window853 } from "@sos/ui";
import { Menu } from "@sos/ui/primitive";
import wallpaperDarwinWhiteUrl from "@sos/wallpapers/drawable-xxhdpi/Darwin_white.jpg?url";
import wallpaperLockscreen11Url from "@sos/wallpapers/drawable-xxhdpi/smartisan_lockscreen_11.jpg?url";
import { createSignal, Match, Switch } from "solid-js";

export default function App() {
	const [lockScreen, setLockScreen] = createSignal("853");
	return (
		<>
			<Window853.MoreMenuPortal>
				<Menu.RadioGroup value={lockScreen()} onValueChange={setLockScreen}>
					<Menu.GroupLabel class={classes.groupLabel}>锁屏样式</Menu.GroupLabel>
					<Window853.Menu.Item
						class={classes.radioItem}
						render={(props) => (
							<Menu.RadioItem {...props} value="853" closeOnClick>
								{props.children}
								<Menu.RadioItemIndicator class={classes.radio} />
							</Menu.RadioItem>
						)}
					>
						坚果 R2 样式
					</Window853.Menu.Item>
					<Window853.Menu.Item
						class={classes.radioItem}
						render={(props) => (
							<Menu.RadioItem {...props} value="720" closeOnClick>
								{props.children}
								<Menu.RadioItemIndicator class={classes.radio} />
							</Menu.RadioItem>
						)}
					>
						坚果 R1 样式
					</Window853.Menu.Item>
					<Window853.Menu.Item
						class={classes.radioItem}
						render={(props) => (
							<Menu.RadioItem {...props} value="classic" closeOnClick>
								{props.children}
								<Menu.RadioItemIndicator class={classes.radio} />
							</Menu.RadioItem>
						)}
					>
						经典样式
					</Window853.Menu.Item>
					<Window853.Menu.Item
						class={classes.radioItem}
						render={(props) => (
							<Menu.RadioItem {...props} value="680New" closeOnClick>
								{props.children}
								<Menu.RadioItemIndicator class={classes.radio} />
							</Menu.RadioItem>
						)}
					>
						隐藏样式
					</Window853.Menu.Item>
				</Menu.RadioGroup>
			</Window853.MoreMenuPortal>

			<Switch>
				<Match when={lockScreen() === "classic"}>
					<LockScreenClassic wallpaperUrl={wallpaperDarwinWhiteUrl} theme="dark" />
				</Match>
				<Match when={lockScreen() === "680New"}>
					<LockScreen680New wallpaperUrl={wallpaperDarwinWhiteUrl} theme="dark" />
				</Match>
				<Match when={lockScreen() === "720"}>
					<LockScreen720 wallpaperUrl={wallpaperLockscreen11Url} theme="dark" />
				</Match>
				<Match when={lockScreen() === "853"}>
					<LockScreen853 wallpaperUrl={wallpaperDarwinWhiteUrl} theme="dark" />
				</Match>
			</Switch>
		</>
	);
}
