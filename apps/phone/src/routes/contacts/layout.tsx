import { Link, useCurrentMatches } from "@sos/app-phone/router.api.ts";
import { defineRoute } from "@sos/router";
import { ButtonTabGroup } from "@sos/ui";
import type { JSX } from "solid-js";
import classes from "./layout.module.scss";

export const route = defineRoute("/contacts");

declare module "@sos/app-phone/router.api.ts" {
	interface PhoneRouteRegistry {
		contacts: typeof route;
	}
}

type LinkRenderProps = Omit<JSX.AnchorHTMLAttributes<HTMLAnchorElement>, "href">;

interface ContactsLayoutProps {
	children?: JSX.Element;
}

export default function ContactsLayout(props: ContactsLayoutProps) {
	const currentMatches = useCurrentMatches();
	const activePattern = () => currentMatches().at(-1)?.pattern;
	const groupsSelected = () => activePattern() === "/contacts/groups";
	const allSelected = () => activePattern() === "/contacts";

	return (
		<section class={classes.contacts_frame_view} aria-label="联系人">
			<div class={classes.sct_contact_titlebar}>
				<div></div>
				<ButtonTabGroup.Root aria-label="联系人列表筛选">
					<ButtonTabGroup.Item
						render={(props) => (
							<Link {...(props as unknown as LinkRenderProps)} href={{ to: "/contacts/groups" }} />
						)}
						selected={groupsSelected()}
					>
						群组
					</ButtonTabGroup.Item>
					<ButtonTabGroup.Item
						render={(props) => (
							<Link {...(props as unknown as LinkRenderProps)} href={{ to: "/contacts" }} />
						)}
						selected={allSelected()}
					>
						全部
					</ButtonTabGroup.Item>
				</ButtonTabGroup.Root>
				<div></div>
			</div>

			<div class={classes.outletContainer}>{props.children}</div>
		</section>
	);
}
