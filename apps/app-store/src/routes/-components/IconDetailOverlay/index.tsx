import type { Icon } from "@sos/app-app-store/utils/icon-shared";
import IconDetail from "../IconDetail";
import classes from "./index.module.scss";

interface IconDetailOverlayProps {
	icon: Icon;
	onClose: () => void;
}

export default function IconDetailOverlay(props: IconDetailOverlayProps) {
	return (
		<>
			<div class={classes.backdrop} onClick={() => props.onClose()} />
			<div class={classes.panel}>
				<IconDetail
					icon={props.icon}
					onClose={() => props.onClose()}
					class={classes.panelContent}
				/>
			</div>
		</>
	);
}
