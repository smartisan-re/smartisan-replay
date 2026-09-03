import { contacts } from "@sos/app-phone/mock-data/contacts.ts";
import { defineRoute } from "@sos/router";
import { For } from "solid-js";
import ContactListItem from "./_components/ContactListItem";
import classes from "./all.module.scss";

export const route = defineRoute({ path: "/", to: "/contacts" });

declare module "@sos/app-phone/router.api.ts" {
	interface PhoneRouteRegistry {
		contactsIndex: typeof route;
	}
}

export default function ContactsPage() {
	return (
		<div class={classes.contacts_body}>
			<div class={classes.search_or_option_bar}></div>

			<ul class={classes.main_list} aria-label="全部联系人">
				<For each={contacts}>{(contact) => <ContactListItem contact={contact} />}</For>
			</ul>
		</div>
	);
}
