import { Pagination } from "@sos/ui/primitive";
import { createMemo, createSignal, For, onCleanup, onMount, type JSX } from "solid-js";
import type { City } from "../../../../model.ts";
import classes from "./index.module.scss";

interface WeatherPaginationProps {
	class?: string;
	cities: readonly City[];
	value: string;
	onValueChange: (cityId: string) => void;
}

export default function WeatherPagination(props: WeatherPaginationProps): JSX.Element {
	const [paginationItemWidth, setPaginationItemWidth] = createSignal(0);
	const currentIndex = createMemo(() => props.cities.findIndex((city) => city.id === props.value));
	let paginationItemMeasure!: HTMLButtonElement;

	const measurePaginationItem = () => {
		setPaginationItemWidth(paginationItemMeasure.getBoundingClientRect().width);
	};

	onMount(() => {
		measurePaginationItem();

		const observer = new ResizeObserver(measurePaginationItem);
		observer.observe(paginationItemMeasure);
		onCleanup(() => observer.disconnect());
	});

	const stepCity = (steps: number) => {
		const nextIndex = Math.min(props.cities.length - 1, Math.max(0, currentIndex() + steps));
		props.onValueChange(props.cities[nextIndex]!.id);
	};

	return (
		<Pagination.Root value={props.value} onValueChange={props.onValueChange}>
			<Pagination.List
				classList={{ [classes.indicate!]: true, ...(props.class ? { [props.class]: true } : {}) }}
				aria-label="选择城市"
				stepDistance={paginationItemWidth()}
				gestureAxis="horizontal"
				onPageStep={stepCity}
			>
				<For each={props.cities}>
					{(city, index) => (
						<Pagination.Item
							ref={(element) => {
								if (index() === 0) paginationItemMeasure = element;
							}}
							class={classes.indicateItem}
							value={city.id}
							aria-label={city.name}
						/>
					)}
				</For>
			</Pagination.List>
		</Pagination.Root>
	);
}
