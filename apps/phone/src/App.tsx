import { onCleanup, onMount } from "solid-js";
import AppRouter from "./router";
import { prepareDtmfAudio, releaseDtmfAudio } from "./utils/dtmf-tone";

export default function App() {
	onMount(prepareDtmfAudio);
	onCleanup(releaseDtmfAudio);

	return <AppRouter />;
}
