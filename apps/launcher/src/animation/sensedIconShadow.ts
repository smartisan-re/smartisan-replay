export type SensedIconShadowWeather = "sunny" | "other";

export interface SensedIconShadowSimulation {
	readonly enabled: boolean;
	readonly weather: SensedIconShadowWeather;
	readonly ambientLux: number;
	/** Decimal local hour. The control adapter derives this from hour + minute / 60. */
	readonly hourOfDay: number;
	/** UI-only Euler adapter for the original Android rotation-vector matrix. */
	readonly deviceRotation: Readonly<{ x: number; y: number; z: number }>;
}

export interface SensedIconShadowProfile {
	readonly distances: readonly [number, number, number, number, number, number, number, number];
	readonly opacities: readonly [number, number, number, number, number, number, number, number];
	readonly textureIndices: readonly [
		number,
		number,
		number,
		number,
		number,
		number,
		number,
		number,
	];
	readonly lengthFactor: number;
	readonly baseOpacity: number;
	readonly nodeOffset: Readonly<{ x: number; y: number }>;
	readonly nodeScale: number;
}

export interface SensedIconShadowLayer {
	/** Projection distance consumed by the original `SFSOffset` shader function. */
	readonly distance: number;
	/** Alpha weight applied after sampling this layer's pre-blurred mask. */
	readonly opacityWeight: number;
	/** One-based index into the eight masks authored by `launcher/k.java`. */
	readonly textureIndex: number;
	/** Fixed `BlurImageFilter` sigma used to author the selected mask. */
	readonly blurRadius: number;
}

export type SensedIconShadowLayers = readonly [
	SensedIconShadowLayer,
	SensedIconShadowLayer,
	SensedIconShadowLayer,
	SensedIconShadowLayer,
	SensedIconShadowLayer,
	SensedIconShadowLayer,
	SensedIconShadowLayer,
	SensedIconShadowLayer,
];

export interface SensedIconShadowFrame {
	readonly enabled: boolean;
	readonly profile: SensedIconShadowProfile;
	readonly lightPosition: Readonly<{ x: number; y: number; z: number }>;
	readonly opacityFactor: number;
	readonly lengthFactor: number;
}

/**
 * Values recovered from LauncherSmartisanNew 8.5.3:
 *
 * - `launcher/k.java` authors eight 256px Alpha textures from a 140px source
 *   inset by 58px, using `BlurImageFilter` radii 1/1/2/3/7/10/15/20.
 * - `smengine/m0.java D()` supplies both reachable weather profiles, the
 *   4000px light sphere, Cell shadow offset/scale and ambient-light bounds.
 * - `smengine/m0.e` initializes its private duration to 300ms, but every real
 *   light update in `m0.b(fromLux, toLux)` replaces it with `m0.o()`. The
 *   normal `m0` constructor initializes that world duration to 2000ms; the
 *   interpolator remains `(0.4, 0, 0.2, 1)`.
 * - `launcher/receiver/DataDumpReceiver.java`, `SHADOW_INFO`, can override the
 *   material's `len` value, but that branch is guarded by the debug-log flag
 *   and its 8.0 default belongs to a complete custom diagnostic profile. It is
 *   not a Launcher setting and must not enter the sensor-simulation contract.
 */
export const ORIGINAL_SENSED_ICON_SHADOW = {
	textureCanvasSize: 256,
	textureSourceInset: 58,
	textureSourceSize: 140,
	textureBlurRadii: [1, 1, 2, 3, 7, 10, 15, 20],
	lightSphereRadius: 4000,
	minimumLux: 100,
	maximumLux: 10_000,
	minimumLuxDelta: 10,
	activeHourStart: 6,
	activeHourEnd: 18,
	lightTransitionDurationMs: 2000,
	lightTransitionBezier: [0.4, 0, 0.2, 1],
} as const;

/**
 * Web-only sensor fixture: a portrait phone held upright. Android's identity
 * rotation vector describes a phone lying flat with its screen facing up; that
 * is a poor default for a Launcher preview because a noon light then projects
 * all eight original shadow masks onto almost the same center. Rotating the
 * simulated device by exactly -90 degrees around X represents the upright
 * portrait plane without changing any Launcher shadow distance, blur or Alpha
 * parameter. Real Android builds receive this orientation from SensorManager.
 */
export const SENSED_ICON_SHADOW_SIMULATOR_DEFAULT_ROTATION = {
	x: -90,
	y: 0,
	z: 0,
} as const;

