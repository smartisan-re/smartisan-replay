import Konva from "konva";
import { normalizeCssPixelsPerDp } from "./DpScale";
import { clamp, type BoardPoint } from "./model";

const STROKE_WIDTH_DP = 2;
const DASH_DP = [3, 8.34];
const WHITE_PHASE_DP = 0;
const BLUE_PHASE_DP = 5.67;
const WHITE_ALPHA = 66;
const BLUE_ALPHA = 255;
const PHASE_STEP_PER_FRAME = 0.112;
const WHITE_ALPHA_STEP_PER_FRAME = 6;
const BLUE_ALPHA_STEP_PER_FRAME = 21;
const FRAME_DURATION = 1000 / 60;

function approach(value: number, target: number, amount: number) {
	if (value < target) return Math.min(value + amount, target);
	return Math.max(value - amount, target);
}

export class LassoOutline {
	readonly #whiteLine: Konva.Line;
	readonly #blueLine: Konva.Line;
	readonly #animation: Konva.Animation | null;
	#moving = false;
	#whiteAlpha = WHITE_ALPHA;
	#blueAlpha = BLUE_ALPHA;
	#whitePhaseDp = WHITE_PHASE_DP;
	#bluePhaseDp = BLUE_PHASE_DP;
	#cssPixelsPerDp: number;

	constructor(
		parent: Konva.Group | Konva.Layer,
		layer: Konva.Layer,
		points: readonly Pick<BoardPoint, "x" | "y">[],
		closed: boolean,
		animated: boolean,
		cssPixelsPerDp: number,
	) {
		this.#cssPixelsPerDp = normalizeCssPixelsPerDp(cssPixelsPerDp);
		const common = {
			points: points.flatMap((point) => [point.x, point.y]),
			closed,
			strokeWidth: STROKE_WIDTH_DP * this.#cssPixelsPerDp,
			strokeScaleEnabled: false,
			dash: DASH_DP.map((value) => value * this.#cssPixelsPerDp),
			lineCap: "round" as const,
			lineJoin: "miter" as const,
			listening: false,
		};
		this.#whiteLine = new Konva.Line({
			...common,
			stroke: "#ffffff",
			opacity: WHITE_ALPHA / 255,
			dashOffset: WHITE_PHASE_DP * this.#cssPixelsPerDp,
		});
		this.#blueLine = new Konva.Line({
			...common,
			stroke: "#5c89f2",
			opacity: 1,
			dashOffset: BLUE_PHASE_DP * this.#cssPixelsPerDp,
		});
		parent.add(this.#whiteLine, this.#blueLine);

		this.#animation = animated
			? new Konva.Animation((frame) => this.#animate(frame.timeDiff), layer)
			: null;
		this.#animation?.start();
	}

	setPoints(points: readonly Pick<BoardPoint, "x" | "y">[]) {
		const flatPoints = points.flatMap((point) => [point.x, point.y]);
		this.#whiteLine.points(flatPoints);
		this.#blueLine.points(flatPoints);
	}

	setMoving(moving: boolean) {
		this.#moving = moving;
	}

	setCssPixelsPerDp(cssPixelsPerDp: number) {
		const nextValue = normalizeCssPixelsPerDp(cssPixelsPerDp);
		if (nextValue === this.#cssPixelsPerDp) return;
		this.#cssPixelsPerDp = nextValue;
		this.#applyDpScale();
		this.#whiteLine.getLayer()?.batchDraw();
	}

	destroy() {
		this.#animation?.stop();
		this.#whiteLine.destroy();
		this.#blueLine.destroy();
	}

	#animate(timeDiff: number) {
		const frameScale = clamp(timeDiff / FRAME_DURATION, 0, 6);
		let changed = false;
		if (!this.#moving) {
			const phaseDelta = PHASE_STEP_PER_FRAME * frameScale;
			this.#whitePhaseDp -= phaseDelta;
			this.#bluePhaseDp -= phaseDelta;
			this.#whiteLine.dashOffset(this.#whitePhaseDp * this.#cssPixelsPerDp);
			this.#blueLine.dashOffset(this.#bluePhaseDp * this.#cssPixelsPerDp);
			changed = true;
		}

		const targetWhiteAlpha = this.#moving ? 0 : WHITE_ALPHA;
		const targetBlueAlpha = this.#moving ? 0 : BLUE_ALPHA;
		const whiteAlpha = approach(
			this.#whiteAlpha,
			targetWhiteAlpha,
			WHITE_ALPHA_STEP_PER_FRAME * frameScale,
		);
		const blueAlpha = approach(
			this.#blueAlpha,
			targetBlueAlpha,
			BLUE_ALPHA_STEP_PER_FRAME * frameScale,
		);
		if (whiteAlpha !== this.#whiteAlpha || blueAlpha !== this.#blueAlpha) {
			this.#whiteAlpha = whiteAlpha;
			this.#blueAlpha = blueAlpha;
			this.#whiteLine.opacity(whiteAlpha / 255);
			this.#blueLine.opacity(blueAlpha / 255);
			changed = true;
		}
		return changed;
	}

	#applyDpScale() {
		const strokeWidth = STROKE_WIDTH_DP * this.#cssPixelsPerDp;
		const dash = DASH_DP.map((value) => value * this.#cssPixelsPerDp);
		this.#whiteLine.strokeWidth(strokeWidth);
		this.#blueLine.strokeWidth(strokeWidth);
		this.#whiteLine.dash(dash);
		this.#blueLine.dash(dash);
		this.#whiteLine.dashOffset(this.#whitePhaseDp * this.#cssPixelsPerDp);
		this.#blueLine.dashOffset(this.#bluePhaseDp * this.#cssPixelsPerDp);
	}
}
