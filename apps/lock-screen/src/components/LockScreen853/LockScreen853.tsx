import classes from "@sos/app-lock-screen/components/LockScreen853/LockScreen853.module.scss";
import { createMemo, createSignal, onCleanup, onMount, Show } from "solid-js";

/**
 * @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/priv-app/KeyguardSmartisan/app/src/main/java/com/smartisanos/utils/KeyguardUtils.java — updateTimeViewForLargeTime / getDateString
 */
export default function LockScreen853(props: { wallpaperUrl: string; theme: "dark" | "light" }) {
	const [now, setNow] = createSignal(new Date());
	const hour12 = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12;
	const weekdayFormatter = new Intl.DateTimeFormat("zh-CN", { weekday: "short" });
	const time = createMemo(() => {
		const hours = now().getHours();
		// 原版使用 hh:mm / kk:mm，保留小时前导零；24 小时制的午夜显示 24:xx。
		const hour = hour12 ? hours % 12 || 12 : hours || 24;
		return `${String(hour).padStart(2, "0")}:${String(now().getMinutes()).padStart(2, "0")}`;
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
				class={classes.desk_kg}
				style={{ "background-image": `url("${props.wallpaperUrl}")` }}
				aria-hidden="true"
			/>
			<div class={classes.slide_content}>
				<div class={classes.tpage_time_container}>
					<div class={classes.dateRow}>
						<Show when={hour12}>
							<span class={classes.tv_am_pm}>{now().getHours() < 12 ? "上午" : "下午"}</span>
						</Show>
						<span class={classes.tv_week_day}>{weekday()}</span>
						<span class={classes.tv_date}>{date()}</span>
					</div>
					<time class={classes.tv_time}>{time()}</time>
				</div>
				<div class={classes.btn_goto_widget} role="img" aria-label="小工具" />
				<div class={classes.btn_goto_camera} role="img" aria-label="相机" />
			</div>
		</div>
	);
}