/**
 * Non-persistent control defaults. The off state comes from the original
 * Settings.Global fallback `0`; sunny is `m0`'s initial weather, 100 lux is the
 * sensor clamp floor, and current local time mirrors `ActivityProxy.W()`. The
 * Web-only sensor adapter starts from an upright portrait fixture because no
 * browser rotation-vector is connected; this is input data, not a replacement
 * visual parameter. The panel state normalizes night to noon because
 * `m0.a(hour, minute)` produces that exact same direction outside 06:00–18:00.
 * Shadow length is selected by the active weather profile, just as it is in
 * `m0.a(profile, false)`; it is not an independent simulated sensor input.
 */
export function createDefaultSensedIconShadowSimulation(
	now: Readonly<{ getHours(): number; getMinutes(): number }> = new Date(),
): SensedIconShadowSimulation {
	const localHour = now.getHours() + now.getMinutes() / 60;
	const hourOfDay =
		localHour >= ORIGINAL_SENSED_ICON_SHADOW.activeHourStart &&
		localHour <= ORIGINAL_SENSED_ICON_SHADOW.activeHourEnd
			? localHour
			: 12;
	return {
		enabled: false,
		weather: "sunny",
		ambientLux: ORIGINAL_SENSED_ICON_SHADOW.minimumLux,
		hourOfDay,
		deviceRotation: { ...SENSED_ICON_SHADOW_SIMULATOR_DEFAULT_ROTATION },
	};
}

const SUNNY_PROFILE = {
	distances: [2, 3, 4, 5, 6, 7, 9, 10],
	opacities: [0.12, 0.12, 0.12, 0.11, 0.1, 0.08, 0.06, 0.03],
	textureIndices: [1, 1, 2, 2, 3, 4, 5, 7],
	lengthFactor: 1.35,
	baseOpacity: 0.5,
	nodeOffset: { x: 0, y: 10 },
	nodeScale: 1.45,
} as const satisfies SensedIconShadowProfile;

const OTHER_WEATHER_PROFILE = {
	distances: [0, 1, 2, 4, 6, 8, 11, 13],
	opacities: [0.12, 0.12, 0.12, 0.12, 0.12, 0.1, 0.08, 0.02],
	textureIndices: [1, 2, 3, 4, 5, 6, 7, 8],
	lengthFactor: 1.2,
	baseOpacity: 0.7,
	nodeOffset: { x: 0, y: 10 },
	nodeScale: 1.45,
} as const satisfies SensedIconShadowProfile;

export function sensedIconShadowProfile(weather: SensedIconShadowWeather) {
	return weather === "sunny" ? SUNNY_PROFILE : OTHER_WEATHER_PROFILE;
}

/**
 * Joins the three parallel vectors stored by `m0.d` into the actual eight
 * physical shadow layers consumed by `MaterialDef.k()`. Each farther sample
 * keeps its own pre-blurred mask and Alpha weight; this pairing is what makes
 * the projected tail become softer and weaker with distance. The blur itself
 * is fixed at texture-authoring time rather than recomputed per sensor frame.
 */
export function sensedIconShadowLayers(
	profile: Readonly<SensedIconShadowProfile>,
): SensedIconShadowLayers {
	const layerAt = (index: number): SensedIconShadowLayer => {
		const textureIndex = profile.textureIndices[index];
		const distance = profile.distances[index];
		const opacityWeight = profile.opacities[index];
		if (textureIndex === undefined || distance === undefined || opacityWeight === undefined) {
			throw new RangeError(`Missing sensed icon-shadow layer ${index}`);
		}
		const blurRadius = ORIGINAL_SENSED_ICON_SHADOW.textureBlurRadii[textureIndex - 1];
		if (blurRadius === undefined) {
			throw new RangeError(`Missing sensed icon-shadow texture ${textureIndex}`);
		}
		return { distance, opacityWeight, textureIndex, blurRadius };
	};
	return [
		layerAt(0),
		layerAt(1),
		layerAt(2),
		layerAt(3),
		layerAt(4),
		layerAt(5),
		layerAt(6),
		layerAt(7),
	];
}

export function clampSensedIconShadowLux(lux: number) {
	if (!Number.isFinite(lux)) throw new RangeError("Sensed icon-shadow lux must be finite");
	return Math.min(
		ORIGINAL_SENSED_ICON_SHADOW.maximumLux,
		Math.max(ORIGINAL_SENSED_ICON_SHADOW.minimumLux, lux),
	);
}

/** Port of `m0.h(float)`: natural log, followed by the original [0,1] clamp. */
export function sensedIconShadowLightFactor(lux: number) {
	const clampedLux = clampSensedIconShadowLux(lux);
	return Math.min(1, Math.max(0, Math.log((clampedLux + 2) / 2) / 10));
}

export function sensedIconShadowOpacity(weather: SensedIconShadowWeather, lux: number) {
	return sensedIconShadowProfile(weather).baseOpacity * sensedIconShadowLightFactor(lux);
}

