let audioContext: AudioContext | undefined;
const buffers = new Map<string, AudioBuffer>();

function getAudioContext() {
	return (audioContext ??= new AudioContext());
}

/** 在应用的点击、按键事件中解锁音频，不依赖滚动或计时回调。 */
export function unlockRingtone() {
	const context = getAudioContext();
	if (context.state === "running") return;
	void context.resume().catch((error) => {
		console.warn("无法解锁铃声", error);
	});
}

async function loadBuffer(url: string, context: AudioContext) {
	const cached = buffers.get(url);
	if (cached) return cached;
	const response = await fetch(url);
	if (!response.ok) throw new Error(`加载铃声失败：${response.status}`);
	const buffer = await context.decodeAudioData(await response.arrayBuffer());
	if (audioContext === context) buffers.set(url, buffer);
	return buffer;
}

/** 由 Provider 在安排闹钟或启动倒计时时预加载；音频解锁仍依赖用户操作。 */
export function prepareRingtone(url: string) {
	const context = getAudioContext();
	void Promise.all([context.resume(), loadBuffer(url, context)]).catch((error) => {
		console.warn("无法准备铃声", error);
	});
}

/** 停止函数同时取消尚在加载或等待音频权限的播放。 */
export function playRingtone(url: string, { loop = false }: { loop?: boolean } = {}) {
	const context = getAudioContext();
	let stopped = false;
	let source: AudioBufferSourceNode | undefined;

	void Promise.all([context.resume(), loadBuffer(url, context)])
		.then(([, buffer]) => {
			if (stopped || audioContext !== context) return;
			const node = context.createBufferSource();
			node.buffer = buffer;
			node.loop = loop;
			node.connect(context.destination);
			node.onended = () => node.disconnect();
			source = node;
			node.start();
		})
		.catch((error) => {
			if (!stopped && audioContext === context) console.warn("无法播放铃声", error);
		});

	return () => {
		stopped = true;
		source?.stop();
	};
}

export function releaseRingtone() {
	const context = audioContext;
	audioContext = undefined;
	buffers.clear();
	if (context) void context.close();
}
