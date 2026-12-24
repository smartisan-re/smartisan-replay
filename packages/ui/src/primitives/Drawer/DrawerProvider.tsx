import { createMemo, createSignal, type JSX } from "solid-js";
import {
	DrawerProviderContext,
	type DrawerProviderContextValue,
	type DrawerVisualState,
} from "./DrawerProviderContext.tsx";

export interface DrawerProviderProps {
	children?: JSX.Element;
}

/** Coordinates indentation effects across all descendant drawers without rendering an element. */
export function DrawerProvider(props: DrawerProviderProps): JSX.Element {
	const [openDrawers, setOpenDrawers] = createSignal<ReadonlySet<object>>(new Set());
	const [visualState, setVisualState] = createSignal<DrawerVisualState>({
		swipeProgress: 0,
		frontmostHeight: 0,
	});
	const active = createMemo(() => openDrawers().size > 0);

	function setDrawerOpen(drawer: object, open: boolean): void {
		setOpenDrawers((previous) => {
			if (previous.has(drawer) === open) return previous;
			const next = new Set(previous);
			if (open) next.add(drawer);
			else next.delete(drawer);
			return next;
		});
	}

	function removeDrawer(drawer: object): void {
		setDrawerOpen(drawer, false);
	}

	const context: DrawerProviderContextValue = {
		active,
		setDrawerOpen,
		removeDrawer,
		visualState: {
			swipeProgress: () => visualState().swipeProgress,
			frontmostHeight: () => visualState().frontmostHeight,
			set(nextState) {
				setVisualState((previous) => {
					const swipeProgress = resolveFiniteValue(nextState.swipeProgress, previous.swipeProgress);
					const frontmostHeight = resolveFiniteValue(
						nextState.frontmostHeight,
						previous.frontmostHeight,
					);
					if (
						swipeProgress === previous.swipeProgress &&
						frontmostHeight === previous.frontmostHeight
					) {
						return previous;
					}
					return { swipeProgress, frontmostHeight };
				});
			},
		},
	};

	return (
		<DrawerProviderContext.Provider value={context}>
			{props.children}
		</DrawerProviderContext.Provider>
	);
}

function resolveFiniteValue(next: number | undefined, previous: number): number {
	if (next === undefined) return previous;
	return Number.isFinite(next) ? next : 0;
}

export namespace DrawerProvider {
	export type Props = DrawerProviderProps;
}
