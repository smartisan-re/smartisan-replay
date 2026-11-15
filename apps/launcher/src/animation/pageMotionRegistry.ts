import type { PageEffectId } from "./pageEffectCatalog";
import type { PageMotionStrategy } from "./pageMotion";
import { defaultPageMotionStrategy } from "./pageMotionDefault";
import { gatherIconMotionStrategy } from "./pageMotionGatherIcon";
import { louverMotionStrategy } from "./pageMotionLouver";
import { rotateIconMotionStrategy } from "./pageMotionRotateIcon";
import { rotatePageMotionStrategy } from "./pageMotionRotatePage";
import { splitIconMotionStrategy } from "./pageMotionSplitIcon";
import { switchCardMotionStrategy } from "./pageMotionSwitchCard";

export interface PageMotionRegistry {
	implementedEffects: readonly PageEffectId[];
	implementedId(value: string | null | undefined): PageEffectId | undefined;
	resolve(effectId: PageEffectId): PageMotionStrategy;
}

export function createPageMotionRegistry(
	strategies: readonly PageMotionStrategy[],
): PageMotionRegistry {
	const byId = new Map<PageEffectId, PageMotionStrategy>();
	for (const strategy of strategies) {
		const effectId = strategy.definition.id;
		if (byId.has(effectId)) throw new RangeError(`Duplicate page motion strategy ${effectId}`);
		byId.set(effectId, strategy);
	}
	return {
		implementedEffects: [...byId.keys()],
		implementedId(value) {
			return value !== null && value !== undefined && byId.has(value as PageEffectId)
				? (value as PageEffectId)
				: undefined;
		},
		resolve(effectId) {
			const strategy = byId.get(effectId);
			if (!strategy) throw new RangeError(`Page motion strategy ${effectId} is not implemented`);
			return strategy;
		},
	};
}

export const pageMotionRegistry = createPageMotionRegistry([
	defaultPageMotionStrategy,
	rotatePageMotionStrategy,
	louverMotionStrategy,
	switchCardMotionStrategy,
	rotateIconMotionStrategy,
	splitIconMotionStrategy,
	gatherIconMotionStrategy,
]);
