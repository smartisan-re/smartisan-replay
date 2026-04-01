import classes from "./index.module.scss";

export default function DragBackground() {
	return (
		<div class={classes.root}>
			<div class={classes.painting}>
				{Array.from({ length: Number(classes.paintingBoxCount) }).map((_) => (
					<div />
				))}
			</div>
			<div class={classes.layout} contenteditable>
				测试
			</div>
		</div>
	);
}
