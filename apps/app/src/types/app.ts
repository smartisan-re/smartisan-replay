export interface Metadata {
	id: string;
	name: string;
	icon: string;

	windowOptions: {
		theme: "light" | "dark";
		defaultWidth: number;
		defaultHeight: number;
		aspectRatio?: number;
	};
}
