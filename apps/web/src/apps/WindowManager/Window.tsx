import { AlertDialog } from "@workspace-packages/ui";
import { type JSX } from "solid-js";
import { appActions } from "../appStore";
import { windowActions, windowStore } from "../windowStore";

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
			style={{
				position: "absolute",
				left: `${props.x}px`,
				top: `${props.y}px`,
				"z-index": props.zIndex,
			}}
		>
			<div
				style={{
					width: `${props.width}px`,
					height: `${props.height}px`,
					border: props.focused ? "2px solid blue" : "1px solid gray",
				}}
			>
				<div style={{ background: props.focused ? "blue" : "gray", color: "white" }}>
					<span>{props.title}</span>
					<button onClick={() => windowActions.toggleMinimize(props.id)}>最小化</button>
					<button onClick={() => windowActions.toggleMaximize(props.id)}>
						{props.maximized ? "恢复" : "最大化"}
					</button>
					<button onClick={handleClose} style={{ background: "red", color: "white" }}>
						×
					</button>
				</div>
				<div style={{ background: "white", padding: "10px" }}>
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
