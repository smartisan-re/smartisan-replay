import type { ContactType } from "@sos/app-phone/mock-data/contacts.ts";
import clsx from "clsx";
import type { JSX } from "solid-js";
import classes from "./ContactAvatar.module.scss";

interface ContactAvatarProps {
	contact: ContactType;
	class?: string;
}

export default function ContactAvatar(props: ContactAvatarProps): JSX.Element {
	return (
		<span class={clsx(classes.root, props.class)} aria-hidden="true">
			<span class={classes.textAvatarContent}>{props.contact.name.slice(0, 1)}</span>
		</span>
	);
}
