export interface Metadata {
	id: `@sos/app-${string}`;
	appKey: string;
	name: string;
	icon: string;

	windowOptions: {
		theme: "light" | "dark";
		defaultWidth: number;
		defaultHeight: number;
		aspectRatio?: number;
	};
}