function cubicBezierCoordinate(t: number, control1: number, control2: number) {
	const inverse = 1 - t;
	return 3 * inverse * inverse * t * control1 + 3 * inverse * t * t * control2 + t * t * t;
}

/**
 * Formula-equivalent sampler for Android PathInterpolator `(0.4,0,0.2,1)`.
 * Android stores a sampled Path while this Web adapter solves the same cubic
 * curve by bisection, so the curve is equivalent without claiming bit identity.
 */
export function sensedIconShadowLightEasing(progress: number) {
	const clamped = Math.min(1, Math.max(0, progress));
	if (clamped === 0 || clamped === 1) return clamped;
	const [x1, y1, x2, y2] = ORIGINAL_SENSED_ICON_SHADOW.lightTransitionBezier;
	let low = 0;
	let high = 1;
	for (let iteration = 0; iteration < 24; iteration++) {
		const midpoint = (low + high) / 2;
		if (cubicBezierCoordinate(midpoint, x1, x2) < clamped) low = midpoint;
		else high = midpoint;
	}
	return cubicBezierCoordinate((low + high) / 2, y1, y2);
}

/** Port of `m0.a(hour, minute)`. Night hours intentionally collapse to noon. */
export function sensedIconShadowSolarDirection(hourOfDay: number) {
	if (!Number.isFinite(hourOfDay)) {
		throw new RangeError("Sensed icon-shadow time must be finite");
	}
	let minutes = hourOfDay * 60;
	const startMinutes = ORIGINAL_SENSED_ICON_SHADOW.activeHourStart * 60;
	const endMinutes = ORIGINAL_SENSED_ICON_SHADOW.activeHourEnd * 60;
	if (minutes > endMinutes || minutes < startMinutes) minutes = 720;
	const angle = (((minutes - startMinutes) * 180) / (endMinutes - startMinutes)) * (Math.PI / 180);
	return { x: Math.cos(angle), y: 0, z: Math.sin(angle) };
}

function degreesToRadians(value: number) {
	if (!Number.isFinite(value)) {
		throw new RangeError("Sensed icon-shadow device rotation must be finite");
	}
	return value * (Math.PI / 180);
}

/**
 * Adapts three developer-panel Euler controls to the original sensor contract.
 * The ROM receives an arbitrary Android rotation-vector matrix, inverts it,
 * transforms the solar vector, normalizes it, then flips Y in `m0.a(j)`.
 * Z-Y-X is only the control UI's matrix-authoring convention; it is not a new
 * Launcher visual parameter and never leaks beyond this adapter.
 */
export function sensedIconShadowDirection(
	hourOfDay: number,
	rotation: Readonly<{ x: number; y: number; z: number }>,
) {
	const solar = sensedIconShadowSolarDirection(hourOfDay);
	const x = degreesToRadians(rotation.x);
	const y = degreesToRadians(rotation.y);
	const z = degreesToRadians(rotation.z);
	const cx = Math.cos(x);
	const sx = Math.sin(x);
	const cy = Math.cos(y);
	const sy = Math.sin(y);
	const cz = Math.cos(z);
	const sz = Math.sin(z);

	// R = Rz * Ry * Rx. Applying transpose(R) reproduces the original matrix inversion.
	const transformedX = cz * cy * solar.x + sz * cy * solar.y - sy * solar.z;
	const transformedY =
		(cz * sy * sx - sz * cx) * solar.x + (sz * sy * sx + cz * cx) * solar.y + cy * sx * solar.z;
	const transformedZ =
		(cz * sy * cx + sz * sx) * solar.x + (sz * sy * cx - cz * sx) * solar.y + cy * cx * solar.z;
	const length = Math.hypot(transformedX, transformedY, transformedZ);
	if (length <= Number.EPSILON) throw new RangeError("Sensed icon-shadow direction is zero");
	return {
		x: transformedX / length,
		y: -transformedY / length,
		z: transformedZ / length,
	};
}

export function resolveSensedIconShadowFrame(
	simulation: Readonly<SensedIconShadowSimulation>,
	renderedAmbientLux = simulation.ambientLux,
): SensedIconShadowFrame {
	const direction = sensedIconShadowDirection(simulation.hourOfDay, simulation.deviceRotation);
	const radius = ORIGINAL_SENSED_ICON_SHADOW.lightSphereRadius;
	const profile = sensedIconShadowProfile(simulation.weather);
	return {
		enabled: simulation.enabled,
		profile,
		lightPosition: {
			x: direction.x * radius,
			y: direction.y * radius,
			z: direction.z * radius,
		},
		opacityFactor: sensedIconShadowOpacity(simulation.weather, renderedAmbientLux),
		lengthFactor: profile.lengthFactor,
	};
}
