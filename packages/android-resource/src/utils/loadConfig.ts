type LoadModule = (path: string) => Promise<Record<string, unknown>>;

let _loadModule: LoadModule = (p) => import(p);

export function setModuleLoader(loader: LoadModule): void {
	_loadModule = loader;
}
