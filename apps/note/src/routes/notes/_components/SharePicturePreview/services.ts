import { action, reload } from "@solidjs/router";
import type { Node } from "prosemirror-model";
import { downloadSharePicture } from "./downloadSharePicture";

export const ExportSharePicture = {
	Mutation: action(async (doc: Node) => {
		await downloadSharePicture(doc);
		return reload({ revalidate: [] });
	}, "notes:exportSharePicture"),
};
