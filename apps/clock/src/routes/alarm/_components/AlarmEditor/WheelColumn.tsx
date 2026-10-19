import { createEffect, createMemo, For, on, onCleanup, onMount } from "solid-js";
import classes from "./WheelColumn.module.scss";

interface WheelOption {
	value: number;
	label: string;
}

interface WheelColumnProps {
	label: string;
	/** Non-empty options; value must match one of the options. */
	options: readonly WheelOption[];
	value: number;
	onValueChange: (value: number) => void;
}

export default function WheelColumn(props: WheelColumnProps) {
	let scroller!: HTMLDivElement;
	const elements: HTMLDivElement[] = [];
	const selectedIndex = createMemo(() =>
		props.options.findIndex((option) => option.value === props.value),
	);

	function getNearestIndex() {
		const center = scroller.scrollTop + scroller.clientHeight / 2;
		let nearest = 0;
		let distance = Infinity;
		for (let index = 0; index < props.options.length; index++) {
			const element = elements[index]!;
			const nextDistance = Math.abs(element.offsetTop + element.offsetHeight / 2 - center);
			if (nextDistance < distance) {
				nearest = index;
				distance = nextDistance;
			}
		}
		return nearest;
	}

	function scrollToIndex(index: number, behavior: ScrollBehavior = "auto") {
		const element = elements[index]!;
		// offset* 与 scrollTop 同为布局像素，不受 Sheet 入场时的 scale 影响。
		scroller.scrollTo({
			top: element.offsetTop + element.offsetHeight / 2 - scroller.clientHeight / 2,
			behavior,
		});
	}

	function handleScroll() {
		const option = props.options[getNearestIndex()]!;
		if (option.value !== props.value) props.onValueChange(option.value);
	}

	function handleKeyDown(event: KeyboardEvent) {
		const index = selectedIndex();
		let next: number;
		switch (event.key) {
			case "ArrowUp":
				next = Math.max(0, index - 1);
				break;
			case "ArrowDown":
				next = Math.min(props.options.length - 1, index + 1);
				break;
			case "Home":
				next = 0;
				break;
			case "End":
				next = props.options.length - 1;
				break;
			default:
				return;
		}
		event.preventDefault();
		scrollToIndex(next, "smooth");
	}

	createEffect(
		on(selectedIndex, (index) => {
			// 用户滚动已经选中了这一项，不回写位置或打断浏览器的惯性、吸附。
			if (getNearestIndex() !== index) scrollToIndex(index);
		}),
	);

	onMount(() => {
		scrollToIndex(selectedIndex());
		let height = scroller.clientHeight;
		const observer = new ResizeObserver(() => {
			const nextHeight = scroller.clientHeight;
			// 两列、三列切换只改变列宽，不应打断原来的滚动。
			if (nextHeight === height) return;
			height = nextHeight;
			scrollToIndex(selectedIndex());
		});
		observer.observe(scroller);
		onCleanup(() => observer.disconnect());
	});

	return (
		<div
			role="spinbutton"
			aria-label={props.label}
			aria-valuemin={props.options[0]!.value}
			aria-valuemax={props.options[props.options.length - 1]!.value}
			aria-valuenow={props.value}
			aria-valuetext={props.options[selectedIndex()]!.label}
			tabIndex={0}
			onKeyDown={handleKeyDown}
		>
			{/* 渐隐只作用于滚动内容，不裁掉外层的键盘焦点轮廓。 */}
			<div ref={scroller} class={classes.scroller} onScroll={handleScroll}>
				<div class={classes.options} aria-hidden="true">
					<For each={props.options}>
						{(option, index) => (
							<div
								ref={(element) => (elements[index()] = element)}
								class={classes.option}
								data-selected={option.value === props.value ? "" : undefined}
								onClick={() => scrollToIndex(index(), "smooth")}
							>
								{option.label}
							</div>
						)}
					</For>
				</div>
			</div>
		</div>
	);
}
