import { Dialog, Prompt } from "@sos/ui";
import classes from "./index.module.scss";

interface BrowserCompatibilityPromptProps {
	container: HTMLElement;
}

export default function BrowserCompatibilityPrompt(props: BrowserCompatibilityPromptProps) {
	if (CSS.supports("container-type", "size")) return null;

	return (
		<Prompt.Root
			defaultOpen
			withChrome
			portalProps={{ container: props.container }}
			headerProps={{ children: () => <Prompt.Title>浏览器兼容性提示</Prompt.Title> }}
			bodyProps={{ class: classes.body }}
			actions={[
				{
					props: { render: (props) => <Prompt.Close {...props} /> },
					children: "我知道了",
				},
			]}
		>
			<Dialog.Description>
				在当前浏览器中，Smartisan Replay 的部分功能可能无法正常使用。建议将浏览器更新至最新版本。
			</Dialog.Description>
		</Prompt.Root>
	);
}
