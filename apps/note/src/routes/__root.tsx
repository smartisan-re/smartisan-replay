import { builtinNoteDocuments } from "@sos/app-note/documents";
import type { BuiltinNoteFolder } from "@sos/app-note/documents";
import { NoteItemLink } from "@sos/app-note/routes/-components/NoteItemLink";
import { TabletColumnsLayout } from "@sos/ui";
import { createMemo, createSignal, For, type JSX, splitProps } from "solid-js";
import classes from "./__root.module.scss";

interface RootLayoutProps extends JSX.HTMLAttributes<HTMLDivElement> {}

const noteFolders = {
	folder: { noteIds: ["demo-1"] },
	starred: { noteIds: ["demo-2"] },
} satisfies Record<string, BuiltinNoteFolder>;

type NoteFolderId = keyof typeof noteFolders;

export default function RootLayout(props: RootLayoutProps) {
	const [local, others] = splitProps(props, ["children"]);
	const [query, setQuery] = createSignal("");
	const [selectedFolderId, setSelectedFolderId] = createSignal<NoteFolderId | undefined>();
	const visibleNoteDocuments = createMemo(() => {
		const folderId = selectedFolderId();
		if (!folderId) return builtinNoteDocuments;

		const noteIds = new Set(noteFolders[folderId].noteIds);
		return builtinNoteDocuments.filter((noteDocument) => noteIds.has(noteDocument.id));
	});

	return (
		<TabletColumnsLayout.Root class={classes.root} {...others}>
			<TabletColumnsLayout.FirstColumn class={classes.first_column}>
				<TabletColumnsLayout.SearchBar.Root
					class={classes.search_bar}
					inputProps={{
						class: classes.search_field,
						value: query(),
						onInput: (event) => setQuery(event.currentTarget.value),
					}}
					clearButtonProps={{ class: classes.search_clear, onClick: () => setQuery("") }}
				/>

				<TabletColumnsLayout.Nav.Header class={classes.layout__nav_collapsible_header}>
					文件
				</TabletColumnsLayout.Nav.Header>

				<TabletColumnsLayout.Nav.Item
					data-active={selectedFolderId() === undefined}
					onClick={() => setSelectedFolderId(undefined)}
					startIconProps={{
						class: classes.drawable__extend_folder_icon_all_normal,
					}}
					content={"全部便签"}
					contentProps={{
						class: classes.content,
					}}
					subContent={builtinNoteDocuments.length}
				/>

				<TabletColumnsLayout.Nav.Header class={classes.layout__nav_collapsible_header}>
					分类
				</TabletColumnsLayout.Nav.Header>

				<TabletColumnsLayout.Nav.Item
					data-active={selectedFolderId() === "folder"}
					onClick={() => setSelectedFolderId("folder")}
					startIconProps={{
						class: classes.drawable__extend_folder_icon_normal_normal,
					}}
					content="文件夹"
					contentProps={{
						class: classes.content,
					}}
					subContent={noteFolders.folder.noteIds.length}
				/>

				<TabletColumnsLayout.Nav.Item
					data-active={selectedFolderId() === "starred"}
					onClick={() => setSelectedFolderId("starred")}
					startIconProps={{
						class: classes.drawable__extend_folder_icon_star_normal,
					}}
					content="星标"
					contentProps={{
						class: classes.content,
					}}
					subContent={noteFolders.starred.noteIds.length}
				/>
			</TabletColumnsLayout.FirstColumn>

			<TabletColumnsLayout.FirstDivider class={classes.first_divider} />

			<TabletColumnsLayout.SecondColumn class={classes.second_column}>
				<div class={classes.middle_title_bar}></div>

				<For each={visibleNoteDocuments()}>
					{(noteDocument) => (
						<NoteItemLink
							noteId={noteDocument.id}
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
