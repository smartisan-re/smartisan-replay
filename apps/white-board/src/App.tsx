import { Popover, Radio, RadioGroup } from "@sos/ui/primitive";
import { createSignal, For, onCleanup, onMount } from "solid-js";
import classes from "./App.module.scss";
import { BoardEngine } from "./board/BoardEngine";
import { measureCssPixelsPerDp } from "./board/DpScale";
import type { BoardBackground, DrawingTool } from "./board/model";
import { PaintBrush } from "./components/PaintBrush/PaintBrush";
import { PaintPopup } from "./components/PaintPopup/PaintPopup";
import { PaintWidth } from "./components/PaintWidth/PaintWidth";
import { ToolPopup } from "./components/ToolPopup/ToolPopup";

const eraserWidthIndexes = {
	small: 0,
	medium: 1,
	large: 2,
} as const;

type EraserSize = keyof typeof eraserWidthIndexes;

const backgroundOptions = [
	{ value: "white", label: "白纸" },
	{ value: "line", label: "网格" },
	{ value: "dot", label: "点状" },
	{ value: "note", label: "条纹" },
] as const satisfies readonly { value: BoardBackground; label: string }[];

function localTimestamp(date = new Date()) {
	const pad = (value: number) => String(value).padStart(2, "0");
	return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

export default function App() {
	let boardElement: HTMLDivElement | undefined;
	let dpMeasureElement: HTMLSpanElement | undefined;
	let imageInputElement: HTMLInputElement | undefined;
	let engine: BoardEngine | undefined;
	let dpResizeObserver: ResizeObserver | undefined;
	const [canUndo, setCanUndo] = createSignal(false);
	const [canRedo, setCanRedo] = createSignal(false);
	const [hasContent, setHasContent] = createSignal(false);
	const [importing, setImporting] = createSignal(false);
	const [exporting, setExporting] = createSignal(false);
	const [selectedTool, setSelectedTool] = createSignal<DrawingTool>("whiteboard");
	const [whiteboardPopoverOpen, setWhiteboardPopoverOpen] = createSignal(false);
	const [whiteboardColorIndex, setWhiteboardColorIndex] = createSignal(13);
	const [whiteboardWidthIndex, setWhiteboardWidthIndex] = createSignal(0);
	const [pencilPopoverOpen, setPencilPopoverOpen] = createSignal(false);
	const [pencilColorIndex, setPencilColorIndex] = createSignal(6);
	const [pencilWidthIndex, setPencilWidthIndex] = createSignal(0);
	const [markerPopoverOpen, setMarkerPopoverOpen] = createSignal(false);
	const [markerColorIndex, setMarkerColorIndex] = createSignal(10);
	const [markerWidthIndex, setMarkerWidthIndex] = createSignal(1);
	const [eraserPopoverOpen, setEraserPopoverOpen] = createSignal(false);
	const [selectedEraserSize, setSelectedEraserSize] = createSignal<EraserSize>("medium");
	const [backgroundPopoverOpen, setBackgroundPopoverOpen] = createSignal(false);
	const [selectedBackground, setSelectedBackground] = createSignal<BoardBackground>("white");
	const [scalePercentage, setScalePercentage] = createSignal(100);

	const selectTool = (nextTool: DrawingTool) => {
		setSelectedTool(nextTool);
		engine?.setTool(nextTool);
		if (nextTool === "whiteboard") {
			engine?.setColorIndex(whiteboardColorIndex());
			engine?.setWidthIndex(whiteboardWidthIndex());
		} else if (nextTool === "pencil") {
			engine?.setColorIndex(pencilColorIndex());
			engine?.setWidthIndex(pencilWidthIndex());
		} else if (nextTool === "marker") {
			engine?.setColorIndex(markerColorIndex());
			engine?.setWidthIndex(markerWidthIndex());
		} else if (nextTool === "eraser") {
			engine?.setWidthIndex(eraserWidthIndexes[selectedEraserSize()]);
		}
	};

	const selectWhiteboardColor = (index: number) => {
		setWhiteboardColorIndex(index);
		engine?.setColorIndex(index);
	};

	const selectWhiteboardWidth = (index: number) => {
		setWhiteboardWidthIndex(index);
		engine?.setWidthIndex(index);
	};

	const selectPencilColor = (index: number) => {
		setPencilColorIndex(index);
		engine?.setColorIndex(index);
	};

	const selectPencilWidth = (index: number) => {
		setPencilWidthIndex(index);
		engine?.setWidthIndex(index);
	};

	const selectMarkerColor = (index: number) => {
		setMarkerColorIndex(index);
		engine?.setColorIndex(index);
	};

	const selectMarkerWidth = (index: number) => {
		setMarkerWidthIndex(index);
		engine?.setWidthIndex(index);
	};

	const selectEraserSize = (size: EraserSize) => {
		setSelectedEraserSize(size);
		engine?.setWidthIndex(eraserWidthIndexes[size]);
	};

	const selectBackground = (background: BoardBackground) => {
		setSelectedBackground(background);
		engine?.setBackground(background);
	};

	const importImage = async (input: HTMLInputElement) => {
		const file = input.files?.[0];
		input.value = "";
		if (!file || importing()) return;
		setImporting(true);
		let bitmap: ImageBitmap | undefined;
		try {
			bitmap = await createImageBitmap(file);
			engine?.insertImage(bitmap, bitmap.width, bitmap.height);
		} catch (error) {
			console.error("Failed to import whiteboard image", error);
		} finally {
			bitmap?.close();
			setImporting(false);
		}
	};

	const exportImage = async () => {
		if (!engine || exporting()) return;
		setExporting(true);
		try {
			const blob = await engine.exportPng();
			const url = URL.createObjectURL(blob);
			const link = document.createElement("a");
			link.href = url;
			link.download = `whiteboard-${localTimestamp()}.png`;
			document.body.append(link);
			link.click();
			link.remove();
			setTimeout(() => URL.revokeObjectURL(url), 0);
		} catch (error) {
			console.error("Failed to export whiteboard PNG", error);
		} finally {
			setExporting(false);
		}
	};

	onMount(() => {
		if (!boardElement) return;
		engine = new BoardEngine(boardElement, {
			cssPixelsPerDp: measureCssPixelsPerDp(dpMeasureElement),
			onHistoryChange: (nextCanUndo, nextCanRedo, nextHasContent) => {
				setCanUndo(nextCanUndo);
				setCanRedo(nextCanRedo);
				setHasContent(nextHasContent);
			},
			onScaleChange: (scale) => setScalePercentage(Math.round(scale * 100)),
		});
		selectTool(selectedTool());
		engine.setBackground(selectedBackground());
		if (dpMeasureElement) {
			dpResizeObserver = new ResizeObserver(() => {
				engine?.setCssPixelsPerDp(measureCssPixelsPerDp(dpMeasureElement));
			});
			dpResizeObserver.observe(dpMeasureElement);
		}
	});

	onCleanup(() => {
		dpResizeObserver?.disconnect();
		engine?.destroy();
		engine = undefined;
	});

	return (
		<main class={classes.root} aria-label="白板">
			<input
				ref={(element) => {
					imageInputElement = element;
				}}
				type="file"
				accept="image/*"
				hidden
				onChange={(event) => void importImage(event.currentTarget)}
			/>
			<span
				ref={(element) => {
					dpMeasureElement = element;
				}}
				class={classes.dpMeasure}
				data-dp-measure=""
				aria-hidden="true"
			/>
			<div
				ref={(element) => {
					boardElement = element;
				}}
				class={classes.painting_view}
				aria-label="绘画区域"
			/>
			<button type="button" class={classes.iv_board_new} aria-label="新建白板" hidden />
			<button
				type="button"
				class={classes.iv_board_album}
				aria-label="插入图片"
				onClick={() => imageInputElement?.click()}
				disabled={importing()}
			/>
			<button
				type="button"
				class={classes.iv_clear}
				aria-label="清空白板"
				onClick={() => engine?.clear()}
				disabled={!hasContent()}
				hidden
			/>
			<button
				type="button"
				class={classes.iv_undo}
				aria-label="撤销"
				onClick={() => engine?.undo()}
				disabled={!canUndo()}
			/>
			<button
				type="button"
				class={classes.iv_redo}
				aria-label="重做"
				onClick={() => engine?.redo()}
				disabled={!canRedo()}
			/>
			<Popover.Root open={whiteboardPopoverOpen()} onOpenChange={setWhiteboardPopoverOpen}>
				<Popover.Trigger
					type="button"
					class={classes.iv_paint_white_board}
					aria-label="水性笔"
					aria-pressed={selectedTool() === "whiteboard"}
					onClick={(event) => {
						if (selectedTool() === "whiteboard") return;
						event.preventDefault();
						selectTool("whiteboard");
					}}
				>
					<span class={classes.layout_bg} aria-hidden="true">
						<span class={classes.iv_paint_holder} />
						<PaintBrush
							class={classes.iv_paint_brush}
							tool="whiteboard"
							colorIndex={whiteboardColorIndex()}
						/>
						<PaintWidth
							class={classes.iv_paint_width}
							colorIndex={whiteboardColorIndex()}
							widthIndex={whiteboardWidthIndex()}
						/>
					</span>
				</Popover.Trigger>
				<PaintPopup
					label="水性笔设置"
					colorIndex={whiteboardColorIndex()}
					widthIndex={whiteboardWidthIndex()}
					onColorIndexChange={selectWhiteboardColor}
					onWidthIndexChange={selectWhiteboardWidth}
				/>
			</Popover.Root>
			<Popover.Root open={pencilPopoverOpen()} onOpenChange={setPencilPopoverOpen}>
				<Popover.Trigger
					type="button"
					class={classes.iv_paint_pencil}
					aria-label="铅笔"
					aria-pressed={selectedTool() === "pencil"}
					onClick={(event) => {
						if (selectedTool() === "pencil") return;
						event.preventDefault();
						selectTool("pencil");
					}}
				>
					<span class={classes.layout_bg} aria-hidden="true">
						<span class={classes.iv_paint_holder} />
						<PaintBrush
							class={classes.iv_paint_brush}
							tool="pencil"
							colorIndex={pencilColorIndex()}
						/>
						<PaintWidth
							class={classes.iv_paint_width}
							colorIndex={pencilColorIndex()}
							widthIndex={pencilWidthIndex()}
						/>
					</span>
				</Popover.Trigger>
				<PaintPopup
					label="铅笔设置"
					colorIndex={pencilColorIndex()}
					widthIndex={pencilWidthIndex()}
					onColorIndexChange={selectPencilColor}
					onWidthIndexChange={selectPencilWidth}
				/>
			</Popover.Root>
			<Popover.Root open={markerPopoverOpen()} onOpenChange={setMarkerPopoverOpen}>
				<Popover.Trigger
					type="button"
					class={classes.iv_paint_mark}
					aria-label="荧光笔"
					aria-pressed={selectedTool() === "marker"}
					onClick={(event) => {
						if (selectedTool() === "marker") return;
						event.preventDefault();
						selectTool("marker");
					}}
				>
					<span class={classes.layout_bg} aria-hidden="true">
						<span class={classes.iv_paint_holder} />
						<PaintBrush
							class={classes.iv_paint_brush}
							tool="marker"
							colorIndex={markerColorIndex()}
						/>
						<PaintWidth
							class={classes.iv_paint_width}
							colorIndex={markerColorIndex()}
							widthIndex={markerWidthIndex()}
						/>
					</span>
				</Popover.Trigger>
				<PaintPopup
					label="荧光笔设置"
					colorIndex={markerColorIndex()}
					widthIndex={markerWidthIndex()}
					onColorIndexChange={selectMarkerColor}
					onWidthIndexChange={selectMarkerWidth}
				/>
			</Popover.Root>
			<Popover.Root open={eraserPopoverOpen()} onOpenChange={setEraserPopoverOpen}>
				<Popover.Trigger
					type="button"
					class={classes.iv_mode_erase}
					aria-label="橡皮"
					aria-pressed={selectedTool() === "eraser"}
					onClick={(event) => {
						if (selectedTool() === "eraser") return;
						event.preventDefault();
						selectTool("eraser");
					}}
				>
					<span class={classes.layout_shadow} aria-hidden="true" />
					<span class={classes.image} aria-hidden="true" />
				</Popover.Trigger>
				<ToolPopup aria-label="选择橡皮大小">
					<RadioGroup
						class={classes.radio_container}
						aria-label="橡皮大小"
						value={selectedEraserSize()}
						onValueChange={selectEraserSize}
					>
						<Radio.Root class={classes.eraser_first} value="small" aria-label="小橡皮" />
						<Radio.Root class={classes.eraser_second} value="medium" aria-label="中橡皮" />
						<Radio.Root class={classes.eraser_third} value="large" aria-label="大橡皮" />
					</RadioGroup>
				</ToolPopup>
			</Popover.Root>
			<button
				type="button"
				class={classes.iv_crop}
				aria-label="套索"
				aria-pressed={selectedTool() === "lasso"}
				onClick={() => selectTool("lasso")}
			>
				<span class={classes.layout_shadow} aria-hidden="true" />
				<span class={classes.image} aria-hidden="true" />
			</button>
			<Popover.Root open={backgroundPopoverOpen()} onOpenChange={setBackgroundPopoverOpen}>
				<Popover.Trigger
					type="button"
					class={classes.iv_selector_bg}
					aria-label="背景"
					aria-pressed={backgroundPopoverOpen()}
				>
					<span class={classes.layout_shadow} aria-hidden="true" />
					<span class={classes.image} aria-hidden="true" />
				</Popover.Trigger>
				<ToolPopup aria-label="选择背景">
					<div class={classes.list_container}>
						<RadioGroup<BoardBackground>
							class={classes.popup_list}
							aria-label="画布背景"
							value={selectedBackground()}
							onValueChange={selectBackground}
						>
							<For each={backgroundOptions}>
								{(option) => (
									<Radio.Root
										class={classes.iv_item_image}
										value={option.value}
										aria-label={option.label}
										data-background={option.value}
									>
										<Radio.Indicator class={classes.iv_check} />
									</Radio.Root>
								)}
							</For>
						</RadioGroup>
					</div>
				</ToolPopup>
			</Popover.Root>
			<button
				type="button"
				class={classes.iv_save}
				aria-label="保存"
				onClick={() => void exportImage()}
				disabled={!hasContent() || exporting()}
			/>
			<button type="button" class={classes.iv_share} aria-label="分享" disabled hidden />
			<div class={classes.tv_scale_percentage} aria-label={`当前缩放比例 ${scalePercentage()}%`}>
				{scalePercentage()}%
			</div>
		</main>
	);
}
