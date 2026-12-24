import classes from "@sos/app-lock-screen/components/LockScreenClassic/LockScreenClassic.module.scss";
import { createMemo, createSignal, onCleanup, onMount } from "solid-js";

export default function LockScreenClassic(props: {
	wallpaperUrl: string;
	theme: "dark" | "light";
}) {
	const [now, setNow] = createSignal(new Date());
	const hour12 = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12;
	const weekdayFormatter = new Intl.DateTimeFormat("zh-CN", { weekday: "short" });
	const time = createMemo(() => {
		const hours = now().getHours();
		// 原版 24 小时制使用 kk:mm，因此午夜显示 24:xx。
		return `${hour12 ? hours % 12 || 12 : hours || 24}:${String(now().getMinutes()).padStart(2, "0")}`;
	});
	const date = createMemo(
		() =>
			`${String(now().getMonth() + 1).padStart(2, "0")}.${String(now().getDate()).padStart(2, "0")}`,
	);
	const weekday = createMemo(() => weekdayFormatter.format(now()));

	onMount(() => {
		let timer: ReturnType<typeof setTimeout> | undefined;
		const refresh = () => {
			clearTimeout(timer);
			const current = new Date();
			setNow(current);
			if (!document.hidden) {
				timer = setTimeout(refresh, 60_000 - (current.getTime() % 60_000));
			}
		};
		refresh();
		document.addEventListener("visibilitychange", refresh);
		window.addEventListener("focus", refresh);
		onCleanup(() => {
			clearTimeout(timer);
			document.removeEventListener("visibilitychange", refresh);
			window.removeEventListener("focus", refresh);
		});
	});

	return (
		<div class={classes.keyguard_host_view} data-theme={props.theme} aria-label="锁屏">
			<div
				class={classes.statusbar_bg}
				style={{ "background-image": `url("${props.wallpaperUrl}")` }}
				aria-hidden="true"
			/>
			<div class={classes.keyguard_content}>
				<div
					class={classes.desk_kg}
					style={{ "background-image": `url("${props.wallpaperUrl}")` }}
					aria-hidden="true"
				/>
				<div class={classes.desk_kg_shadow} aria-hidden="true" />
				<div class={classes.base_bar}>
					<div
						class={classes.basebar_bg}
						style={{ "background-image": `url("${props.wallpaperUrl}")` }}
						aria-hidden="true"
					/>
					<div class={classes.base_bar_bg} aria-hidden="true" />
					<div class={classes.base_bar_left_lay}>
						<time class={classes.tv_time}>{time()}</time>
						<div class={classes.base_bar_date_lay}>
							<span class={classes.tv_am_pm} data-hour12={hour12 || undefined}>
								{hour12 ? (now().getHours() < 12 ? "上午" : "下午") : ""}
							</span>
							<div class={classes.calendar}>
								<span class={classes.tv_week_day}>{weekday()}</span>
								<span class={classes.tv_date}>{date()}</span>
							</div>
						</div>
					</div>
					<div class={classes.separator_v} aria-hidden="true" />
					<div class={classes.showedIcons}>
						<div class={classes.btn_showed1} role="img" aria-label="电话" />
						<div class={classes.btn_showed2} role="img" aria-label="短信" />
						<div class={classes.btn_showed3} role="img" aria-label="相机" />
					</div>
				</div>
			</div>
		</div>
	);
}
