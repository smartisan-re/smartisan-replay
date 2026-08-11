import {
	useLocation,
	useNavigate,
	useParams,
	useSearchParams,
} from "@sos/app-weather/router.api.ts";
import { Drawer } from "@sos/ui";
import { createEffect, createMemo, createSignal, on, type JSX } from "solid-js";
import { appendCity, cities } from "../../../city-state.ts";
import type { City } from "../../../model.ts";
import { DEFAULT_CITY } from "../../../preset-cities.ts";
import AddCityPage from "./AddCityPage.tsx";
import { createCitySearch } from "./createCitySearch.ts";

export default function AddCityDrawer(): JSX.Element {
	const navigate = useNavigate();
	const params = useParams("/:cityId");
	const location = useLocation("/:cityId");
	const [searchParams] = useSearchParams("/:cityId");
	const search = createCitySearch();
	const [drawerOpen, setDrawerOpen] = createSignal(false);
	const addedCityIds = createMemo(() => new Set(cities().map((city) => city.id)));
	let pendingCityId: string | undefined;
	let searchInput: HTMLInputElement | undefined;

	const routeOpen = () => searchParams.addCity !== undefined;
	const currentCityId = () => params.cityId ?? DEFAULT_CITY.id;

	createEffect(
		on(routeOpen, (nextRouteOpen, previousRouteOpen) => {
			if (nextRouteOpen === previousRouteOpen) return;
			if (nextRouteOpen) search.reset();
			setDrawerOpen(nextRouteOpen);
		}),
	);

	const closeDrawer = () => setDrawerOpen(false);
	const selectCity = (candidate: City) => {
		const result = appendCity(candidate);
		if (result.status === "already-added") return;
		pendingCityId = result.city.id;
		closeDrawer();
	};
	const finishOpenChange = (open: boolean) => {
		if (open) return;

		const destinationId = pendingCityId;
		pendingCityId = undefined;
		if (destinationId !== undefined) {
			navigate({ to: "/:cityId", params: { cityId: destinationId } }, { replace: true, state: {} });
			return;
		}
		if (!routeOpen()) return;
		if (location.state?.addCityHistoryEntry) {
			navigate(-1);
			return;
		}

		navigate({ to: "/:cityId", params: { cityId: currentCityId() } }, { replace: true, state: {} });
	};

	return (
		<Drawer.Root
			open={drawerOpen()}
			onOpenChange={(open) => {
				if (!open) closeDrawer();
			}}
			onOpenChangeComplete={finishOpenChange}
			popupProps={{
				"aria-label": "添加城市",
				initialFocus: () => searchInput,
			}}
		>
			<AddCityPage
				query={search.query()}
				searchState={search.state()}
				addedCityIds={addedCityIds()}
				onQueryChange={search.updateQuery}
				onCitySelected={selectCity}
				searchInputRef={(element) => (searchInput = element)}
			/>
		</Drawer.Root>
	);
}
