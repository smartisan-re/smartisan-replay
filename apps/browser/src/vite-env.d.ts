/// <reference types="vite/client" />

interface ViteTypeOptions {
	strictImportMetaEnv: unknown;
}

interface ImportMetaEnv {
	readonly VITE_APP_BROWSER_ARCHIVE_SOURCE?: "local" | "r2";
	readonly VITE_APP_BROWSER_ARCHIVE_R2_BASE_URL?: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}
