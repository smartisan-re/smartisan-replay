import { type JSX } from "solid-js";

interface CommunityLayoutProps {
	children?: JSX.Element;
}

export default function CommunityLayout(props: CommunityLayoutProps): JSX.Element {
	return props.children;
}
