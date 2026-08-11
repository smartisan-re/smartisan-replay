import keypadDownUrl from "../../assets/audios/keypad_down.ogg?url";

const KEYPAD_VOLUME = 0.3;

let audioContext: AudioContext | undefined;
let soundBuffer: AudioBuffer | undefined;
let loadPromise: Promise<void> | undefined;

function getAudioContext() {
	if (typeof AudioContext === "undefined") return;
	audioContext ??= new AudioContext();
	return audioContext;
}

function preload() {
	if (loadPromise) return loadPromise;

	const context = getAudioContext();
	if (!context) return Promise.resolve();

	loadPromise = fetch(keypadDownUrl)
		.then((response) => {
			if (!response.ok) throw new Error(`Unable to load keypad sound: ${response.status}`);
			return response.arrayBuffer();
		})
		.then((audioData) => context.decodeAudioData(audioData))
		.then((buffer) => {
			if (audioContext === context) soundBuffer = buffer;
		})
		.catch(() => {
			// Audio is an enhancement; calculator input must keep working if loading fails.
			if (audioContext === context) loadPromise = undefined;
		});

	return loadPromise;
}

export function prepareKeypadSound() {
	void preload();
}

export function playKeypadSound() {
	const context = getAudioContext();
	if (!context) return;

	const resumePromise = context.state === "suspended" ? context.resume() : Promise.resolve();

	void Promise.all([resumePromise, preload()])
		.then(() => {
			if (!soundBuffer || context.state !== "running" || audioContext !== context) return;

			const source = context.createBufferSource();
			const gain = context.createGain();
			source.buffer = soundBuffer;
			gain.gain.value = KEYPAD_VOLUME;
			source.connect(gain);
			gain.connect(context.destination);
			source.start();
		})
		.catch(() => {
			// Browsers may reject resume() when audio playback is unavailable.
		});
}

export function releaseKeypadSound() {
	const context = audioContext;
	audioContext = undefined;
	soundBuffer = undefined;
	loadPromise = undefined;

	if (context) void context.close();
}
