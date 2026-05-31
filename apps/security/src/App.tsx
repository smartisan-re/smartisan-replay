import clsx from "clsx";
import classes from "./App.module.scss";
import { BezierLayer } from "./components/BezierLayer";
import { useBubbleField } from "./hooks/useBubbleField";
import { useRotatePanel } from "./hooks/useRotatePanel";

export default function App() {
	const { rotateState, progress, displayedScore, accentColor, fanJitter, advance } = useRotatePanel(
		{
			autoStart: true,
		},
	);

	let panelElement: HTMLDivElement | undefined;
	let layerElement: SVGSVGElement | undefined;
	let trashDotElement: HTMLDivElement | undefined;
	let memoryDotElement: HTMLDivElement | undefined;
	let storageDotElement: HTMLDivElement | undefined;

	const bubbleField = useBubbleField({
		rotateState,
		panelRef: () => panelElement,
		layerRef: () => layerElement,
		dotRefs: () => ({
			TRASH: trashDotElement,
			MEMORY: memoryDotElement,
			STORAGE: storageDotElement,
		}),
	});

	return (
		<div class={clsx(classes.root)}>
			<div class={classes.title}>手机管理</div>
			<div class={classes.ScrollView}>
				<div class={classes.ll_container}>
					<div class={classes.list_content_container}>
						<div class={classes.main_head}>
							<div
								ref={(element) => (panelElement = element)}
								class={classes.main_rotate_pannel}
								data-rotate-state={rotateState()}
								data-fan-jitter={fanJitter() ? "true" : undefined}
								style={{
									["--accent-color"]: accentColor(),
								}}
							>
								<div class={classes.rotate_fan}>
									<div class={classes.fanblade}></div>
									<div class={classes.grille}></div>
								</div>
								<div class={classes.scanning_pie}></div>

								{/* 扫描中 / 清理中 */}
								<div class={classes.scanning_group}>
									<div class={classes.scanning_progress} data-value={progress()}>
										<span>{progress()}</span>
										<span class={classes.sub}>%</span>
									</div>
									<div class={classes.scanning_text}>
										{rotateState() === "cleaning" ? "清理中" : "扫描中"}
									</div>
								</div>

								{/* 扫描完成 / 清理完成 */}
								<button class={classes.score_group} onClick={advance}>
									<div class={classes.score_number} data-value={displayedScore()}>
										<span>{displayedScore()}</span>
										<span class={classes.sub}>分</span>
									</div>
									<div class={classes.score_text}>一键优化</div>
								</button>

								{/* 清理完成 */}
								<div class={classes.clean_done_image}></div>
							</div>
						</div>

						<hr class={classes.main_splite_line} />

						<div class={classes.type_container}>
							<button
								class={clsx(classes.style__MainPageSubContainerStyle, classes.junk_files_cleanup)}
							>
								<div class={classes.style__MainPageSubImageStyle} />
								<span class={classes.style_MainPageSubTextStyle}>垃圾清理</span>
								<div
									ref={(element) => (trashDotElement = element)}
									class={classes.style__MainPageSubCircleStyle}
									data-cleared={bubbleField.clearedStages().TRASH ? "true" : undefined}
								/>
							</button>

							<button
								class={clsx(
									classes.style__MainPageSubContainerStyle,
									classes.memory_completely_cleanup,
								)}
							>
								<div class={classes.style__MainPageSubImageStyle} />
								<span class={classes.style_MainPageSubTextStyle}>内存清理</span>
								<div
									ref={(element) => (memoryDotElement = element)}
									class={classes.style__MainPageSubCircleStyle}
									data-cleared={bubbleField.clearedStages().MEMORY ? "true" : undefined}
								/>
							</button>

							<button
								class={clsx(classes.style__MainPageSubContainerStyle, classes.battery_optimization)}
							>
								<div class={classes.style__MainPageSubImageStyle} />
								<span class={classes.style_MainPageSubTextStyle}>省电优化</span>
								<div class={classes.style__MainPageSubCircleStyle} data-cleared="true" />
							</button>

							<button
								class={clsx(classes.style__MainPageSubContainerStyle, classes.application_manager)}
							>
								<div class={classes.style__MainPageSubImageStyle} />
								<span class={classes.style_MainPageSubTextStyle}>应用管理</span>
								<div class={classes.style__MainPageSubCircleStyle} data-cleared="true" />
							</button>

							<button
								class={clsx(classes.style__MainPageSubContainerStyle, classes.prevent_disturb)}
							>
								<div class={classes.style__MainPageSubImageStyle} />
								<span class={classes.style_MainPageSubTextStyle}>骚扰拦截</span>
								<div class={classes.style__MainPageSubCircleStyle} data-cleared="true" />
							</button>

							<button
								class={clsx(classes.style__MainPageSubContainerStyle, classes.item_data_usage)}
							>
								<div class={classes.style__MainPageSubImageStyle} />
								<span class={classes.style_MainPageSubTextStyle}>网络管理</span>
								<div class={classes.style__MainPageSubCircleStyle} data-cleared="true" />
							</button>

							<button class={clsx(classes.style__MainPageSubContainerStyle, classes.item_storage)}>
								<div class={classes.style__MainPageSubImageStyle} />
								<span class={classes.style_MainPageSubTextStyle}>存储空间</span>
								<div
									ref={(element) => (storageDotElement = element)}
									class={classes.style__MainPageSubCircleStyle}
									data-cleared={bubbleField.clearedStages().STORAGE ? "true" : undefined}
								/>
							</button>

							<button class={clsx(classes.style__MainPageSubContainerStyle, classes.item_advanced)}>
								<div class={classes.style__MainPageSubImageStyle} />
								<span class={classes.style_MainPageSubTextStyle}>高级设置</span>
								<div class={classes.style__MainPageSubCircleStyle} data-cleared="true" />
							</button>
						</div>

						<BezierLayer
							ref={(element) => (layerElement = element)}
							specs={bubbleField.specs}
							elapsedMs={bubbleField.elapsedMs}
							class={classes.bezier_bubble_view1}
							debug={false}
						/>
					</div>
				</div>
			</div>
		</div>
	);
}
