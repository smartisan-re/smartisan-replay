import { ContextMenu } from "@sos/ui";
import { createMemo, For, Show } from "solid-js";
import type { WorldClockCity } from "../../../utils/world-clock-cities";
import menuClasses from "../../_styles/menu.module.scss";
import { EASTER_EGG_CITY_IDS } from "../_utils/cities";
import { createCityTimeFormatter } from "../_utils/time";
import WorldClockDial from "./WorldClockDial";
import classes from "./WorldTimeList.module.scss";

interface WorldTimeListProps {
	now: number;
	hour12: boolean;
	cities: readonly WorldClockCity[];
	onCityDelete: (id: string) => void;
}

export default function WorldTimeList(props: WorldTimeListProps) {
	const second = createMemo(() => Math.floor(props.now / 1000));

	return (
		<section aria-label="其他城市">
			<ul class={classes.list}>
				<For each={props.cities}>
					{(clock) => {
						const formatTime = createCityTimeFormatter(clock.timeZone);
						const display = createMemo(() => formatTime(second() * 1000, props.hour12));
						return (
							<ContextMenu.Root>
								<ContextMenu.Trigger
									render="li"
									class={classes.row}
									aria-label={clock.name}
									tabIndex={0}
								>
									<span class={classes.city}>{clock.name}</span>
									<WorldClockDial
										handAngles={display().handAngles}
										secondTick={second()}
										data-variant={display().variant}
										bomb={EASTER_EGG_CITY_IDS.has(clock.id)}
									/>
									<div class={classes.details}>
										<div class={classes.timeRow}>
											<time class={classes.time}>{display().time}</time>
											<Show when={display().amPm}>
												<span class={classes.amPm}>{display().amPm}</span>
											</Show>
										</div>
										<div class={classes.relativeRow}>
											<Show when={display().day}>
												<span class={classes.day}>{display().day}</span>
												<span class={classes.divider} aria-hidden="true" />
											</Show>
											<span class={classes.relativeTime}>{display().relativeTime}</span>
										</div>
									</div>
								</ContextMenu.Trigger>
								<ContextMenu.Portal>
									<ContextMenu.Positioner align="start">
										<ContextMenu.Popup>
											<ContextMenu.Item
												class={menuClasses.delete}
												onClick={() => props.onCityDelete(clock.id)}
											>
												删除
											</ContextMenu.Item>
										</ContextMenu.Popup>
									</ContextMenu.Positioner>
								</ContextMenu.Portal>
							</ContextMenu.Root>
						);
					}}
				</For>
			</ul>
		</section>
	);
}
