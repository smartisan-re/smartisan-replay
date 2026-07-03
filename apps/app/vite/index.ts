import { createLogger, type Plugin } from "vite";

const ansiEscapePattern = /\x1B\[[0-?]*[ -/]*[@-~]/g;
const logger = createLogger();
const loggerInfo = logger.info.bind(logger);
let suppressedIconAssetLogCount = 0;

export const iconAssetLogLogger = logger;

function isIconAssetLogLine(line: string): boolean {
	return line.replace(ansiEscapePattern, "").includes("assets/icons/");
}

logger.info = (message, options) => {
	const lines = message.split("\n");
	const visibleLines = lines.filter((line) => {
		if (isIconAssetLogLine(line)) {
			suppressedIconAssetLogCount += 1;
			return false;
		}
		return true;
	});

	if (visibleLines.some((line) => line.trim().length > 0)) {
		loggerInfo(visibleLines.join("\n"), options);
	}
};

export function iconAssetLogPresets(): Plugin[] {
	return [
		{
			name: "app-icon-asset-log-summary",
			apply: "build",
			closeBundle() {
				if (suppressedIconAssetLogCount > 0) {
					loggerInfo(`dist/assets/icons/* (${suppressedIconAssetLogCount} files emitted)`);
				}
			},
		},
	];
}
