import clsx from "clsx";
import { createMemo, createSignal, type JSX, splitProps, untrack } from "solid-js";
import classes from "./WorldClockDial.module.scss";

interface WorldClockDialProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
	/** 实际时间的秒计数，用于区分正常走秒和时间跳变。 */
	secondTick: number;
	/** 指针角度，单位为度。 */
	handAngles: {
		hour: number;
		minute: number;
		second: number;
	};
	"data-variant"?: "light" | "dark";
	bomb?: boolean;
}

interface SecondHandMotion {
	tick: number;
	angle: number;
	animate: boolean;
}

export default function WorldClockDial(props: WorldClockDialProps) {
	const [local, attributes] = splitProps(props, [
		"secondTick",
		"handAngles",
		"bomb",
		"class",
		"style",
	]);
	const [resetTick, setResetTick] = createSignal<number | null>(null);
	const secondMotion = createMemo<SecondHandMotion>((previous) => {
		const tick = local.secondTick;
		const animate = resetTick() !== tick && previous !== undefined && tick === previous.tick + 1;
		return {
			tick,
			// 354° → 360° 转完后再归零，首次显示或时间跳变直接校准。
			angle: animate ? previous.angle + 6 : untrack(() => local.handAngles.second),
			animate,
		};
	});

	function handleSecondHandTransitionEnd(event: TransitionEvent) {
		// 指针和阴影各发一次事件，只处理指针的旋转过渡。
		if (event.propertyName !== "rotate" || event.pseudoElement !== "::after") return;
		const motion = secondMotion();
		if (motion.animate && motion.angle > 0 && motion.angle % 360 === 0) {
			setResetTick(motion.tick);
		}
	}
	const clockStyle = createMemo(() => {
		const handStyle = {
			"--hour-hand-angle": `${local.handAngles.hour}deg`,
			"--minute-hand-angle": `${local.handAngles.minute}deg`,
			"--sec-hand-angle": `${secondMotion().angle}deg`,
		};
		return typeof local.style === "string"
			? `${local.style};${Object.entries(handStyle)
					.map(([name, value]) => `${name}:${value}`)
					.join(";")}`
			: { ...local.style, ...handStyle };
	});

	return (
		<div
			{...attributes}
			class={clsx(classes.root, local.class)}
			aria-hidden="true"
			data-bomb={local.bomb ? "" : undefined}
			data-second-motion={secondMotion().animate ? "step" : "snap"}
			style={clockStyle()}
		>
			<div class={classes.face} />
			<div class={classes.hourHand} />
			<div class={classes.minuteHand} />
			<div class={classes.center} />
			<div class={classes.secondHand} onTransitionEnd={handleSecondHandTransitionEnd} />
			<div class={classes.centerCap} />
		</div>
	);
}
