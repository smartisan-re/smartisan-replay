import Konva from "konva";
import { drawBackground } from "./Background";
import { BrushAssets } from "./BrushAssets";
import { normalizeCssPixelsPerDp } from "./DpScale";
import { FloatingImage, type FloatingImageTarget } from "./FloatingImage";
import { FloatingSelection } from "./FloatingSelection";
import { History } from "./History";
import { LassoOutline } from "./LassoOutline";
import {
	BOARD_SIZE,
	COLORS,
	DOCUMENT_PIXEL_RATIO,
	TOOL_WIDTHS,
	boundsAroundSegment,
	centeredTransform,
	clamp,
	composeWaterWidth,
	documentWidthForScreenSize,
	fitImageSize,
	gesturePointerPair,
	limitRelativeChange,
	markerAlphaFromPressure,
	markerOrientationFromDelta,
	markerSampleSpacing,
	pencilAlphaFromPressure,
	pencilAlphaFromVelocity,
	pointsBounds,
	polygonArea,
	selectionOffsetFromDrag,
	shortestAngleDelta,
	transformSelectionAroundPoint,
	translateTransform,
	wheelDeltaInPixels,
	wheelPanDelta,
	wheelRequestsZoom,
	type AffineTransform,
	type BoardBackground,
	type BoardPoint,
	type DrawingTool,
} from "./model";
import { TileDocument, type TileTransaction } from "./TileDocument";

interface BoardEngineOptions {
	cssPixelsPerDp: number;
	onHistoryChange: (canUndo: boolean, canRedo: boolean, hasContent: boolean) => void;
	onScaleChange: (scale: number) => void;
}

interface PointerState {
	pointerId: number;
	pointerType: string;
	screenX: number;
	screenY: number;
}

interface StrokeState {
	pointerId: number;
	pointerType: string;
	points: BoardPoint[];
	widths: number[];
	velocity: number;
	pressureSupported: boolean;
	pencilPoint: BoardPoint;
	pencilPressure: number;
	pencilAlpha: number;
	pencilAngle: number;
	pencilVelocity: number;
	markerStart: BoardPoint;
	markerPoint: BoardPoint;
	markerPressure: number;
	markerAlpha: number;
	markerOrientation: MarkerOrientation;
	lastPoint: BoardPoint;
	transaction: TileTransaction;
}

interface BrushSample {
	x: number;
	y: number;
	width: number;
}

interface PencilSample {
	x: number;
	y: number;
	alpha: number;
	angle: number;
}

interface MarkerSample {
	x: number;
	y: number;
	alpha: number;
}

type MarkerOrientation = 0 | 1 | 2;

interface LassoState {
	pointerId: number;
	pointerType: string;
	points: BoardPoint[];
	lastPoint: BoardPoint;
	outline: LassoOutline;
}

interface SelectionDragState {
	pointerId: number;
	startX: number;
	startY: number;
	transform: AffineTransform;
	moving: boolean;
}

interface ImageInteractionState {
	pointerId: number;
	target: Exclude<FloatingImageTarget, "delete">;
	startPoint: Pick<BoardPoint, "x" | "y">;
	startTransform: AffineTransform;
	center: Pick<BoardPoint, "x" | "y">;
	startDistance: number;
	startAngle: number;
}

interface PanState {
	pointerId: number;
	startX: number;
	startY: number;
	stageX: number;
	stageY: number;
}

interface CameraGestureState {
	kind: "camera";
	pointerIds: [number, number];
	startDistance: number;
	startScale: number;
	anchorX: number;
	anchorY: number;
}

interface ObjectGestureState {
	kind: "image" | "selection";
	pointerIds: [number, number];
	previousDistance: number;
	previousAngle: number;
	startTransform: AffineTransform;
}

type GestureState = CameraGestureState | ObjectGestureState;

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 5;
const MARKER_ORIENTATION_THRESHOLD = 8;

function distance(x1: number, y1: number, x2: number, y2: number) {
	return Math.hypot(x2 - x1, y2 - y1);
}

function pointerAngle(first: PointerState, second: PointerState) {
	return Math.atan2(second.screenY - first.screenY, second.screenX - first.screenX);
}

function deterministicAngle(x: number, y: number) {
	const value = Math.sin(x * 12.9898 + y * 78.233) * 43_758.5453;
	return (value - Math.floor(value)) * 360;
}

function angleDifference(first: number, second: number) {
	return Math.abs(((first - second + 540) % 360) - 180);
}

function nextPencilAngle(x: number, y: number, previous: number) {
	let angle = deterministicAngle(x, y);
	while (angleDifference(angle, previous) < 30) angle = (angle + 137.5) % 360;
	return angle;
}

function interpolate(from: number, to: number, progress: number) {
	return from + (to - from) * progress;
}

