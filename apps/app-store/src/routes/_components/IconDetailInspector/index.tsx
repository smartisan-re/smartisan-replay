import { Magnifier } from "@sos/app-app-store/components/Magnifier";
import type { Icon } from "@sos/app-app-store/utils/icon-shared.ts";
import { Dialog, Window } from "@sos/ui/primitive";
import { createSignal, onCleanup, onMount } from "solid-js";
import { IconDetailDialog } from "../IconDetailDialog";
import classes from "./index.module.scss";

export default function IconDetailInspector(props: { icon: Icon }) {
	let area!: HTMLDivElement;
	let popup!: HTMLDivElement;
	let magnifyImage!: HTMLImageElement;
	const [popupBounds, setPopupBounds] = createSignal({ x: 0, y: 0, width: 0, height: 0 });
	onMount(() => {
		const observer = new ResizeObserver(() => {
			const areaRect = area.getBoundingClientRect();
			const popupRect = popup.getBoundingClientRect();
			const scale = areaRect.width / area.clientWidth;
			setPopupBounds({
				x: (popupRect.left - areaRect.left) / scale,
				y: (popupRect.top - areaRect.top) / scale,
				width: popupRect.width / scale,
				height: popupRect.height / scale,
			});
		});
		observer.observe(area);
		observer.observe(popup);
		onCleanup(() => observer.disconnect());
	});
	return (
		<Magnifier.SvgRoot
			ref={area}
			class={classes.observationArea}
			render={(props) => <Dialog.Popup {...props} />}
		>
			<IconDetailDialog.Content
				ref={popup}
				class={classes.popup}
				icon={props.icon}
				withMagnifyButton
				magnifyButtonProps={{
					imageRef: (element) => {
						magnifyImage = element;
					},
					render: (props) => (
						<Magnifier.Trigger {...props} animationReference={() => magnifyImage} />
					),
				}}
				titleProps={{ render: (props) => <Dialog.Title {...props} /> }}
				closeButtonProps={{ render: (props) => <Dialog.Close {...props} /> }}
			/>
			<Magnifier.Branch backend="svg">
				<Magnifier.Shell>
					{({ observation }) => (
						<IconDetailDialog.Content
							icon={props.icon}
							style={{
								position: "absolute",
								width: `${popupBounds().width}px`,
								height: `${popupBounds().height}px`,
								zoom: observation().magnification,
								left: `${popupBounds().x - observation().x}px`,
								top: `${popupBounds().y - observation().y}px`,
							}}
						/>
					)}
				</Magnifier.Shell>
			</Magnifier.Branch>
			{import.meta.env.DEV && (
				<Window.TopLayerPortal>
					<Magnifier.Controls />
				</Window.TopLayerPortal>
			)}
			<Magnifier.Branch backend="webgpu">
				<Window.TopLayerPortal>
					<Magnifier.Shell />
				</Window.TopLayerPortal>
			</Magnifier.Branch>
		</Magnifier.SvgRoot>
	);
}
