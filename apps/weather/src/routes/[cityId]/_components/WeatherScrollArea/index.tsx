import { createContext, createEffect, onCleanup, onMount, type JSX, useContext } from "solid-js";
import classes from "./index.module.scss";

interface WeatherScrollAreaContextValue {
	value: () => string;
	registerItem: (value: string, element: HTMLDivElement) => () => void;
}

const WeatherScrollAreaContext = createContext<WeatherScrollAreaContextValue>();

export interface WeatherScrollAreaRootProps {
	children?: JSX.Element;
	class?: string;
	value: string;
	onValueChange?: (value: string) => void;
}

function WeatherScrollAreaRoot(props: WeatherScrollAreaRootProps): JSX.Element {
	const items = new Map<string, HTMLDivElement>();
	let groupContainer!: HTMLDivElement;
	let progressFrame: number | undefined;
	let settleTimer: number | undefined;

	const itemScrollLeft = (item: HTMLDivElement): number => {
		return (
			item.getBoundingClientRect().left -
			groupContainer.getBoundingClientRect().left +
			groupContainer.scrollLeft
		);
	};

	const updateProgress = () => {
		progressFrame = undefined;
		if (groupContainer.clientWidth === 0) return;

		const scrollLeft = groupContainer.scrollLeft;
		const viewportWidth = groupContainer.clientWidth;
		for (const item of items.values()) {
			const progress = (itemScrollLeft(item) - scrollLeft) / viewportWidth;
			item.style.setProperty("--weather-scroll-progress", `${progress}`);
		}
	};

	const scheduleProgressUpdate = () => {
		if (progressFrame !== undefined) return;
		progressFrame = requestAnimationFrame(updateProgress);
	};

	const closestSnappedItem = (): [string, HTMLDivElement] | undefined => {
		let closestItem: [string, HTMLDivElement] | undefined;
		let closestDistance = Number.POSITIVE_INFINITY;

		for (const entry of items) {
			const distance = Math.abs(itemScrollLeft(entry[1]) - groupContainer.scrollLeft);
			if (distance < closestDistance) {
				closestItem = entry;
				closestDistance = distance;
			}
		}

		return closestDistance <= 1 ? closestItem : undefined;
	};

	const finishScroll = () => {
		if (settleTimer !== undefined) {
			window.clearTimeout(settleTimer);
			settleTimer = undefined;
		}
		const closestItem = closestSnappedItem();
		if (closestItem && closestItem[0] !== props.value) {
			props.onValueChange?.(closestItem[0]);
		}
	};

	const handleScroll = () => {
		scheduleProgressUpdate();
		if (settleTimer !== undefined) window.clearTimeout(settleTimer);
		settleTimer = window.setTimeout(finishScroll, 120);
	};

	const alignToValue = (value = props.value) => {
		const item = items.get(value);
		if (!item) return;
		const left = itemScrollLeft(item);
		if (Math.abs(groupContainer.scrollLeft - left) > 1) {
			groupContainer.scrollTo({ left, behavior: "auto" });
		}
		updateProgress();
	};

	const registerItem = (value: string, element: HTMLDivElement) => {
		items.set(value, element);
		queueMicrotask(alignToValue);
		return () => {
			if (items.get(value) === element) items.delete(value);
		};
	};

	createEffect(() => {
		const value = props.value;
		queueMicrotask(() => alignToValue(value));
	});

	onMount(() => {
		const resizeObserver = new ResizeObserver(() => alignToValue());
		resizeObserver.observe(groupContainer);
		groupContainer.addEventListener("scrollend", finishScroll);
		alignToValue();

		onCleanup(() => {
			resizeObserver.disconnect();
			groupContainer.removeEventListener("scrollend", finishScroll);
		});
	});

	onCleanup(() => {
		if (progressFrame !== undefined) cancelAnimationFrame(progressFrame);
		if (settleTimer !== undefined) window.clearTimeout(settleTimer);
	});

	return (
		<WeatherScrollAreaContext.Provider value={{ value: () => props.value, registerItem }}>
			<div
				ref={(element) => (groupContainer = element)}
				class={classes.group_container}
				classList={props.class ? { [props.class]: true } : undefined}
				role="region"
				aria-label="城市天气"
				tabIndex={0}
				onScroll={handleScroll}
			>
				{props.children}
			</div>
		</WeatherScrollAreaContext.Provider>
	);
}

export interface WeatherScrollAreaItemProps {
	children?: JSX.Element;
	class?: string;
	value: string;
}

function WeatherScrollAreaItem(props: WeatherScrollAreaItemProps): JSX.Element {
	const context = useContext(WeatherScrollAreaContext)!;
	const active = () => context.value() === props.value;
	let item!: HTMLDivElement;

	onMount(() => {
		onCleanup(context.registerItem(props.value, item));
	});

	return (
		<div
			ref={(element) => (item = element)}
			class={classes.weatherScrollItem}
			classList={props.class ? { [props.class]: true } : undefined}
			data-active={active() ? "" : undefined}
			aria-hidden={active() ? undefined : "true"}
			inert={!active()}
		>
			{props.children}
		</div>
	);
}

export const WeatherScrollArea = {
	Root: WeatherScrollAreaRoot,
	Item: WeatherScrollAreaItem,
};
