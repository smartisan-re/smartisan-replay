import Link from "@sos/app-note/routes/Link.tsx";
import classes from "./index.module.scss";

export function NoteItemLink() {
	return (
		<Link href={"/notes"} class={classes.list_item}>
			<div class={classes.textview_ago}>时间</div>
			<div class={classes.textview_summary}>摘要</div>
		</Link>
	);
}
