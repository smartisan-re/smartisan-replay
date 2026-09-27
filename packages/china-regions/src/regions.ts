import regions from "./generated/regions.json" with { type: "json" };
import type { ChinaRegion } from "./types.ts";

export const chinaRegions: readonly ChinaRegion[] = regions as ChinaRegion[];
