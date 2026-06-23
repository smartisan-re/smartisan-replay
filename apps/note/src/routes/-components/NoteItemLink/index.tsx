import Link from "@sos/app-note/routes/Link.tsx";
import { format } from "date-fns";
import classes from "./index.module.scss";

interface NoteItemLinkProps {
	href: string;
	summary: string;
	updatedAt: string;
}

export function NoteItemLink(props: NoteItemLinkProps) {
	return (
		<Link href={props.href} class={classes.list_item}>
			<div class={classes.textview_ago}>{format(new Date(props.updatedAt), "yyyy/MM/dd")}</div>
			<div class={classes.textview_summary}>{props.summary}</div>
		</Link>
	);
}
