import { action, reload } from "@solidjs/router";
import { downloadSharePicture } from "./downloadSharePicture";
import type { SharePicturePreviewProps } from "./index";

export const ExportSharePicture = {
	Mutation: action(async (preview: SharePicturePreviewProps) => {
		await downloadSharePicture(preview);
		return reload({ revalidate: [] });
	}, "notes:exportSharePicture"),
};
