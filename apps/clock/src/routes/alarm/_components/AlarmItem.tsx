import { ContextMenu, Switch } from "@sos/ui";
import { Show } from "solid-js";
import menuClasses from "../../_styles/menu.module.scss";
import classes from "./AlarmItem.module.scss";

interface AlarmItemProps {
	time: string;
	amPm?: "AM" | "PM";
	remaining: string;
	label: string;
	repeat: string;
	checked: boolean;
	onEdit: () => void;
	onDelete: () => void;
	onCheckedChange: (checked: boolean) => void;
}

export default function AlarmItem(props: AlarmItemProps) {
	return (
		<ContextMenu.Root>
			<ContextMenu.Trigger
				render="li"
				class={classes.root}
				data-checked={props.checked ? "" : undefined}
			>
				<button
					type="button"
					class={classes.edit}
					onClick={props.onEdit}
					aria-label={`编辑 ${props.time} ${props.amPm ?? ""} ${props.label}`}
				>
					<span class={classes.timeRow}>
						<span class={classes.time}>{props.time}</span>
						<Show when={props.amPm}>
							<span class={classes.amPm}>{props.amPm}</span>
						</Show>
						<span class={classes.remaining}>{props.remaining}</span>
					</span>
					<span class={classes.details}>
						<span class={classes.label}>{props.label}</span>
						<span class={classes.separator} aria-hidden="true" />
						<span>{props.repeat}</span>
					</span>
				</button>
				<Switch.Root
					class={classes.switch}
					checked={props.checked}
					onCheckedChange={props.onCheckedChange}
					aria-label={`${props.time} ${props.label}`}
				>
					<Switch.Thumb />
				</Switch.Root>
			</ContextMenu.Trigger>
			<ContextMenu.Portal>
				<ContextMenu.Positioner align="start">
					<ContextMenu.Popup>
						<ContextMenu.Item class={menuClasses.delete} onClick={props.onDelete}>
							删除
						</ContextMenu.Item>
					</ContextMenu.Popup>
				</ContextMenu.Positioner>
			</ContextMenu.Portal>
		</ContextMenu.Root>
	);
}
