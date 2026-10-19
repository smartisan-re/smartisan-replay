import { createMemo, For } from "solid-js";
import type { LapRecord } from "../../../components/StopwatchProvider";
import { formatStopwatchTime } from "../_utils/time";
import classes from "./StopwatchRecords.module.scss";

interface StopwatchRecordsProps {
	records: readonly LapRecord[];
	elapsed: number;
}

export default function StopwatchRecords(props: StopwatchRecordsProps) {
	const orderedRecords = createMemo(() => [...props.records].reverse());

	return (
		<ol class={classes.root} aria-label="打点记录">
			<For each={orderedRecords()}>
				{(record, index) => (
					<li class={classes.row}>
						<span>{record.id}</span>
						<span class={classes.time}>{formatStopwatchTime(record.total)}</span>
						{/* 原版首行展示当前段计时，其他行展示到下一次打点的间隔。 */}
						<span class={classes.difference}>
							+{" "}
							{formatStopwatchTime(
								(index() === 0 ? props.elapsed : orderedRecords()[index() - 1]!.total) -
									record.total,
							)}
						</span>
					</li>
				)}
			</For>
		</ol>
	);
}
