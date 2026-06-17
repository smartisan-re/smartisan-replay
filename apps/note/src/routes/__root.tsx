import { builtinNoteDocuments } from "@sos/app-note/documents";
import { NoteItemLink } from "@sos/app-note/routes/-components/NoteItemLink";
import { TabletColumnsLayout } from "@sos/ui";
import { For, type JSX, splitProps } from "solid-js";
import classes from "./__root.module.scss";

interface RootLayoutProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export default function RootLayout(props: RootLayoutProps) {
	const [local, others] = splitProps(props, ["children"]);
	return (
		<TabletColumnsLayout.Root class={classes.root} {...others}>
			<TabletColumnsLayout.FirstColumn class={classes.first_column}>
				<TabletColumnsLayout.SearchBar.Root class={classes.search_bar} />
				<TabletColumnsLayout.Nav.Header>分类</TabletColumnsLayout.Nav.Header>
				<TabletColumnsLayout.Nav.Item>
					<TabletColumnsLayout.Nav.ItemStartIcon
						class={classes.drawable__extend_folder_icon_all_normal}
					/>

					<TabletColumnsLayout.Nav.ItemContent class={classes.content}>
						全部便签
					</TabletColumnsLayout.Nav.ItemContent>
				</TabletColumnsLayout.Nav.Item>
			</TabletColumnsLayout.FirstColumn>

			<TabletColumnsLayout.FirstDivider class={classes.first_divider} />

			<TabletColumnsLayout.SecondColumn class={classes.second_column}>
				<div class={classes.middle_title_bar}></div>

				<For each={builtinNoteDocuments}>
					{(noteDocument) => (
						<NoteItemLink
							href={`/notes/${noteDocument.id}`}
							summary={noteDocument.summary}
							updatedAt={noteDocument.updatedAt}
						/>
					)}
				</For>
			</TabletColumnsLayout.SecondColumn>

			<TabletColumnsLayout.SecondDivider class={classes.second_divider} />

			<TabletColumnsLayout.ThirdColumn>{local.children}</TabletColumnsLayout.ThirdColumn>
		</TabletColumnsLayout.Root>
	);
}
