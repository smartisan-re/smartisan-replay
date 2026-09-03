export const DTMF_FREQUENCIES = {
	"1": [697, 1209],
	"2": [697, 1336],
	"3": [697, 1477],
	"4": [770, 1209],
	"5": [770, 1336],
	"6": [770, 1477],
	"7": [852, 1209],
	"8": [852, 1336],
	"9": [852, 1477],
	"*": [941, 1209],
	"0": [941, 1336],
	"#": [941, 1477],
} as const;

export type DtmfKey = keyof typeof DTMF_FREQUENCIES;

const TONE_DURATION_SECONDS = 0.15;
const TONE_ATTACK_SECONDS = 0.005;
const TONE_RELEASE_SECONDS = 0.015;
const TONE_GAIN = 0.08;

interface ActiveTone {
	context: AudioContext;
	gain: GainNode;
	oscillators: readonly [OscillatorNode, OscillatorNode];
}

let audioContext: AudioContext | undefined;
let activeTone: ActiveTone | undefined;

function createAudioContext() {
	if (audioContext || typeof window === "undefined" || !window.AudioContext) return audioContext;

	try {
		audioContext = new window.AudioContext({ latencyHint: "interactive" });
	} catch {
		audioContext = undefined;
	}

	return audioContext;
}

function stopActiveTone() {
	const tone = activeTone;
	activeTone = undefined;
	if (!tone || tone.context.state === "closed") return;

	const stopTime = tone.context.currentTime + TONE_ATTACK_SECONDS;
	tone.gain.gain.cancelScheduledValues(tone.context.currentTime);
	tone.gain.gain.setTargetAtTime(0, tone.context.currentTime, TONE_ATTACK_SECONDS / 3);

	for (const oscillator of tone.oscillators) {
		try {
			oscillator.stop(stopTime);
		} catch {
			// The oscillator may already have reached its scheduled stop time.
		}
	}
}

async function startDtmfTone(context: AudioContext, key: DtmfKey) {
	try {
		if (context.state === "suspended") await context.resume();
	} catch {
		return;
	}

	if (context !== audioContext || context.state !== "running") return;
	stopActiveTone();

	const startTime = context.currentTime;
	const releaseTime = startTime + TONE_DURATION_SECONDS - TONE_RELEASE_SECONDS;
	const stopTime = startTime + TONE_DURATION_SECONDS;
	const gain = context.createGain();
	const createOscillator = (frequency: number) => {
		const oscillator = context.createOscillator();
		oscillator.type = "sine";
		oscillator.frequency.setValueAtTime(frequency, startTime);
		oscillator.connect(gain);
		return oscillator;
	};
	const [lowFrequency, highFrequency] = DTMF_FREQUENCIES[key];
	const oscillators = [createOscillator(lowFrequency), createOscillator(highFrequency)] as const;

	gain.gain.setValueAtTime(0, startTime);
	gain.gain.linearRampToValueAtTime(TONE_GAIN, startTime + TONE_ATTACK_SECONDS);
	gain.gain.setValueAtTime(TONE_GAIN, releaseTime);
	gain.gain.linearRampToValueAtTime(0, stopTime);
	gain.connect(context.destination);

	const tone: ActiveTone = { context, gain, oscillators };
	activeTone = tone;
	oscillators[0].addEventListener(
		"ended",
		() => {
			for (const oscillator of oscillators) oscillator.disconnect();
			gain.disconnect();
			if (activeTone === tone) activeTone = undefined;
		},
		{ once: true },
	);

	for (const oscillator of oscillators) {
		oscillator.start(startTime);
		oscillator.stop(stopTime);
	}
}

export function prepareDtmfAudio() {
	createAudioContext();
}

export function playDtmfTone(key: DtmfKey) {
	const context = createAudioContext();
	if (context) void startDtmfTone(context, key);
}

export function releaseDtmfAudio() {
	stopActiveTone();
	const context = audioContext;
	audioContext = undefined;
	if (context && context.state !== "closed") void context.close();
}
