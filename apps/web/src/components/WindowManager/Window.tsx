import { AlertDialog } from "@workspace-packages/ui";
import clsx from "clsx";
import { type JSX } from "solid-js";
import { appActions } from "../appStore";
import { windowActions, windowStore } from "../windowStore";
import classes from "./index.module.scss";

interface WindowProps {
	id: string;
	title: string;
	x: number;
	y: number;
	width: number;
	height: number;
	zIndex: number;
	focused: boolean;
	maximized: boolean;
	children?: JSX.Element;
}

export function Window(props: WindowProps) {
	const handleMouseDown = () => {
		windowActions.focusWindow(props.id);
	};

	const handleClose = () => {
		const window = windowStore.windows[props.id];
		if (window) {
			appActions.closeWindowOfApp(window.appInstanceId, props.id);
		}
	};

	return (
		<div
			onMouseDown={handleMouseDown}
			class={classes.root}
			style={{
				position: "absolute",
				left: `${props.x}px`,
				top: `${props.y}px`,
				"z-index": props.zIndex,
				width: `${props.width}px`,
				height: `${props.height}px`,
			}}
			{...{
				[`data-${classes.darkVariantAttrName}`]:
					props.width % 3 === 1 ? classes.darkVariantAttrValue : undefined,
				["aria-hidden"]: !props.focused,
			}}
		>
			<div class={clsx(classes.revone_captionbar_mouse_layout)}>
				<button class={classes.revone_captionbar_mouse_return} />
				<div class={classes.revone_captionbar_mouse_title}>{props.title}</div>
				{/* revone_captionview_popupmenu_pin */}
				<button class={classes.revone_captionbar_mouse_pin} aria-label={"钉在最前"} />

				<button class={classes.revone_captionbar_mouse_more} />
				<hr class={classes.revone_captionbar_mouse_split} />
				<button
					class={classes.revone_captionbar_mouse_minimize}
					onClick={() => {
						windowActions.toggleMinimize(props.id);
					}}
				/>
				<button
					class={classes.revone_captionbar_mouse_maximize}
					onClick={() => {
						windowActions.toggleMaximize(props.id);
					}}
				/>
				<button
					class={classes.revone_captionbar_mouse_close}
					onClick={() => {
						windowActions.closeWindow(props.id);
					}}
				/>
			</div>
			<div class={classes.content}>
				<div
					style={{
						"background-color": props.width % 3 === 1 ? "#292929" : "white",
						padding: "10px",
					}}
				>
					<div style={{ display: "flex", gap: "5px", "margin-bottom": "10px" }}>
						<button
							onClick={() => windowActions.updateWindowPosition(props.id, props.x, props.y - 50)}
						>
							↑
						</button>
						<button
							onClick={() => windowActions.updateWindowPosition(props.id, props.x, props.y + 50)}
						>
							↓
						</button>
						<button
							onClick={() => windowActions.updateWindowPosition(props.id, props.x - 50, props.y)}
						>
							←
						</button>
						<button
							onClick={() => windowActions.updateWindowPosition(props.id, props.x + 50, props.y)}
						>
							→
						</button>
						<button
							onClick={() =>
								windowActions.updateWindowSize(props.id, props.width + 100, props.height)
							}
						>
							宽+
						</button>
						<button
							onClick={() =>
								windowActions.updateWindowSize(props.id, props.width - 100, props.height)
							}
						>
							宽-
						</button>
						<button
							onClick={() =>
								windowActions.updateWindowSize(props.id, props.width, props.height + 100)
							}
						>
							高+
						</button>
						<button
							onClick={() =>
								windowActions.updateWindowSize(props.id, props.width, props.height - 100)
							}
						>
							高-
						</button>
					</div>
					{props.children}
					<div style={{ display: "flex", "justify-content": "flex-end" }}>
						<AlertDialog.Root>
							<AlertDialog.Header>测试</AlertDialog.Header>
							<AlertDialog.Body>测试</AlertDialog.Body>
							<AlertDialog.FooterButtonGroup>
								<AlertDialog.FooterButton>1</AlertDialog.FooterButton>
							</AlertDialog.FooterButtonGroup>

							<AlertDialog.FooterButtonGroup>
								<AlertDialog.FooterButton>1</AlertDialog.FooterButton>
								<AlertDialog.FooterButton>2</AlertDialog.FooterButton>
							</AlertDialog.FooterButtonGroup>

							<AlertDialog.FooterButtonGroup>
								<AlertDialog.FooterButton>1</AlertDialog.FooterButton>
								<AlertDialog.FooterButton>2</AlertDialog.FooterButton>
								<AlertDialog.FooterButton>3</AlertDialog.FooterButton>
							</AlertDialog.FooterButtonGroup>

							<AlertDialog.FooterButtonGroup>
								<AlertDialog.FooterButton>1</AlertDialog.FooterButton>
								<AlertDialog.FooterButton>2</AlertDialog.FooterButton>
								<AlertDialog.FooterButton>3</AlertDialog.FooterButton>
								<AlertDialog.FooterButton>4</AlertDialog.FooterButton>
							</AlertDialog.FooterButtonGroup>
						</AlertDialog.Root>
					</div>
				</div>
			</div>
		</div>
	);
}
