import assert from "node:assert/strict";
import test from "node:test";
import { searchChinaLocations } from "../src/index.ts";

void test("matches and ranks Chinese names and pinyin", () => {
	assert.equal(searchChinaLocations("北京")[0]?.location.id, "1101");
	assert.equal(searchChinaLocations("beijing")[0]?.location.id, "1101");
	assert.ok(searchChinaLocations("bj").some((result) => result.location.id === "1101"));
});

void test("deduplicates filled nodes while preserving hierarchy for ambiguous names", () => {
	assert.deepEqual(
		searchChinaLocations("香港").map((result) => result.location.id),
		["8100"],
	);
	const chaoyang = searchChinaLocations("朝阳");
	assert.ok(chaoyang.some((result) => result.displayName === "朝阳区，北京市"));
	assert.ok(chaoyang.some((result) => result.displayName === "朝阳市，辽宁省"));
});
