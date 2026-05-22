import clsx from "clsx";
import classes from "./index.module.scss";
import { createCompassRotation } from "./utils/use-compass-rotation";

export default function App() {
	const compass = createCompassRotation();

	return (
		<div ref={compass.bindRoot} class={clsx(classes.root, classes.activity_compass)}>
			<button class={classes.calibration} aria-label="关于"></button>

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
				<span class={classes.loc_text}>北京市朝阳区</span>
				<span class={classes.drawable__line} />
				<span class={classes.lat_text}>39°54'17″ N</span>
				<span class={classes.drawable__line} />
				<span class={classes.log_text}>116°23'28″ E</span>
			</div>
		</div>
	);
}
