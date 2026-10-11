import { Prompt } from "@sos/ui";
import clsx from "clsx";
import { createSignal, For } from "solid-js";
import classes from "./App.module.scss";
import { createCompassRotation } from "./utils/use-compass-rotation";

export default function App() {
	const compass = createCompassRotation();
	const [isCalibrationDialogOpen, setIsCalibrationDialogOpen] = createSignal(false);

	return (
		<div ref={compass.bindRoot} class={clsx(classes.root, classes.activity_compass)}>
			<button
				class={classes.calibration}
				aria-label="关于"
				onClick={() => setIsCalibrationDialogOpen(true)}
			/>

			<Prompt.Root
				open={isCalibrationDialogOpen()}
				onOpenChange={setIsCalibrationDialogOpen}
				withChrome
				headerProps={{
					children: () => <Prompt.Title>校准指南针</Prompt.Title>,
				}}
				actions={[
					{
						props: {
							render: (props) => <Prompt.Close {...props} />,
						},
						children: "确定",
					},
				]}
			>
				<div class={classes.calibration_layout}>
					<div class={classes.mipmap__box_bj}>
						<For each={Array.from({ length: 15 })}>{() => <div></div>}</For>
						<div class={classes.mipmap__mobile_phone_calibration}></div>
					</div>
					<p class={classes.style__CalibrationTips}>使用鼠标位置模拟地理方位。</p>
				</div>
			</Prompt.Root>

			<div class={classes.pointer} />
			<div ref={compass.bindCenter} class={classes.compass_container}>
				<div
					class={classes.drawable__compass_dial}
					style={{ transform: `rotate(${compass.highlightAngle()}deg)` }}
				></div>
				<div
					class={classes.drawable__center}
					style={{ transform: `rotate(${compass.highlightAngle()}deg)` }}
				></div>
				<div class={classes.drawable__clockx}></div>
				<div
					class={classes.drawable__compass_arabic_rotation}
					style={{ transform: `rotate(${compass.dialAngle()}deg)` }}
				></div>
				<div
					class={classes.drawable__compass_dial_highlight}
					style={{ transform: `rotate(${compass.highlightAngle()}deg)` }}
				></div>
			</div>

			<div class={classes.direction}>
				{compass.directionName()}
				<span class={classes.style__DirectionValueStyle}> {compass.headingAngle()}°</span>
			</div>

			<div class={classes.location}>
				<span class={classes.loc_text}>成都市成华区</span>
				<span class={classes.drawable__line} />
				<span class={classes.lat_text}>30°40'12" N</span>
				<span class={classes.drawable__line} />
				<span class={classes.log_text}>104°5'38" E</span>
			</div>
		</div>
	);
}
