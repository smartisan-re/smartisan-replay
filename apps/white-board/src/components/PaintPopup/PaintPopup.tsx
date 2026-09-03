import { Radio, RadioGroup } from "@sos/ui/primitive";
import { For } from "solid-js";
import { COLORS } from "../../board/model";
import { ToolPopup } from "../ToolPopup/ToolPopup";
import classes from "./PaintPopup.module.scss";

export interface PaintPopupProps {
	label: string;
	colorIndex: number;
	widthIndex: number;
	onColorIndexChange: (index: number) => void;
	onWidthIndexChange: (index: number) => void;
}

const strokeOptions = [
	{ label: "细度一", className: classes.stroke_first },
	{ label: "细度二", className: classes.stroke_second },
	{ label: "细度三", className: classes.stroke_third },
	{ label: "细度四", className: classes.stroke_fourth },
	{ label: "细度五", className: classes.stroke_fifth },
] as const;

function strokeColor(colorIndex: number) {
	return colorIndex <= 5 ? "#4d4d4d" : (COLORS[colorIndex]?.value ?? "#4d4d4d");
}

export function PaintPopup(props: PaintPopupProps) {
	return (
		<ToolPopup aria-label={props.label}>
			<div class={classes.list_container}>
				<RadioGroup
					class={classes.popup_list}
					aria-label="画笔颜色"
					value={String(props.colorIndex)}
					onValueChange={(value) => props.onColorIndexChange(Number(value))}
				>
					<For each={COLORS}>
						{(color, index) => (
							<Radio.Root
								class={classes.color_view}
								value={String(index())}
								aria-label={color.name}
								style={{ "background-color": color.value }}
							>
								<Radio.Indicator
									class={classes.iv_check}
									data-dark={index() <= 2 ? "" : undefined}
								/>
							</Radio.Root>
						)}
					</For>
				</RadioGroup>
				<div class={classes.dashLine} aria-hidden="true" />
				<RadioGroup
					class={classes.stroke_container}
					aria-label="画笔粗细"
					value={String(props.widthIndex)}
					onValueChange={(value) => props.onWidthIndexChange(Number(value))}
					style={{ color: strokeColor(props.colorIndex) }}
				>
					<For each={strokeOptions}>
						{(option, index) => (
							<Radio.Root
								class={option.className}
								value={String(index())}
								aria-label={option.label}
							/>
						)}
					</For>
				</RadioGroup>
			</div>
		</ToolPopup>
	);
}
