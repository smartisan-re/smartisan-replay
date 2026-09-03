import Konva from "konva";
import deleteIconUrl from "../resources/icon_edit_delete_normal@xxhdpi.png?url";
import scaleIconUrl from "../resources/icon_edit_expand_normal@xxhdpi.png?url";
import rotateIconUrl from "../resources/icon_edit_rotate_normal@xxhdpi.png?url";
import { normalizeCssPixelsPerDp } from "./DpScale";
import {
	inverseTransformPoint,
	transformPoint,
	transformScale,
	type AffineTransform,
	type BoardPoint,
} from "./model";

export type FloatingImageTarget = "body" | "delete" | "rotate" | "scale";

const BORDER_WIDTH_DP = 3;
const HANDLE_SIZE_DP = 36;
const HANDLE_HIT_SIZE_DP = 48;

function createHandle(url: string, layer: Konva.Layer) {
	const image = new Image();
	const node = new Konva.Image({ image, listening: false, perfectDrawEnabled: false });
	image.addEventListener("load", () => layer.batchDraw(), { once: true });
	image.src = url;
	return node;
}

export class FloatingImage {
	readonly canvas: HTMLCanvasElement;
	readonly width: number;
	readonly height: number;
	readonly #layer: Konva.Layer;
	readonly #imageNode: Konva.Image;
	readonly #borderNode: Konva.Line;
	readonly #deleteNode: Konva.Image;
	readonly #scaleNode: Konva.Image;
	readonly #rotateNode: Konva.Image;
	#transform: AffineTransform;
	#displayScale = 1;
	#cssPixelsPerDp: number;

	constructor(
		layer: Konva.Layer,
		canvas: HTMLCanvasElement,
		transform: AffineTransform,
		cssPixelsPerDp: number,
	) {
		this.#layer = layer;
		this.canvas = canvas;
		this.width = canvas.width;
		this.height = canvas.height;
		this.#transform = { ...transform };
		this.#cssPixelsPerDp = normalizeCssPixelsPerDp(cssPixelsPerDp);
		this.#imageNode = new Konva.Image({
			image: canvas,
			width: this.width,
			height: this.height,
			listening: false,
			perfectDrawEnabled: false,
		});
		this.#borderNode = new Konva.Line({
			closed: true,
			stroke: "#fbc33e",
			strokeWidth: BORDER_WIDTH_DP * this.#cssPixelsPerDp,
			strokeScaleEnabled: false,
			lineJoin: "miter",
			listening: false,
		});
		this.#deleteNode = createHandle(deleteIconUrl, layer);
		this.#scaleNode = createHandle(scaleIconUrl, layer);
		this.#rotateNode = createHandle(rotateIconUrl, layer);
		layer.add(
			this.#imageNode,
			this.#borderNode,
			this.#deleteNode,
			this.#scaleNode,
			this.#rotateNode,
		);
		this.#positionNodes();
		layer.batchDraw();
	}

	get transform() {
		return { ...this.#transform };
	}

	get center() {
		return transformPoint(this.#transform, { x: this.width / 2, y: this.height / 2 });
	}

	setTransform(transform: AffineTransform) {
		this.#transform = { ...transform };
		this.#positionNodes();
		this.#layer.batchDraw();
	}

	setDisplayScale(scale: number) {
		this.#displayScale = Math.max(scale, Number.EPSILON);
		this.#positionControls();
		this.#layer.batchDraw();
	}

	setCssPixelsPerDp(cssPixelsPerDp: number) {
		this.#cssPixelsPerDp = normalizeCssPixelsPerDp(cssPixelsPerDp);
		this.#borderNode.strokeWidth(BORDER_WIDTH_DP * this.#cssPixelsPerDp);
		this.#positionControls();
		this.#layer.batchDraw();
	}

	hitTest(point: Pick<BoardPoint, "x" | "y">): FloatingImageTarget | null {
		const corners = this.#corners();
		const halfHitSize =
			(HANDLE_HIT_SIZE_DP * this.#cssPixelsPerDp) /
			(2 * Math.max(this.#displayScale, Number.EPSILON));
		const handles: readonly [FloatingImageTarget, Pick<BoardPoint, "x" | "y">][] = [
			["delete", corners.bottomLeft],
			["scale", corners.bottomRight],
			["rotate", corners.topRight],
		];
		for (const [target, center] of handles) {
			if (
				Math.abs(point.x - center.x) <= halfHitSize &&
				Math.abs(point.y - center.y) <= halfHitSize
			) {
				return target;
			}
		}

		const local = inverseTransformPoint(this.#transform, point);
		if (!local) return null;
		return local.x >= 0 && local.x <= this.width && local.y >= 0 && local.y <= this.height
			? "body"
			: null;
	}

	destroy() {
		this.#imageNode.destroy();
		this.#borderNode.destroy();
		this.#deleteNode.destroy();
		this.#scaleNode.destroy();
		this.#rotateNode.destroy();
		this.#layer.batchDraw();
	}

	#positionNodes() {
		const scale = transformScale(this.#transform);
		this.#imageNode.position({ x: this.#transform.e, y: this.#transform.f });
		this.#imageNode.scale({ x: scale, y: scale });
		this.#imageNode.rotation((Math.atan2(this.#transform.b, this.#transform.a) * 180) / Math.PI);
		const corners = this.#corners();
		this.#borderNode.points([
			corners.topLeft.x,
			corners.topLeft.y,
			corners.topRight.x,
			corners.topRight.y,
			corners.bottomRight.x,
			corners.bottomRight.y,
			corners.bottomLeft.x,
			corners.bottomLeft.y,
		]);
		this.#positionControls(corners);
	}

	#positionControls(corners = this.#corners()) {
		const size =
			(HANDLE_SIZE_DP * this.#cssPixelsPerDp) / Math.max(this.#displayScale, Number.EPSILON);
		this.#positionHandle(this.#deleteNode, corners.bottomLeft, size);
		this.#positionHandle(this.#scaleNode, corners.bottomRight, size);
		this.#positionHandle(this.#rotateNode, corners.topRight, size);
	}

	#positionHandle(node: Konva.Image, center: Pick<BoardPoint, "x" | "y">, size: number) {
		node.position({ x: center.x - size / 2, y: center.y - size / 2 });
		node.size({ width: size, height: size });
	}

	#corners() {
		return {
			topLeft: transformPoint(this.#transform, { x: 0, y: 0 }),
			topRight: transformPoint(this.#transform, { x: this.width, y: 0 }),
			bottomRight: transformPoint(this.#transform, { x: this.width, y: this.height }),
			bottomLeft: transformPoint(this.#transform, { x: 0, y: this.height }),
		};
	}
}
