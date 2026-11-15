import { createLogger, type Plugin } from "vite";

const ansiEscapePattern = /\x1B\[[0-?]*[ -/]*[@-~]/g;
const logger = createLogger();
const loggerInfo = logger.info.bind(logger);
const assetLogGroups = [
	{ directory: "assets/icons/", count: 0 },
	{ directory: "assets/app-launcher/", count: 0 },
];

export const assetLogLogger = logger;

logger.info = (message, options) => {
	const lines = message.split("\n");
	const visibleLines = lines.filter((line) => {
		const plainLine = line.replace(ansiEscapePattern, "");
		const group = assetLogGroups.find(({ directory }) => plainLine.includes(directory));
		if (group) {
			group.count += 1;
			return false;
		}
		return true;
	});

	if (visibleLines.some((line) => line.trim().length > 0)) {
		loggerInfo(visibleLines.join("\n"), options);
	}
};

export function assetLogPresets(): Plugin[] {
	return [
		{
			name: "app-asset-log-summary",
			apply: "build",
			buildStart() {
				for (const group of assetLogGroups) group.count = 0;
			},
			closeBundle() {
				for (const { directory, count } of assetLogGroups) {
					if (count > 0) {
						loggerInfo(`dist/${directory}* (${count} files emitted)`);
					}
				}
			},
		},
	];
}