export class BoardEngine {
	readonly #container: HTMLDivElement;
	readonly #stage: Konva.Stage;
	readonly #backgroundLayer = new Konva.Layer({ listening: false });
	readonly #backgroundNode = new Konva.Shape({
		sceneFunc: (context) => drawBackground(context, this.#background, BOARD_SIZE, BOARD_SIZE),
		listening: false,
	});
	readonly #tileLayer = new Konva.Layer({ listening: false });
	readonly #overlayLayer = new Konva.Layer({
		listening: false,
		clipX: 0,
		clipY: 0,
		clipWidth: BOARD_SIZE,
		clipHeight: BOARD_SIZE,
	});
	readonly #document: TileDocument;
	readonly #history: History;
	readonly #assets = new BrushAssets();
	readonly #events = new AbortController();
	readonly #resizeObserver: ResizeObserver;
	readonly #pointers = new Map<number, PointerState>();
	readonly #onHistoryChange: BoardEngineOptions["onHistoryChange"];
	readonly #onScaleChange: (scale: number) => void;

	#tool: DrawingTool = "whiteboard";
	#colorIndex = 13;
	#widthIndex = 2;
	#stroke: StrokeState | null = null;
	#lasso: LassoState | null = null;
	#selection: FloatingSelection | null = null;
	#selectionDrag: SelectionDragState | null = null;
	#floatingImage: FloatingImage | null = null;
	#imageInteraction: ImageInteractionState | null = null;
	#pan: PanState | null = null;
	#gesture: GestureState | null = null;
	#suppressTouchDrawing = false;
	#activePenId: number | null = null;
	#cameraInitialized = false;
	#initialCameraScale = 1;
	#background: BoardBackground = "white";
	#canUndo = false;
	#canRedo = false;
	#brushAssetsReady = false;
	#devicePixelRatio = window.devicePixelRatio || 1;
	#cssPixelsPerDp: number;

	constructor(container: HTMLDivElement, options: BoardEngineOptions) {
		this.#container = container;
		this.#cssPixelsPerDp = normalizeCssPixelsPerDp(options.cssPixelsPerDp);
		this.#onHistoryChange = options.onHistoryChange;
		this.#onScaleChange = options.onScaleChange;
		Konva.pixelRatio = this.#devicePixelRatio;
		this.#stage = new Konva.Stage({ container, width: 1, height: 1 });
		this.#stage.add(this.#backgroundLayer, this.#tileLayer, this.#overlayLayer);

		this.#backgroundLayer.add(this.#backgroundNode);
		this.#document = new TileDocument(this.#tileLayer);
		this.#history = new History(this.#document, (canUndo, canRedo) => {
			this.#canUndo = canUndo;
			this.#canRedo = canRedo;
			this.#notifyHistoryChange();
		});

		const content = this.#stage.content;
		content.style.touchAction = "none";
		content.style.userSelect = "none";
		this.#installEvents(content);
		this.#resizeObserver = new ResizeObserver(() => this.#resize());
		this.#resizeObserver.observe(container);
		this.#resize();
		void this.#assets.load().then(
			() => {
				this.#brushAssetsReady = true;
			},
			(error: unknown) => {
				console.error("Failed to load original whiteboard brush assets", error);
			},
		);
	}

	setTool(tool: DrawingTool) {
		if (tool !== this.#tool) {
			this.#cancelStroke();
			this.#cancelLassoDrawing();
			this.#commitSelection();
			this.#commitImage();
		}
		this.#tool = tool;
		this.#widthIndex = clamp(this.#widthIndex, 0, TOOL_WIDTHS[tool].length - 1);
	}

	setColorIndex(index: number) {
		this.#colorIndex = clamp(index, 0, COLORS.length - 1);
	}

	setWidthIndex(index: number) {
		this.#widthIndex = clamp(index, 0, TOOL_WIDTHS[this.#tool].length - 1);
	}

	setBackground(background: BoardBackground) {
		this.#background = background;
		this.#backgroundLayer.batchDraw();
	}

	setCssPixelsPerDp(cssPixelsPerDp: number) {
		const nextValue = normalizeCssPixelsPerDp(cssPixelsPerDp);
		if (nextValue === this.#cssPixelsPerDp) return;
		this.#cssPixelsPerDp = nextValue;
		this.#lasso?.outline.setCssPixelsPerDp(nextValue);
		this.#selection?.setCssPixelsPerDp(nextValue);
		this.#floatingImage?.setCssPixelsPerDp(nextValue);
	}

	insertImage(image: CanvasImageSource, sourceWidth: number, sourceHeight: number) {
		if (sourceWidth <= 0 || sourceHeight <= 0) throw new Error("The selected image is empty");
		this.#cancelStroke();
		this.#cancelLassoDrawing();
		this.#commitSelection();
		this.#cancelImageInteraction();
		this.#commitImage();

		const visibleBounds = this.#visibleBoardBounds();
		const size = fitImageSize(sourceWidth, sourceHeight, visibleBounds);
		const canvas = document.createElement("canvas");
		canvas.width = size.width;
		canvas.height = size.height;
		const context = canvas.getContext("2d");
		if (!context) throw new Error("Canvas 2D is unavailable");
		context.imageSmoothingEnabled = true;
		context.imageSmoothingQuality = "high";
		context.drawImage(image, 0, 0, size.width, size.height);
		this.#floatingImage = new FloatingImage(
			this.#overlayLayer,
			canvas,
			centeredTransform(size.width, size.height, visibleBounds),
			this.#cssPixelsPerDp,
		);
		this.#updateFloatingImageDisplayScale();
		this.#notifyHistoryChange();
	}

	undo() {
		this.#cancelStroke();
		this.#cancelLassoDrawing();
		this.#commitSelection();
		this.#commitImage();
		this.#history.undo();
	}

	redo() {
		this.#cancelStroke();
		this.#cancelLassoDrawing();
		this.#commitSelection();
		this.#commitImage();
		this.#history.redo();
	}

	clear() {
		this.#cancelStroke();
		this.#cancelLassoDrawing();
		this.#commitSelection();
		this.#commitImage();
		const transaction = this.#document.beginTransaction();
		this.#document.clear(transaction);
		this.#history.push(this.#document.commit(transaction));
	}

	exportPng() {
		this.#cancelStroke();
		this.#cancelLassoDrawing();
		this.#commitSelection();
		this.#commitImage();
		return this.#document.exportPng(this.#background);
	}

	destroy() {
		this.#cancelStroke();
		this.#cancelLassoDrawing();
		this.#cancelSelection();
		this.#cancelImage();
		this.#events.abort();
		this.#resizeObserver.disconnect();
		this.#document.destroy();
		this.#stage.destroy();
	}

	#installEvents(content: HTMLDivElement) {
		const signal = this.#events.signal;
		content.addEventListener("pointerdown", this.#onPointerDown, { signal });
		content.addEventListener("pointermove", this.#onPointerMove, { signal });
		content.addEventListener("pointerup", this.#onPointerUp, { signal });
		content.addEventListener("pointercancel", this.#onPointerCancel, { signal });
		content.addEventListener("lostpointercapture", this.#onPointerCancel, { signal });
		content.addEventListener("wheel", this.#onWheel, { passive: false, signal });
		content.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });
		window.addEventListener("keydown", this.#onKeyDown, { signal });
		window.addEventListener("blur", this.#onBlur, { signal });
		window.addEventListener("resize", () => this.#resize(), { signal });
	}

	#onPointerDown = (event: PointerEvent) => {
		if (event.pointerType === "mouse" && event.button !== 0 && event.button !== 2) return;
		event.preventDefault();
		this.#stage.content.setPointerCapture(event.pointerId);
		this.#updatePointer(event);

		if (event.pointerType === "touch" && this.#activePenId !== null) return;

		if (event.pointerType === "pen") {
			this.#activePenId = event.pointerId;
			this.#cancelGesture();
			this.#cancelSelectionDrag();
			this.#cancelImageInteraction();
			if (this.#stroke?.pointerType === "touch") this.#cancelStroke();
			if (this.#lasso?.pointerType === "touch") this.#cancelLassoDrawing();
			this.#suppressTouchDrawing = true;
		}

		const touchPointers = this.#touchPointers();
		if (event.pointerType === "touch" && touchPointers.length >= 2) {
			this.#beginTouchGesture(touchPointers[0]!, touchPointers[1]!);
			return;
		}

		if (event.pointerType === "mouse" && event.button === 2) {
			const pointer = this.#pointers.get(event.pointerId)!;
			this.#pan = {
				pointerId: event.pointerId,
				startX: pointer.screenX,
				startY: pointer.screenY,
				stageX: this.#stage.x(),
				stageY: this.#stage.y(),
			};
			return;
		}

		if (event.pointerType === "touch" && this.#suppressTouchDrawing) return;
		if (this.#floatingImage) {
			this.#startImageInteraction(event);
			return;
		}
		if (this.#tool === "lasso") {
			this.#startLassoInteraction(event);
			return;
		}
		this.#startStroke(event);
	};

	#onPointerMove = (event: PointerEvent) => {
		if (!this.#pointers.has(event.pointerId)) return;
		event.preventDefault();
		this.#updatePointer(event);

		if (this.#gesture) {
			this.#updateGesture();
			return;
		}

		if (this.#pan?.pointerId === event.pointerId) {
			const pointer = this.#pointers.get(event.pointerId)!;
			this.#stage.position({
				x: this.#pan.stageX + pointer.screenX - this.#pan.startX,
				y: this.#pan.stageY + pointer.screenY - this.#pan.startY,
			});
			this.#updateTileDisplayScale();
			this.#drawLayers();
			return;
		}

		if (this.#selectionDrag?.pointerId === event.pointerId) {
			this.#updateSelectionDrag(event);
			return;
		}

		if (this.#imageInteraction?.pointerId === event.pointerId) {
			this.#updateImageInteraction(event);
			return;
		}

		if (this.#lasso?.pointerId === event.pointerId) {
			const samples = event.getCoalescedEvents?.() ?? [event];
			for (const sample of samples.length > 0 ? samples : [event]) this.#appendLasso(sample);
			return;
		}

		if (this.#stroke?.pointerId !== event.pointerId) return;
		const samples = event.getCoalescedEvents?.() ?? [event];
		for (const sample of samples.length > 0 ? samples : [event]) this.#appendStroke(sample);
	};

	#onPointerUp = (event: PointerEvent) => {
		if (!this.#pointers.has(event.pointerId)) return;
		event.preventDefault();
		this.#updatePointer(event);
		if (this.#gesture?.pointerIds.includes(event.pointerId)) this.#updateGesture();
		if (this.#selectionDrag?.pointerId === event.pointerId) {
			this.#updateSelectionDrag(event);
			this.#selection?.setMoving(false);
			this.#selectionDrag = null;
		}
		if (this.#imageInteraction?.pointerId === event.pointerId) {
			this.#updateImageInteraction(event);
			this.#imageInteraction = null;
		}
		if (this.#lasso?.pointerId === event.pointerId) {
			this.#appendLasso(event);
			this.#finishLasso();
		}
		if (this.#stroke?.pointerId === event.pointerId) {
			this.#appendStroke(event);
			this.#finishStroke();
		}
		if (this.#pan?.pointerId === event.pointerId) this.#pan = null;
		this.#releasePointer(event.pointerId);
	};

	#onPointerCancel = (event: PointerEvent) => {
		if (!this.#pointers.has(event.pointerId)) return;
		if (this.#stroke?.pointerId === event.pointerId) this.#cancelStroke();
		if (this.#lasso?.pointerId === event.pointerId) this.#cancelLassoDrawing();
		if (this.#selectionDrag?.pointerId === event.pointerId) this.#cancelSelectionDrag();
		if (this.#imageInteraction?.pointerId === event.pointerId) this.#cancelImageInteraction();
		if (this.#pan?.pointerId === event.pointerId) this.#pan = null;
		this.#releasePointer(event.pointerId, true);
	};

	#onWheel = (event: WheelEvent) => {
		event.preventDefault();
		const deltaX = wheelDeltaInPixels(event.deltaX, event.deltaMode, this.#stage.width());
		const deltaY = wheelDeltaInPixels(event.deltaY, event.deltaMode, this.#stage.height());
		if (!wheelRequestsZoom(event.metaKey, event.ctrlKey)) {
			const pan = wheelPanDelta(deltaX, deltaY, event.shiftKey);
			this.#stage.position({
				x: this.#stage.x() - pan.x,
				y: this.#stage.y() - pan.y,
			});
			this.#updateTileDisplayScale();
			this.#drawLayers();
			return;
		}

		const screen = this.#screenPoint(event.clientX, event.clientY);
		const oldScale = this.#stage.scaleX();
		const factor = Math.exp(-deltaY * 0.0015);
		const newScale = clamp(oldScale * factor, MIN_ZOOM, MAX_ZOOM);
		const boardX = (screen.x - this.#stage.x()) / oldScale;
		const boardY = (screen.y - this.#stage.y()) / oldScale;
		this.#stage.scale({ x: newScale, y: newScale });
		this.#stage.position({
			x: screen.x - boardX * newScale,
			y: screen.y - boardY * newScale,
		});
		this.#notifyScaleChange();
		this.#updateTileDisplayScale();
		this.#drawLayers();
	};

	#onKeyDown = (event: KeyboardEvent) => {
		if (event.defaultPrevented) return;
		const target = event.target as HTMLElement | null;
		const isEditing = target?.matches("input, select, textarea, [contenteditable='true']");
		if (!isEditing && event.code === "Escape" && this.#floatingImage) {
			event.preventDefault();
			this.#cancelImage();
		} else if (!isEditing && event.code === "Escape" && (this.#lasso || this.#selection)) {
			event.preventDefault();
			this.#cancelLassoDrawing();
			this.#cancelSelection();
		} else if (!isEditing && event.code === "Enter" && this.#floatingImage) {
			event.preventDefault();
			this.#commitImage();
		} else if (!isEditing && event.code === "Enter" && this.#selection) {
			event.preventDefault();
			this.#commitSelection();
		} else if (
			!isEditing &&
			(event.code === "Delete" || event.code === "Backspace") &&
			(this.#selection || this.#floatingImage)
		) {
			event.preventDefault();
			if (this.#floatingImage) this.#cancelImage();
			else this.#deleteSelection();
		}
	};

	#onBlur = () => {
		this.#cancelStroke();
		this.#cancelLassoDrawing();
		this.#cancelSelectionDrag();
		this.#cancelImageInteraction();
		this.#pan = null;
		this.#cancelGesture();
		this.#pointers.clear();
		this.#activePenId = null;
		this.#suppressTouchDrawing = false;
	};

	#startLassoInteraction(event: PointerEvent) {
		const point = this.#boardPoint(event);
		const selection = this.#selection;
		if (selection) {
			if (selection.contains(point)) {
				this.#selectionDrag = {
					pointerId: event.pointerId,
					startX: point.x,
					startY: point.y,
					transform: selection.transform,
					moving: false,
				};
			} else {
				this.#commitSelection();
			}
			return;
		}
		if (!this.#isInsideBoard(point)) return;

		const outline = new LassoOutline(
			this.#overlayLayer,
			this.#overlayLayer,
			[point],
			false,
			false,
			this.#cssPixelsPerDp,
		);
		this.#lasso = {
			pointerId: event.pointerId,
			pointerType: event.pointerType,
			points: [point],
			lastPoint: point,
			outline,
		};
		this.#overlayLayer.batchDraw();
	}

	#appendLasso(event: PointerEvent) {
		const lasso = this.#lasso;
		if (!lasso) return;
		const rawPoint = this.#boardPoint(event);
		const point = {
			...rawPoint,
			x: clamp(rawPoint.x, 0, BOARD_SIZE),
			y: clamp(rawPoint.y, 0, BOARD_SIZE),
		};
		if (
			distance(point.x, point.y, lasso.lastPoint.x, lasso.lastPoint.y) * this.#stage.scaleX() <
			0.75
		) {
			return;
		}
		lasso.points.push(point);
		lasso.lastPoint = point;
		lasso.outline.setPoints(lasso.points);
		this.#overlayLayer.batchDraw();
	}

	#finishLasso() {
		const lasso = this.#lasso;
		if (!lasso) return;
		this.#lasso = null;
		lasso.outline.destroy();
		this.#overlayLayer.batchDraw();
		if (lasso.points.length < 3) return;

		const bounds = pointsBounds(lasso.points);
		const scale = this.#stage.scaleX();
		if (
			polygonArea(lasso.points) * scale * scale < 16 ||
			(bounds.right - bounds.left) * scale < 4 ||
			(bounds.bottom - bounds.top) * scale < 4
		) {
			return;
		}

		const fragments = this.#document.extractSelection(lasso.points, bounds);
		if (fragments.length === 0) return;
		const transaction = this.#document.beginTransaction();
		this.#document.cutSelection(lasso.points, bounds, transaction);
		this.#selection = new FloatingSelection(
			this.#overlayLayer,
			lasso.points,
			bounds,
			fragments,
			transaction,
			this.#cssPixelsPerDp,
		);
		this.#updateSelectionDisplayScale();
	}

	#cancelLassoDrawing() {
		const lasso = this.#lasso;
		if (!lasso) return;
		lasso.outline.destroy();
		this.#lasso = null;
		this.#overlayLayer.batchDraw();
	}

	#updateSelectionDrag(event: PointerEvent) {
		const drag = this.#selectionDrag;
		const selection = this.#selection;
		if (!drag || !selection) return;
		const point = this.#boardPoint(event);
		const delta = selectionOffsetFromDrag(
			{ x: 0, y: 0 },
			{ x: drag.startX, y: drag.startY },
			point,
		);
		if (!drag.moving && (delta.x !== 0 || delta.y !== 0)) {
			drag.moving = true;
			selection.setMoving(true);
		}
		selection.translateFrom(drag.transform, delta.x, delta.y);
	}

	#cancelSelectionDrag() {
		const drag = this.#selectionDrag;
		if (!drag) return;
		this.#selection?.setTransform(drag.transform);
		this.#selection?.setMoving(false);
		this.#selectionDrag = null;
	}

	#commitSelection() {
		const selection = this.#selection;
		if (!selection) return;
		this.#selection = null;
		this.#selectionDrag = null;
		if (this.#gesture?.kind === "selection") this.#gesture = null;
		if (selection.changed) {
			this.#document.pasteSelection(
				selection.fragments,
				selection.transform,
				selection.transaction,
			);
			this.#history.push(this.#document.commit(selection.transaction));
		} else {
			this.#document.rollback(selection.transaction);
		}
		selection.destroy();
	}

	#cancelSelection() {
		const selection = this.#selection;
		if (!selection) return;
		this.#selection = null;
		this.#selectionDrag = null;
		if (this.#gesture?.kind === "selection") this.#gesture = null;
		this.#document.rollback(selection.transaction);
		selection.destroy();
	}

	#deleteSelection() {
		const selection = this.#selection;
		if (!selection) return;
		this.#selection = null;
		this.#selectionDrag = null;
		if (this.#gesture?.kind === "selection") this.#gesture = null;
		this.#history.push(this.#document.commit(selection.transaction));
		selection.destroy();
	}

	#startImageInteraction(event: PointerEvent) {
		const image = this.#floatingImage;
		if (!image) return;
		const point = this.#boardPoint(event);
		const target = image.hitTest(point);
		if (!target) {
			this.#commitImage();
			return;
		}
		if (target === "delete") {
			this.#cancelImage();
			return;
		}
		const center = image.center;
		this.#imageInteraction = {
			pointerId: event.pointerId,
			target,
			startPoint: point,
			startTransform: image.transform,
			center,
			startDistance: Math.max(1, distance(point.x, point.y, center.x, center.y)),
			startAngle: Math.atan2(point.y - center.y, point.x - center.x),
		};
	}

	#updateImageInteraction(event: PointerEvent) {
		const interaction = this.#imageInteraction;
		const image = this.#floatingImage;
		if (!interaction || !image) return;
		const point = this.#boardPoint(event);
		if (interaction.target === "body") {
			image.setTransform(
				translateTransform(
					interaction.startTransform,
					point.x - interaction.startPoint.x,
					point.y - interaction.startPoint.y,
					DOCUMENT_PIXEL_RATIO,
				),
			);
			return;
		}
		if (interaction.target === "scale") {
			const currentDistance = distance(
				point.x,
				point.y,
				interaction.center.x,
				interaction.center.y,
			);
			image.setTransform(
				transformSelectionAroundPoint(
					interaction.startTransform,
					interaction.center,
					currentDistance / interaction.startDistance,
					0,
				),
			);
			return;
		}
		const currentAngle = Math.atan2(point.y - interaction.center.y, point.x - interaction.center.x);
		image.setTransform(
			transformSelectionAroundPoint(
				interaction.startTransform,
				interaction.center,
				1,
				shortestAngleDelta(currentAngle, interaction.startAngle),
			),
		);
	}

	#cancelImageInteraction() {
		const interaction = this.#imageInteraction;
		if (!interaction) return;
		this.#floatingImage?.setTransform(interaction.startTransform);
		this.#imageInteraction = null;
	}

	#commitImage() {
		const image = this.#floatingImage;
		if (!image) return;
		this.#floatingImage = null;
		this.#imageInteraction = null;
		if (this.#gesture?.kind === "image") this.#gesture = null;
		const transaction = this.#document.beginTransaction();
		this.#document.pasteImage(
			image.canvas,
			image.width,
			image.height,
			image.transform,
			transaction,
		);
		this.#history.push(this.#document.commit(transaction));
		image.destroy();
	}

	#cancelImage() {
		const image = this.#floatingImage;
		if (!image) return;
		this.#floatingImage = null;
		this.#imageInteraction = null;
		if (this.#gesture?.kind === "image") this.#gesture = null;
		image.destroy();
		this.#notifyHistoryChange();
	}

	#startStroke(event: PointerEvent) {
		if ((this.#tool === "pencil" || this.#tool === "marker") && !this.#brushAssetsReady) {
			return;
		}
		const point = this.#boardPoint(event);
		if (!this.#isInsideBoard(point)) return;
		this.#stroke = {
			pointerId: event.pointerId,
			pointerType: event.pointerType,
			points: [point],
			widths:
				this.#tool === "whiteboard"
					? [this.#waterWidth(point, 0, event.pointerType === "pen")]
					: [],
			velocity: 0,
			pressureSupported: event.pointerType === "pen",
			pencilPoint: point,
			pencilPressure: point.pressure,
			pencilAlpha: event.pointerType === "pen" ? pencilAlphaFromPressure(point.pressure) : 150,
			pencilAngle: deterministicAngle(point.x, point.y),
			pencilVelocity: 0,
			markerStart: point,
			markerPoint: point,
			markerPressure: point.pressure,
			markerAlpha: 160,
			markerOrientation: 2,
			lastPoint: point,
			transaction: this.#document.beginTransaction(),
		};

		if (this.#tool === "whiteboard") this.#drawWaterDot();
		else if (this.#tool !== "marker") this.#drawSegment(point, point);
	}

	#appendStroke(event: PointerEvent) {
		const stroke = this.#stroke;
		if (!stroke) return;
		const point = this.#boardPoint(event);
		if (stroke.pressureSupported && event.pressure <= 0) point.pressure = stroke.lastPoint.pressure;
		if (point.x === stroke.lastPoint.x && point.y === stroke.lastPoint.y) return;
		stroke.points.push(point);
		if (this.#tool === "whiteboard") {
			const previousWidth = stroke.widths.at(-1) ?? this.#currentWidth();
			const elapsed = Math.max(1, point.time - stroke.lastPoint.time);
			const instantVelocity =
				(distance(stroke.lastPoint.x, stroke.lastPoint.y, point.x, point.y) *
					this.#stage.scaleX() *
					1000) /
				elapsed;
			stroke.velocity =
				stroke.points.length === 2
					? instantVelocity
					: interpolate(stroke.velocity, instantVelocity, 0.22);
			const targetWidth = this.#waterWidth(point, stroke.velocity, stroke.pressureSupported);
			const limitedWidth = clamp(targetWidth, previousWidth * 0.82, previousWidth * 1.18);
			stroke.widths.push(interpolate(previousWidth, limitedWidth, 0.35));
			this.#drawWaterIncrement();
		} else this.#drawSegment(stroke.lastPoint, point);
		stroke.lastPoint = point;
	}

	#finishStroke() {
		const stroke = this.#stroke;
		if (!stroke) return;
		if (this.#tool === "whiteboard") this.#drawWaterTail();
		else if (this.#tool === "marker") this.#drawMarker(stroke.lastPoint, true);
		else if (
			this.#tool === "pencil" &&
			distance(stroke.pencilPoint.x, stroke.pencilPoint.y, stroke.lastPoint.x, stroke.lastPoint.y) >
				Number.EPSILON
		) {
			this.#drawPencil(stroke.lastPoint, true);
		}
		this.#history.push(this.#document.commit(stroke.transaction));
		this.#stroke = null;
	}

	#cancelStroke() {
		if (!this.#stroke) return;
		this.#document.rollback(this.#stroke.transaction);
		this.#stroke = null;
	}

	#drawSegment(from: BoardPoint, to: BoardPoint) {
		const stroke = this.#stroke;
		if (!stroke) return;
		if (this.#tool === "eraser") this.#drawEraser(from, to, stroke.transaction);
		else if (this.#tool === "pencil") this.#drawPencil(to, false);
		else if (this.#tool === "marker") this.#drawMarker(to, false);
	}

	#waterWidth(point: BoardPoint, velocity: number, pressureSupported: boolean) {
		return composeWaterWidth(
			this.#widthIndex,
			this.#currentWidth(),
			velocity,
			point.pressure,
			pressureSupported,
		);
	}

	#drawWaterDot() {
		const stroke = this.#stroke;
		const point = stroke?.points[0];
		const width = stroke?.widths[0];
		if (!stroke || !point || width === undefined) return;
		this.#drawWaterSamples([{ x: point.x, y: point.y, width }], stroke.transaction);
	}

	#drawWaterIncrement() {
		const stroke = this.#stroke;
		if (!stroke) return;
		const count = stroke.points.length;
		if (count < 2) return;

		if (count === 2) {
			const first = stroke.points[0]!;
			const second = stroke.points[1]!;
			const firstWidth = stroke.widths[0]!;
			const secondWidth = stroke.widths[1]!;
			this.#drawWaterLine(
				{ x: first.x, y: first.y, width: firstWidth },
				{
					x: (first.x + second.x) / 2,
					y: (first.y + second.y) / 2,
					width: (firstWidth + secondWidth) / 2,
				},
				stroke.transaction,
			);
			return;
		}

		const first = stroke.points[count - 3]!;
		const control = stroke.points[count - 2]!;
		const last = stroke.points[count - 1]!;
		const firstWidth = stroke.widths[count - 3]!;
		const controlWidth = stroke.widths[count - 2]!;
		const lastWidth = stroke.widths[count - 1]!;
		const start = {
			x: (first.x + control.x) / 2,
			y: (first.y + control.y) / 2,
			width: (firstWidth + controlWidth) / 2,
		};
		const end = {
			x: (control.x + last.x) / 2,
			y: (control.y + last.y) / 2,
			width: (controlWidth + lastWidth) / 2,
		};
		const approximateLength =
			distance(start.x, start.y, control.x, control.y) +
			distance(control.x, control.y, end.x, end.y);
		const spacing = Math.max(0.3, Math.min(start.width, controlWidth, end.width) * 0.2);
		const steps = Math.max(1, Math.ceil(approximateLength / spacing));
		const samples: BrushSample[] = [];

		for (let index = 0; index <= steps; index += 1) {
			const progress = index / steps;
			const inverse = 1 - progress;
			samples.push({
				x:
					inverse * inverse * start.x +
					2 * inverse * progress * control.x +
					progress * progress * end.x,
				y:
					inverse * inverse * start.y +
					2 * inverse * progress * control.y +
					progress * progress * end.y,
				width:
					inverse * inverse * start.width +
					2 * inverse * progress * controlWidth +
					progress * progress * end.width,
			});
		}

		this.#drawWaterSamples(samples, stroke.transaction);
	}

	#drawWaterTail() {
		const stroke = this.#stroke;
		if (!stroke || stroke.points.length < 2) return;
		const lastIndex = stroke.points.length - 1;
		const previous = stroke.points[lastIndex - 1]!;
		const last = stroke.points[lastIndex]!;
		const previousWidth = stroke.widths[lastIndex - 1]!;
		const lastWidth = stroke.widths[lastIndex]!;
		this.#drawWaterLine(
			{
				x: (previous.x + last.x) / 2,
				y: (previous.y + last.y) / 2,
				width: (previousWidth + lastWidth) / 2,
			},
			{ x: last.x, y: last.y, width: lastWidth },
			stroke.transaction,
		);
	}

	#drawWaterLine(from: BrushSample, to: BrushSample, transaction: TileTransaction) {
		const length = distance(from.x, from.y, to.x, to.y);
		const spacing = Math.max(0.3, Math.min(from.width, to.width) * 0.2);
		const steps = Math.max(1, Math.ceil(length / spacing));
		const samples: BrushSample[] = [];
		for (let index = 0; index <= steps; index += 1) {
			const progress = index / steps;
			samples.push({
				x: interpolate(from.x, to.x, progress),
				y: interpolate(from.y, to.y, progress),
				width: interpolate(from.width, to.width, progress),
			});
		}
		this.#drawWaterSamples(samples, transaction);
	}

	#drawWaterSamples(samples: readonly BrushSample[], transaction: TileTransaction) {
		if (samples.length === 0) return;
		let left = Number.POSITIVE_INFINITY;
		let top = Number.POSITIVE_INFINITY;
		let right = Number.NEGATIVE_INFINITY;
		let bottom = Number.NEGATIVE_INFINITY;
		for (const sample of samples) {
			const radius = sample.width / 2 + 1;
			left = Math.min(left, sample.x - radius);
			top = Math.min(top, sample.y - radius);
			right = Math.max(right, sample.x + radius);
			bottom = Math.max(bottom, sample.y + radius);
		}

		this.#document.mutate({ left, top, right, bottom }, transaction, (context) => {
			context.save();
			context.globalCompositeOperation = "source-over";
			context.fillStyle = COLORS[this.#colorIndex]!.value;
			for (const sample of samples) {
				context.beginPath();
				context.arc(sample.x, sample.y, sample.width / 2, 0, Math.PI * 2);
				context.fill();
			}
			context.restore();
		});
	}

	#drawEraser(from: BoardPoint, to: BoardPoint, transaction: TileTransaction) {
		const width = documentWidthForScreenSize(this.#currentWidth(), this.#stage.scaleX());
		this.#document.mutate(boundsAroundSegment(from, to, width / 2 + 2), transaction, (context) => {
			context.save();
			context.globalCompositeOperation = "destination-out";
			context.strokeStyle = "#000";
			context.fillStyle = "#000";
			context.lineWidth = width;
			context.lineCap = "round";
			context.lineJoin = "round";
			context.beginPath();
			context.moveTo(from.x, from.y);
			context.lineTo(to.x, to.y);
			context.stroke();
			context.beginPath();
			context.arc(to.x, to.y, width / 2, 0, Math.PI * 2);
			context.fill();
			context.restore();
		});
	}

	#drawPencil(to: BoardPoint, last: boolean) {
		const stroke = this.#stroke;
		if (!stroke) return;
		const from = stroke.pencilPoint;
		if (!last) {
			const elapsed = Math.max(1, to.time - stroke.lastPoint.time);
			const instantVelocity =
				(distance(stroke.lastPoint.x, stroke.lastPoint.y, to.x, to.y) *
					this.#stage.scaleX() *
					1000) /
				elapsed;
			stroke.pencilVelocity =
				stroke.points.length === 2
					? instantVelocity
					: interpolate(stroke.pencilVelocity, instantVelocity, 0.25);
		}
		const target = last
			? to
			: {
					x: interpolate(from.x, to.x, 0.2),
					y: interpolate(from.y, to.y, 0.2),
					pressure: to.pressure,
					time: to.time,
				};
		const previousAlpha = stroke.pencilAlpha;
		let nextPressure = stroke.pencilPressure;
		let nextAlpha: number;
		if (stroke.pressureSupported) {
			nextPressure = limitRelativeChange(stroke.pencilPressure, to.pressure, 0.05);
			nextAlpha = pencilAlphaFromPressure(nextPressure);
		} else {
			nextAlpha = pencilAlphaFromVelocity(previousAlpha, stroke.pencilVelocity);
		}

		const baseWidth = this.#currentWidth();
		const mask = this.#assets.get(
			this.#widthIndex === 0 ? "pencilMini" : "pencil",
			COLORS[this.#colorIndex]!.value,
		);
		const length = distance(from.x, from.y, target.x, target.y);
		const spacing = Math.max(0.5, baseWidth * (this.#widthIndex === 0 ? 1 / 24 : 1 / 16));
		const steps = length === 0 ? 1 : Math.max(1, Math.ceil(length / spacing));
		const firstStep = length === 0 ? 0 : 1;
		const samples: PencilSample[] = [];
		let angle = stroke.pencilAngle;
		for (let index = firstStep; index <= steps; index += 1) {
			const progress = index / steps;
			const x = interpolate(from.x, target.x, progress);
			const y = interpolate(from.y, target.y, progress);
			angle = nextPencilAngle(x, y, angle);
			samples.push({
				x,
				y,
				angle,
				alpha: interpolate(previousAlpha, nextAlpha, progress) / 255,
			});
		}
		this.#document.mutate(
			boundsAroundSegment(from, target, baseWidth / 2 + 2),
			stroke.transaction,
			(context) => {
				context.save();
				context.globalCompositeOperation = "source-over";
				context.imageSmoothingEnabled = true;
				for (const sample of samples) {
					context.globalAlpha = sample.alpha;
					context.save();
					context.translate(sample.x, sample.y);
					context.rotate((sample.angle * Math.PI) / 180);
					context.drawImage(mask, -baseWidth / 2, -baseWidth / 2, baseWidth, baseWidth);
					context.restore();
				}
				context.restore();
			},
		);
		stroke.pencilPoint = target;
		stroke.pencilPressure = nextPressure;
		stroke.pencilAlpha = nextAlpha;
		stroke.pencilAngle = angle;
	}

	#drawMarker(to: BoardPoint, last: boolean) {
		const stroke = this.#stroke;
		if (!stroke) return;
		const orientationWasUnset = stroke.markerOrientation === 2;
		if (orientationWasUnset) {
			const deltaX = (to.x - stroke.markerStart.x) * this.#stage.scaleX();
			const deltaY = (to.y - stroke.markerStart.y) * this.#stage.scaleY();
			if (!last && Math.max(Math.abs(deltaX), Math.abs(deltaY)) <= MARKER_ORIENTATION_THRESHOLD) {
				return;
			}
			stroke.markerOrientation = markerOrientationFromDelta(deltaX, deltaY);
		}

		const from = stroke.markerPoint;
		const target = last
			? to
			: {
					x: interpolate(from.x, to.x, 0.2),
					y: interpolate(from.y, to.y, 0.2),
					pressure: to.pressure,
					time: to.time,
				};
		const length = distance(from.x, from.y, target.x, target.y);
		if (!orientationWasUnset && length <= Number.EPSILON) return;

		const previousAlpha = stroke.markerAlpha;
		let nextPressure = stroke.markerPressure;
		let nextAlpha = 60;
		if (stroke.pressureSupported) {
			nextPressure = limitRelativeChange(stroke.markerPressure, to.pressure, 0.05);
			nextAlpha = markerAlphaFromPressure(nextPressure);
		}
		const size = this.#currentWidth();
		const stampWidth = size * (81 / 217);
		const radius = Math.hypot(stampWidth / 2, size / 2) + 2;
		const mask = this.#assets.get("marker", COLORS[this.#colorIndex]!.value);
		const spacing = markerSampleSpacing(size, stroke.pressureSupported);
		const steps = length === 0 ? 1 : Math.max(1, Math.ceil(length / spacing));
		const firstStep = length === 0 ? 0 : 1;
		const samples: MarkerSample[] = [];
		for (let index = firstStep; index <= steps; index += 1) {
			const progress = index / steps;
			samples.push({
				x: interpolate(from.x, target.x, progress),
				y: interpolate(from.y, target.y, progress),
				alpha: interpolate(previousAlpha, nextAlpha, progress) / 255,
			});
		}
		const angle = stroke.markerOrientation === 0 ? -30 : 120;
		this.#document.mutate(
			boundsAroundSegment(from, target, radius),
			stroke.transaction,
			(context) => {
				context.save();
				context.globalCompositeOperation = "darken";
				context.imageSmoothingEnabled = true;
				for (const sample of samples) {
					context.globalAlpha = sample.alpha;
					context.save();
					context.translate(sample.x, sample.y);
					context.rotate((angle * Math.PI) / 180);
					context.drawImage(mask, -stampWidth / 2, -size / 2, stampWidth, size);
					context.restore();
				}
				context.restore();
			},
		);
		stroke.markerPoint = target;
		stroke.markerPressure = nextPressure;
		stroke.markerAlpha = nextAlpha;
	}

	#currentWidth() {
		return TOOL_WIDTHS[this.#tool][this.#widthIndex] ?? TOOL_WIDTHS[this.#tool][0]!;
	}

	#updatePointer(event: PointerEvent) {
		const point = this.#screenPoint(event.clientX, event.clientY);
		this.#pointers.set(event.pointerId, {
			pointerId: event.pointerId,
			pointerType: event.pointerType,
			screenX: point.x,
			screenY: point.y,
		});
	}

	#touchPointers() {
		return [...this.#pointers.values()].filter((pointer) => pointer.pointerType === "touch");
	}

	#beginTouchGesture(first: PointerState, second: PointerState) {
		this.#cancelStroke();
		this.#cancelLassoDrawing();
		this.#cancelSelectionDrag();
		this.#cancelImageInteraction();
		this.#pan = null;
		this.#suppressTouchDrawing = true;
		this.#startGesture(first, second);
	}

	#releasePointer(pointerId: number, cancelled = false) {
		const gesture = this.#gesture;
		const shouldRebaseGesture = gesture?.pointerIds.includes(pointerId) ?? false;
		if (cancelled && shouldRebaseGesture && gesture && gesture.kind !== "camera") {
			if (gesture.kind === "selection") this.#selection?.setTransform(gesture.startTransform);
			else this.#floatingImage?.setTransform(gesture.startTransform);
		}
		this.#pointers.delete(pointerId);
		if (this.#activePenId === pointerId) this.#activePenId = null;

		if (shouldRebaseGesture) {
			const touchPointers = this.#touchPointers();
			const pair = gesturePointerPair(touchPointers.map((pointer) => pointer.pointerId));
			if (pair) {
				this.#startGesture(this.#pointers.get(pair[0])!, this.#pointers.get(pair[1])!);
			} else {
				this.#gesture = null;
				if (gesture?.kind === "selection") this.#selection?.setMoving(false);
			}
		}

		if (this.#touchPointers().length === 0 && this.#activePenId === null) {
			this.#suppressTouchDrawing = false;
		}
	}

	#startGesture(first: PointerState, second: PointerState) {
		const centerX = (first.screenX + second.screenX) / 2;
		const centerY = (first.screenY + second.screenY) / 2;
		const startDistance = Math.max(
			1,
			distance(first.screenX, first.screenY, second.screenX, second.screenY),
		);
		const image = this.#floatingImage;
		if (image) {
			this.#gesture = {
				kind: "image",
				pointerIds: [first.pointerId, second.pointerId],
				previousDistance: startDistance,
				previousAngle: pointerAngle(first, second),
				startTransform: image.transform,
			};
			return;
		}
		const selection = this.#selection;
		if (selection) {
			this.#gesture = {
				kind: "selection",
				pointerIds: [first.pointerId, second.pointerId],
				previousDistance: startDistance,
				previousAngle: pointerAngle(first, second),
				startTransform: selection.transform,
			};
			return;
		}

		const scale = this.#stage.scaleX();
		this.#gesture = {
			kind: "camera",
			pointerIds: [first.pointerId, second.pointerId],
			startDistance,
			startScale: scale,
			anchorX: (centerX - this.#stage.x()) / scale,
			anchorY: (centerY - this.#stage.y()) / scale,
		};
	}

	#updateGesture() {
		const gesture = this.#gesture;
		if (!gesture) return;
		const first = this.#pointers.get(gesture.pointerIds[0]);
		const second = this.#pointers.get(gesture.pointerIds[1]);
		if (!first || !second) return;
		const currentDistance = Math.max(
			1,
			distance(first.screenX, first.screenY, second.screenX, second.screenY),
		);
		if (gesture.kind !== "camera") {
			const target = gesture.kind === "selection" ? this.#selection : this.#floatingImage;
			if (!target) {
				this.#gesture = null;
				return;
			}
			const currentAngle = pointerAngle(first, second);
			if (gesture.kind === "selection") this.#selection?.setMoving(true);
			target.setTransform(
				transformSelectionAroundPoint(
					target.transform,
					target.center,
					currentDistance / gesture.previousDistance,
					shortestAngleDelta(currentAngle, gesture.previousAngle),
				),
			);
			gesture.previousDistance = currentDistance;
			gesture.previousAngle = currentAngle;
			return;
		}

		const centerX = (first.screenX + second.screenX) / 2;
		const centerY = (first.screenY + second.screenY) / 2;
		const scale = clamp(
			gesture.startScale * (currentDistance / gesture.startDistance),
			MIN_ZOOM,
			MAX_ZOOM,
		);
		this.#stage.scale({ x: scale, y: scale });
		this.#stage.position({
			x: centerX - gesture.anchorX * scale,
			y: centerY - gesture.anchorY * scale,
		});
		this.#notifyScaleChange();
		this.#updateTileDisplayScale();
		this.#drawLayers();
	}

	#cancelGesture() {
		const gesture = this.#gesture;
		if (!gesture) return;
		if (gesture.kind !== "camera") {
			if (gesture.kind === "selection") {
				this.#selection?.setTransform(gesture.startTransform);
				this.#selection?.setMoving(false);
			} else {
				this.#floatingImage?.setTransform(gesture.startTransform);
			}
		}
		this.#gesture = null;
	}

	#boardPoint(event: PointerEvent): BoardPoint {
		const screen = this.#screenPoint(event.clientX, event.clientY);
		const scale = this.#stage.scaleX();
		let pressure = event.pressure;
		if (event.pointerType === "mouse") pressure = 0.5;
		else if (pressure <= 0) pressure = 0.5;
		return {
			x: (screen.x - this.#stage.x()) / scale,
			y: (screen.y - this.#stage.y()) / scale,
			pressure: clamp(pressure, 0.01, 1),
			time: event.timeStamp,
		};
	}

	#screenPoint(clientX: number, clientY: number) {
		const bounds = this.#stage.content.getBoundingClientRect();
		return { x: clientX - bounds.left, y: clientY - bounds.top };
	}

	#isInsideBoard(point: BoardPoint) {
		return point.x >= 0 && point.x <= BOARD_SIZE && point.y >= 0 && point.y <= BOARD_SIZE;
	}

	#visibleBoardBounds() {
		const scale = Math.max(this.#stage.scaleX(), Number.EPSILON);
		const bounds = {
			left: clamp(-this.#stage.x() / scale, 0, BOARD_SIZE),
			top: clamp(-this.#stage.y() / scale, 0, BOARD_SIZE),
			right: clamp((this.#stage.width() - this.#stage.x()) / scale, 0, BOARD_SIZE),
			bottom: clamp((this.#stage.height() - this.#stage.y()) / scale, 0, BOARD_SIZE),
		};
		return bounds.right > bounds.left && bounds.bottom > bounds.top
			? bounds
			: { left: 0, top: 0, right: BOARD_SIZE, bottom: BOARD_SIZE };
	}

	#resize() {
		const width = Math.max(1, this.#container.clientWidth);
		const height = Math.max(1, this.#container.clientHeight);
		const pixelRatio = window.devicePixelRatio || 1;
		if (pixelRatio !== this.#devicePixelRatio) {
			this.#devicePixelRatio = pixelRatio;
			Konva.pixelRatio = pixelRatio;
			for (const layer of [this.#backgroundLayer, this.#tileLayer, this.#overlayLayer]) {
				layer.getCanvas().setPixelRatio(pixelRatio);
				layer.getHitCanvas().setPixelRatio(pixelRatio);
			}
		}
		this.#stage.size({ width, height });

		if (!this.#cameraInitialized) {
			const scale = Math.min(width / BOARD_SIZE, height / BOARD_SIZE);
			this.#initialCameraScale = scale;
			this.#stage.scale({ x: scale, y: scale });
			this.#stage.position({
				x: (width - BOARD_SIZE * scale) / 2,
				y: (height - BOARD_SIZE * scale) / 2,
			});
			this.#cameraInitialized = true;
			this.#notifyScaleChange();
		}
		this.#updateTileDisplayScale();
		this.#drawLayers();
	}

	#notifyHistoryChange() {
		this.#onHistoryChange(
			this.#canUndo,
			this.#canRedo,
			this.#document.hasContent() || this.#selection !== null || this.#floatingImage !== null,
		);
	}

	#notifyScaleChange() {
		this.#onScaleChange(this.#stage.scaleX() / this.#initialCameraScale);
	}

	#updateTileDisplayScale() {
		this.#document.setDisplayTransform(
			this.#stage.scaleX(),
			this.#devicePixelRatio,
			this.#stage.x(),
			this.#stage.y(),
		);
		this.#updateSelectionDisplayScale();
		this.#updateFloatingImageDisplayScale();
	}

	#updateSelectionDisplayScale() {
		this.#selection?.setDisplayTransform(
			this.#stage.scaleX(),
			this.#devicePixelRatio,
			this.#stage.x(),
			this.#stage.y(),
		);
	}

	#updateFloatingImageDisplayScale() {
		this.#floatingImage?.setDisplayScale(this.#stage.scaleX());
	}

	#drawLayers() {
		this.#backgroundLayer.batchDraw();
		this.#tileLayer.batchDraw();
		this.#overlayLayer.batchDraw();
	}
}
