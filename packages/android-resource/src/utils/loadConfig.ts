import type { AndroidResourceConfig } from "../types.ts";

type LoadModule = (path: string) => Promise<Record<string, unknown>>;

let _loadModule: LoadModule = (p) => import(p);

export function setModuleLoader(loader: LoadModule): void {
	_loadModule = loader;
}

export async function loadConfig(configPath: string): Promise<AndroidResourceConfig | undefined> {
	const configModule = await _loadModule(configPath);
	return configModule.default as AndroidResourceConfig | undefined;
}
