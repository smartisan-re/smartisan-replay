import { Prompt } from "@sos/ui";
import { createMemo } from "solid-js";
import { useTimer } from "../../components/TimerProvider";
import classes from "./TimerCompletionPrompt.module.scss";

// @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/priv-app/ClockSmartisan/app/src/main/java/com/smartisanos/clock/TimeUp.java
export default function TimerCompletionPrompt() {
	const timer = useTimer();
	// 关闭过渡期间保留上一轮内容。
	const duration = createMemo<number>((previous) => timer.completedDuration() ?? previous, 0);
	const message = createMemo(() => {
		const totalSeconds = Math.floor(duration() / 1000);
		const minutes = Math.floor(totalSeconds / 60);
		const seconds = totalSeconds % 60;
		const time = [minutes ? `${minutes} 分钟` : "", seconds ? `${seconds} 秒` : ""]
			.filter(Boolean)
			.join(" ");
		return `时长为 ${time} 的计时结束`;
	});

	return (
		<Prompt.Root
			open={timer.completedDuration() !== undefined}
			withChrome
			headerProps={{ children: () => <Prompt.Title>提醒</Prompt.Title> }}
			bodyProps={{ class: classes.content }}
			actions={[{ children: "确定", props: { onClick: timer.dismissCompletion } }]}
		>
			{message()}
		</Prompt.Root>
	);
}
