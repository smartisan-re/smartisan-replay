import { useLocation, useNavigate, useSearchParams } from "@sos/app-clock/router.api.ts";
import { Sheet } from "@sos/ui";
import { createEffect, createMemo, createSignal, on } from "solid-js";
import { useWorldClock } from "../../../../components/WorldClockProvider";
import type { WorldClockCity } from "../../../../utils/world-clock-cities";
import { MAX_WORLD_CLOCKS, searchCities } from "../../_utils/cities";
import AddCityPage from "./AddCityPage";
import classes from "./index.module.scss";

export default function AddCitySheet() {
	const clock = useWorldClock();
	const navigate = useNavigate();
	const location = useLocation("/worldclock");
	const [searchParams] = useSearchParams("/worldclock");
	const [open, setOpen] = createSignal(false);
	const [query, setQuery] = createSignal("");
	const addedCityIds = createMemo(() => new Set(clock.cities().map((city) => city.id)));
	const results = createMemo(() => searchCities(query()));
	const routeOpen = () => searchParams.addCity !== undefined;

	createEffect(
		on(routeOpen, (next) => {
			if (next) setQuery("");
			setOpen(next);
		}),
	);

	function selectCity(city: WorldClockCity) {
		clock.addCity(city);
		setOpen(false);
	}

	function finishOpenChange(next: boolean) {
		if (next || !routeOpen()) return;
		if (location.state?.addCityHistoryEntry) navigate(-1);
		else navigate({ to: "/worldclock" }, { replace: true, state: {} });
	}

	return (
		<Sheet.Root
			open={open()}
			onOpenChange={setOpen}
			onOpenChangeComplete={finishOpenChange}
			popupProps={{ "aria-label": "添加世界时钟城市", class: classes.popup }}
		>
			<Sheet.Content class={classes.dialogFrame}>
				<AddCityPage
					query={query()}
					onQueryChange={setQuery}
					results={results()}
					addedCityIds={addedCityIds()}
					limitReached={clock.cities().length >= MAX_WORLD_CLOCKS}
					onCitySelected={selectCity}
				/>
			</Sheet.Content>
		</Sheet.Root>
	);
}
