export interface IconEntry {
	filename: string;
	comment?: string;
	md5?: string;
	from?: string;
	duplicated?: boolean;
	last_update_time?: string;
}

export interface AppIconInfo {
	name: string;
	comment?: string;
	icons: IconEntry[];
}

export interface Icon {
	id: string;
	name: string;
	path: string;
	src: string;
	variants: {
		src: string;
		from?: string;
		updateAt?: string;
		comment?: string;
	}[];
}

export function basename(path: string) {
	return path.split("/").pop() ?? path;
}
