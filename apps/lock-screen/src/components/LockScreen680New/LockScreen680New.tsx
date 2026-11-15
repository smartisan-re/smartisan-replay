import classes from "@sos/app-lock-screen/components/LockScreen680New/LockScreen680New.module.scss";
import { createMemo, createSignal, onCleanup, onMount, Show } from "solid-js";

/**
 * @source 6.8.0/system/priv-app/KeyguardSmartisan/app/src/main/java/com/smartisanos/utils/KeyguardUtils.java — updateTimeViewForLargeTime / getDateString
 */
export default function LockScreen680New(props: { wallpaperUrl: string; theme: "dark" | "light" }) {
	const [now, setNow] = createSignal(new Date());
	const hour12 = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12;
	const weekdayFormatter = new Intl.DateTimeFormat("zh-CN", { weekday: "short" });
	const time = createMemo(() => {
		const hours = now().getHours();
		// 原版为 hh\nmm / kk\nmm；24 小时制的午夜显示 24。
		const hour = hour12 ? hours % 12 || 12 : hours || 24;
		return `${String(hour).padStart(2, "0")}\n${String(now().getMinutes()).padStart(2, "0")}`;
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
			<div class={classes.new_layout}>
				<time class={classes.tv_time}>{time()}</time>
				<div class={classes.signal_info_container}>
					<div class={classes.multi_card_signal_cluster} role="img" aria-label="单卡，信号满格">
						<div class={classes.mobile_combo}>
							<div class={classes.mobile_signal} />
						</div>
					</div>
					<div class={classes.battery_view} role="img" aria-label="电量 100%，未充电" />
				</div>
				<div class={classes.dateRow}>
					<Show when={hour12}>
						<span class={classes.tv_am_pm}>{now().getHours() < 12 ? "上午" : "下午"}</span>
					</Show>
					<span class={classes.tv_week_day}>{weekday()}</span>
					<span class={classes.tv_date}>{date()}</span>
				</div>
			</div>
		</div>
	);
}
