import clsx from "clsx";
import classes from "./App.module.scss";

export default function App() {
	return (
		<div class={clsx(classes.root)}>
			<div class={classes.title}>手机管理</div>
			<div class={classes.ScrollView}>
				<div class={classes.ll_container}>
					<div class={classes.list_content_container}>
						<div class={classes.main_head}>
							<div class={classes.main_rotate_pannel}>
								<div class={classes.rotate_fan}>
									<div class={classes.fanblade}></div>
									<div class={classes.grille}></div>
								</div>
								<div class={classes.scanning_pie}></div>

								{/* 扫描中 / 清理中 */}
								<div class={classes.scanning_group}>
									<div class={classes.scanning_progress}>
										<span>20</span>
										<span class={classes.sub}>%</span>
									</div>
									<div class={classes.scanning_text}>扫描中</div>
								</div>

								{/* 扫描完成 */}
								<div class={classes.score_group}>
									<div class={classes.score_number}>
										<span>84</span>
										<span class={classes.sub}>分</span>
									</div>
									<div class={classes.score_text}>一键优化</div>
								</div>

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
								<div class={classes.style__MainPageSubCircleStyle} />
							</button>

							<button
								class={clsx(
									classes.style__MainPageSubContainerStyle,
									classes.memory_completely_cleanup,
								)}
							>
								<div class={classes.style__MainPageSubImageStyle} />
								<span class={classes.style_MainPageSubTextStyle}>内存清理</span>
								<div class={classes.style__MainPageSubCircleStyle} />
							</button>

							<button
								class={clsx(classes.style__MainPageSubContainerStyle, classes.battery_optimization)}
							>
								<div class={classes.style__MainPageSubImageStyle} />
								<span class={classes.style_MainPageSubTextStyle}>省电优化</span>
								<div class={classes.style__MainPageSubCircleStyle} />
							</button>

							<button
								class={clsx(classes.style__MainPageSubContainerStyle, classes.application_manager)}
							>
								<div class={classes.style__MainPageSubImageStyle} />
								<span class={classes.style_MainPageSubTextStyle}>应用管理</span>
								<div class={classes.style__MainPageSubCircleStyle} />
							</button>

							<button
								class={clsx(classes.style__MainPageSubContainerStyle, classes.prevent_disturb)}
							>
								<div class={classes.style__MainPageSubImageStyle} />
								<span class={classes.style_MainPageSubTextStyle}>骚扰拦截</span>
								<div class={classes.style__MainPageSubCircleStyle} />
							</button>

							<button
								class={clsx(classes.style__MainPageSubContainerStyle, classes.item_data_usage)}
							>
								<div class={classes.style__MainPageSubImageStyle} />
								<span class={classes.style_MainPageSubTextStyle}>网络管理</span>
								<div class={classes.style__MainPageSubCircleStyle} />
							</button>

							<button class={clsx(classes.style__MainPageSubContainerStyle, classes.item_storage)}>
								<div class={classes.style__MainPageSubImageStyle} />
								<span class={classes.style_MainPageSubTextStyle}>存储空间</span>
								<div class={classes.style__MainPageSubCircleStyle} />
							</button>

							<button class={clsx(classes.style__MainPageSubContainerStyle, classes.item_advanced)}>
								<div class={classes.style__MainPageSubImageStyle} />
								<span class={classes.style_MainPageSubTextStyle}>高级设置</span>
								<div class={classes.style__MainPageSubCircleStyle} />
							</button>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
