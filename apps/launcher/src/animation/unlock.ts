import type { LauncherGridMode } from "../layout/design";
import type { ThemeRgb } from "../theme/contract";
import unlock9Xml from "../theme/shared/assets/animation/unlock9.xml?raw";
import unlock12Xml from "../theme/shared/assets/animation/unlock12.xml?raw";
import unlock16Xml from "../theme/shared/assets/animation/unlock16.xml?raw";
import unlock20Xml from "../theme/shared/assets/animation/unlock20.xml?raw";
import { ease, type EasingName } from "./easing";

interface UnlockPass {
	duration: number;
	easing: EasingName;
	targetAlpha: number;
	targetScale: number;
}

interface UnlockTrack {
	delay: number;
	initialAlpha: number;
	initialScale: number;
	passes: readonly UnlockPass[];
}

interface UnlockDefinition {
	durationMs: number;
	totalFrames: number;
	cells: readonly UnlockTrack[];
	batchShadow: UnlockTrack;
	statusBar: UnlockTrack;
	navigationBar: UnlockTrack;
	dock: UnlockTrack;
	background: UnlockTrack;
}

export type UnlockPhase = "delay" | "active" | "complete";

export interface UnlockValue {
	alpha: number;
	scale: number;
	phase: UnlockPhase;
}

export interface UnlockFrame {
	complete: boolean;
	cells: readonly UnlockValue[];
	batchShadow: UnlockValue;
	statusBar: UnlockValue;
	navigationBar: UnlockValue;
	dock: UnlockValue;
	background: UnlockValue;
	/** Original `UnlockAnimationXML.c.b()` background color pass. */
	backgroundColorProgress: number;
	/** Original Dock surface child `DockView.o()` linear color pass. */
	dockSurfaceColorProgress: number;
}

const XML_BY_MODE = {
	9: unlock9Xml,
	12: unlock12Xml,
	16: unlock16Xml,
	20: unlock20Xml,
} satisfies Record<LauncherGridMode, string>;

const SPECIAL_TRACKS = {
	batchShadow: ["batchshadow", 555],
	statusBar: ["statusbar", 666],
	navigationBar: ["navigationbar", 777],
	dock: ["dock", 888],
	background: ["background", 999],
} as const;

function attributes(source: string) {
	return Object.fromEntries(
		[...source.matchAll(/([\w]+)="([^"]+)"/g)].map((match) => [match[1]!, match[2]!]),
	);
}

function numeric(value: string | undefined, field: string) {
	const parsed = Number(value?.replace(/f$/i, ""));
	if (!Number.isFinite(parsed)) throw new RangeError(`Invalid unlock XML ${field}: ${value}`);
	return parsed;
}

function parseTrack(openTag: string, body: string): UnlockTrack {
	const trackAttributes = attributes(openTag);
	const passes = [...body.matchAll(/<pass\b([^>]*)\/>/g)].map((match) => {
		const passAttributes = attributes(match[1]!);
		return {
			duration: numeric(passAttributes.duration, "pass.duration"),
			easing: passAttributes.interpolator as EasingName,
			targetAlpha: numeric(passAttributes.target_alpha, "pass.target_alpha"),
			targetScale: numeric(passAttributes.target_scale, "pass.target_scale"),
		};
	});
	const expectedPassCount = numeric(trackAttributes.animcount, "track.animcount");
	if (!Number.isInteger(expectedPassCount) || expectedPassCount !== passes.length) {
		throw new RangeError(
			`Unlock XML track declares ${expectedPassCount} passes but contains ${passes.length}`,
		);
	}
	return {
		delay: numeric(trackAttributes.delay_frame, "track.delay_frame"),
		initialAlpha: numeric(trackAttributes.init_alpha, "track.init_alpha"),
		initialScale: numeric(trackAttributes.init_scale, "track.init_scale"),
		passes,
	};
}

