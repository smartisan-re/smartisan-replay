import { defineRoute } from "@sos/router";
import { ListContentItem, TabletColumnsLayout } from "@sos/ui";
import classes from "./index.module.scss";

export const route = defineRoute("/about");

declare module "@sos/app-settings/router.api.ts" {
	interface SettingsRouteRegistry {
		about: typeof route;
	}
}

export default function AboutRoute() {
	// @ts-ignore
	return (
		<div class={classes.root}>
			<TabletColumnsLayout.TitleBar.Root class={classes.view_title}>
				关于
			</TabletColumnsLayout.TitleBar.Root>
			<div class={classes.about_root}>
				<div>
					<ListContentItem
						content={
							<div class={classes.about}>
								<div class={classes.about_logo} />
								<p class={classes.about_logo_os_vertion}>Recreated with ❤️</p>
							</div>
						}
						endSection={<span />}
					/>
				</div>

				<div class={classes.list}>
					<ListContentItem
						defaultContent={{ title: "Github" }}
						// @ts-expect-error
						render="a"
						href="https://github.com/smartisan-re/smartisan-replay"
						target="_blank"
					/>
				</div>
			</div>
		</div>
	);
}
