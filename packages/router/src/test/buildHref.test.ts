import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildHref } from "../utils/buildHref.ts";
import { parseHash } from "../utils/hash.ts";

void describe("buildHref", () => {
	void it("serializes path params and omits absent optional params", () => {
		assert.equal(
			buildHref({
				to: "/cities/:cityId/stations/:stationId?",
				params: { cityId: "北京" },
			}),
			"/cities/%E5%8C%97%E4%BA%AC/stations",
		);
		assert.equal(buildHref({ to: "/:section?" }), "/");
	});

	void it("serializes wildcards while preserving path separators", () => {
		assert.equal(
			buildHref({
				to: "/files/*path",
				params: { path: ["设计稿", "a b.png"] },
			}),
			"/files/%E8%AE%BE%E8%AE%A1%E7%A8%BF/a%20b.png",
		);
	});

	void it("sorts search keys, repeats arrays, and omits empty values", () => {
		assert.equal(
			buildHref({
				to: "/cities",
				search: {
					region: "华北",
					active: true,
					tags: ["favorite", "capital"],
					empty: [],
					missing: null,
				},
			}),
			"/cities?active=true&region=%E5%8D%8E%E5%8C%97&tags=favorite&tags=capital",
		);
	});

	void it("serializes a typed target into one href", () => {
		assert.equal(
			buildHref({
				to: "/cities/:cityId",
				params: { cityId: 10 },
				search: { tab: "weather" },
				hash: "hourly forecast",
			}),
			"/cities/10?tab=weather#hourly%20forecast",
		);
	});

	void it("rejects missing, unknown, and malformed values", () => {
		assert.throws(() => buildHref({ to: "/cities/:cityId" }), /cityId/);
		assert.throws(
			() => buildHref({ to: "/cities", params: { cityId: "beijing" } }),
			/Unknown path parameter/,
		);
		assert.throws(() => buildHref({ to: "/files/*" }), /unnamed wildcard/);
		assert.throws(() => buildHref({ to: "/cities", hash: "#details" }), /must not start/);
	});
});

void describe("parseHash", () => {
	void it("removes the prefix, decodes the value, and maps an empty hash to undefined", () => {
		assert.equal(parseHash("#hourly%20forecast"), "hourly forecast");
		assert.equal(parseHash(""), undefined);
		assert.equal(parseHash("#"), undefined);
	});
});
