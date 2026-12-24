/// <reference types="vite/client" />

interface ImportMetaEnv {
	readonly VITE_PACKAGES_ICONS_SOURCE?: "local" | "r2";
	readonly VITE_PACKAGES_ICONS_R2_BASE_URL?: string;
}
