import { Link } from "@sos/app-note/router.api.ts";
import { format } from "date-fns";
import classes from "./index.module.scss";

interface NoteItemLinkProps {
	noteId: string;
	summary: string;
	updatedAt: string;
}

export function NoteItemLink(props: NoteItemLinkProps) {
	return (
		<Link
			href={{ to: "/notes/:noteId?", params: { noteId: props.noteId } }}
			class={classes.list_item}
		>
			<div class={classes.textview_ago}>{format(new Date(props.updatedAt), "yyyy/MM/dd")}</div>
			<div class={classes.textview_summary}>{props.summary}</div>
		</Link>
	);
}