function parseSpecialTrack(xml: string, tag: string, expectedIndex: number) {
	const match = xml.match(new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)<\\/${tag}>`));
	if (!match) throw new RangeError(`Missing unlock ${tag} track`);
	const index = numeric(attributes(match[1]!).index, `${tag}.index`);
	if (index !== expectedIndex) {
		throw new RangeError(`Unlock ${tag} index must be ${expectedIndex}, received ${index}`);
	}
	return parseTrack(match[1]!, match[2]!);
}

/**
 * Parses the original Launcher's complete UnlockAnimation schema.
 *
 * Source: `LauncherSmartisanNew/assets/unlock{9,12,16,20}.xml` and
 * `com.smartisanos.launcher.x.x.{a,b}` (`UnlockAnimationXML` and its inflater).
 * The inflater first checks `/system/etc`, then the active theme and finally
 * these APK assets; the reference ROM contains no earlier unlock XML override.
 */
export function parseUnlockDefinition(mode: LauncherGridMode, xml: string): UnlockDefinition {
	const root = xml.match(/<UnlockAnimation\b([^>]*)>/);
	if (!root) throw new RangeError("Missing UnlockAnimation root");
	const rootAttributes = attributes(root[1]!);
	const cellsByIndex = new Map<number, UnlockTrack>();
	for (const match of xml.matchAll(/<cell\b([^>]*)>([\s\S]*?)<\/cell>/g)) {
		const index = numeric(attributes(match[1]!).index, "cell.index");
		if (!Number.isInteger(index) || index < 0 || index >= mode) {
			throw new RangeError(`Unlock mode ${mode} has out-of-range cell index ${index}`);
		}
		if (cellsByIndex.has(index)) {
			throw new RangeError(`Unlock mode ${mode} has duplicate cell index ${index}`);
		}
		cellsByIndex.set(index, parseTrack(match[1]!, match[2]!));
	}
	const cells = Array.from({ length: mode }, (_, index) => {
		const track = cellsByIndex.get(index);
		if (!track) throw new RangeError(`Unlock mode ${mode} is missing cell index ${index}`);
		return track;
	});
	return {
		durationMs: numeric(rootAttributes.totalDuration, "totalDuration") * 1000,
		totalFrames: numeric(rootAttributes.totalFame, "totalFame"),
		cells,
		batchShadow: parseSpecialTrack(xml, ...SPECIAL_TRACKS.batchShadow),
		statusBar: parseSpecialTrack(xml, ...SPECIAL_TRACKS.statusBar),
		navigationBar: parseSpecialTrack(xml, ...SPECIAL_TRACKS.navigationBar),
		dock: parseSpecialTrack(xml, ...SPECIAL_TRACKS.dock),
		background: parseSpecialTrack(xml, ...SPECIAL_TRACKS.background),
	};
}

const DEFINITIONS = Object.fromEntries(
	Object.entries(XML_BY_MODE).map(([mode, xml]) => [
		mode,
		parseUnlockDefinition(Number(mode) as LauncherGridMode, xml),
	]),
) as Record<`${LauncherGridMode}`, UnlockDefinition>;

export function unlockDurationMs(mode: LauncherGridMode) {
	return DEFINITIONS[mode].durationMs;
}

function interpolate(from: number, to: number, progress: number) {
	return from + (to - from) * progress;
}

function sampleTrack(
	definition: Readonly<UnlockDefinition>,
	track: Readonly<UnlockTrack>,
	elapsedMs: number,
): UnlockValue {
	if (elapsedMs >= definition.durationMs) return { alpha: 0, scale: 1, phase: "complete" };
	const frameDurationMs = definition.durationMs / definition.totalFrames;
	let frame = Math.max(0, elapsedMs) / frameDurationMs - track.delay;
	let alpha = track.initialAlpha;
	let scale = track.initialScale;
	if (frame < 0) return { alpha, scale, phase: "delay" };

	for (const currentPass of track.passes) {
		if (frame <= currentPass.duration) {
			const progress = ease(currentPass.easing, frame / currentPass.duration);
			return {
				alpha: interpolate(alpha, currentPass.targetAlpha, progress),
				scale: interpolate(scale, currentPass.targetScale, progress),
				phase: "active",
			};
		}
		frame -= currentPass.duration;
		alpha = currentPass.targetAlpha;
		scale = currentPass.targetScale;
	}
	return { alpha, scale, phase: "active" };
}

function backgroundColorProgress(definition: Readonly<UnlockDefinition>, elapsedMs: number) {
	if (elapsedMs >= definition.durationMs) return 1;
	const track = definition.background;
	const firstPass = track.passes[0];
	if (!firstPass) return 1;
	const frameDurationMs = definition.durationMs / definition.totalFrames;
	const frame = Math.max(0, elapsedMs) / frameDurationMs - track.delay;
	if (frame <= 0) return 0;
	return ease(firstPass.easing, Math.min(1, frame / firstPass.duration));
}

function dockSurfaceColorProgress(definition: Readonly<UnlockDefinition>, elapsedMs: number) {
	// Source: `UnlockAnimationXML.c.d()` starts DockView.o() at t=0 and uses
	// `g = delay_frame + sum(pass.duration)` as one linear color duration.
	const durationFrames =
		definition.dock.delay + definition.dock.passes.reduce((sum, pass) => sum + pass.duration, 0);
	const durationMs = durationFrames * (definition.durationMs / definition.totalFrames);
	return Math.min(1, Math.max(0, elapsedMs) / durationMs);
}

export function sampleUnlockFrame(mode: LauncherGridMode, elapsedMs: number): UnlockFrame {
	const definition = DEFINITIONS[mode];
	return {
		complete: elapsedMs >= definition.durationMs,
		cells: definition.cells.map((track) => sampleTrack(definition, track, elapsedMs)),
		batchShadow: sampleTrack(definition, definition.batchShadow, elapsedMs),
		statusBar: sampleTrack(definition, definition.statusBar, elapsedMs),
		navigationBar: sampleTrack(definition, definition.navigationBar, elapsedMs),
		dock: sampleTrack(definition, definition.dock, elapsedMs),
		background: sampleTrack(definition, definition.background, elapsedMs),
		backgroundColorProgress: backgroundColorProgress(definition, elapsedMs),
		dockSurfaceColorProgress: dockSurfaceColorProgress(definition, elapsedMs),
	};
}

function colorChannel(value: number) {
	return Math.round(Math.min(1, Math.max(0, value)) * 0xff);
}

export function rgbTint(rgb: ThemeRgb) {
	return (colorChannel(rgb[0]) << 16) | (colorChannel(rgb[1]) << 8) | colorChannel(rgb[2]);
}

export function interpolateRgb(from: ThemeRgb, to: ThemeRgb, progress: number): ThemeRgb {
	return [
		interpolate(from[0], to[0], progress),
		interpolate(from[1], to[1], progress),
		interpolate(from[2], to[2], progress),
	];
}

/**
 * Ports the node-color branch in `UnlockAnimationXML.c.a/d/e()`.
 * Theme RGB is used only while a delayed Cell/Dock track waits; active passes
 * animate the XML alpha as a neutral RGB multiplier, and completion is white.
 */
export function unlockModulationTint(value: Readonly<UnlockValue>, initialRgb: ThemeRgb) {
	if (value.phase === "complete") return 0xffffff;
	const multiplier = 1 - value.alpha;
	const base = value.phase === "delay" ? initialRgb : ([1, 1, 1] as const);
	return rgbTint([base[0] * multiplier, base[1] * multiplier, base[2] * multiplier]);
}
