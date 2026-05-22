import AppIconGallery from "@sos/app-app-store";
import AppCompass from "@sos/app-compass";
import AppNote from "@sos/app-note";
import AppSettings from "@sos/app-settings";
import { Window } from "@sos/ui";
import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface DesktopProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export default function Desktop(props: DesktopProps): JSX.Element {
	const [local, others] = splitProps(props, ["class"]);

	return (
		<div class={clsx(classes.root, local.class)} {...others}>
			<Window.Root
				defaultOpen={false}
				defaultSize={{ inline: 500, block: 400 }}
				defaultPosition={{ x: 100, y: 100 }}
			>
				<Window.Trigger style={{ background: "orange" }}>便签</Window.Trigger>
				<Window.Portal>
					<Window.Positioner>
						<Window.Popup>
							<Window.Bar.Preset.Regular />
							<Window.Content>
								<AppNote />
							</Window.Content>
							<Window.Resizer />
						</Window.Popup>
					</Window.Positioner>
				</Window.Portal>
			</Window.Root>

			<Window.Root
				defaultOpen={false}
				defaultSize={{ inline: 500, block: 400 }}
				defaultPosition={{ x: 150, y: 150 }}
			>
				<Window.Trigger style={{ background: "orange" }}>设置</Window.Trigger>
				<Window.Portal>
					<Window.Positioner>
						<Window.Popup>
							<Window.Bar.Preset.Regular />
							<Window.Content>
								<AppSettings />
							</Window.Content>
							<Window.Resizer />
						</Window.Popup>
					</Window.Positioner>
				</Window.Portal>
			</Window.Root>

			<Window.Root
				defaultOpen={false}
				defaultSize={{ inline: 500, block: 400 }}
				defaultPosition={{ x: 200, y: 50 }}
			>
				<Window.Trigger style={{ background: "orange" }}>图标</Window.Trigger>
				<Window.Portal>
					<Window.Positioner>
						<Window.Popup>
							<Window.Bar.Preset.Regular />
							<Window.Content>
								<AppIconGallery />
							</Window.Content>
							<Window.Resizer />
						</Window.Popup>
					</Window.Positioner>
				</Window.Portal>
			</Window.Root>

			<Window.Root
				defaultOpen={true}
				defaultSize={{ inline: 500, block: 400 }}
				defaultPosition={{ x: 150, y: 150 }}
			>
				<Window.Trigger style={{ background: "orange" }}>指南针</Window.Trigger>
				<Window.Portal>
					<Window.Positioner>
						<Window.Popup>
							<Window.Bar.Preset.Regular />
							<Window.Content>
								<AppCompass />
							</Window.Content>
							<Window.Resizer />
						</Window.Popup>
					</Window.Positioner>
				</Window.Portal>
			</Window.Root>
		</div>
	);
}
