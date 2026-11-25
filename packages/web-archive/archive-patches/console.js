(() => {
	// Temporarily enable this when debugging archived scripts, then reload the replay.
	const enableConsole = false;
	if (enableConsole) return;

	// Only silence this replay document; leave the host app and browser diagnostics alone.
	for (const name of Object.getOwnPropertyNames(console)) {
		if (typeof console[name] === "function") console[name] = () => {};
	}
})();
