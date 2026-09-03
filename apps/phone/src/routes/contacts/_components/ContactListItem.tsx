import type { ContactType } from "@sos/app-phone/mock-data/contacts.ts";
import clsx from "clsx";
import { createSignal, onMount, Show } from "solid-js";
import ContactAvatar from "../../_components/ContactAvatar";
import classes from "./ContactListItem.module.scss";

interface ContactListItemProps {
	contact: ContactType;
}

export default function ContactListItem(props: ContactListItemProps) {
	const [swipePositionReady, setSwipePositionReady] = createSignal(false);

	onMount(() => {
		requestAnimationFrame(() => {
			setSwipePositionReady(true);
		});
	});

	return (
		<li class={classes.root}>
			<div
				class={clsx(classes.contact_list_item, classes.swipeActionRoot)}
				{...(swipePositionReady() ? { "data-swipe-ready": true } : {})}
			>
				<div class={clsx(classes.item_background_stub, classes.swipeActionLeading)}>
					<button
						class={classes.umb_phone}
						type="button"
						aria-label={`拨打 ${props.contact.name}`}
					/>
					<button
						class={classes.umb_message}
						type="button"
						aria-label={`给 ${props.contact.name} 发短信`}
					/>
					<button
						class={classes.umb_star}
						type="button"
						aria-label={`收藏 ${props.contact.name}`}
					/>
				</div>

				<div class={clsx(classes.contact_list_item, classes.swipeActionViewport)}>
					<div class={clsx(classes.item_foreground, classes.swipeActionContent)}>
						<div class={classes.left}>
							<div class={classes.photo_frame}>
								<ContactAvatar class={classes.photo} contact={props.contact} />
								<Show when={props.contact.isInBlackList}>
									<div class={classes.blacklist_photo} />
								</Show>
							</div>
						</div>

						<span class={classes.name}>{props.contact.name}</span>
					</div>
				</div>
			</div>
		</li>
	);
}
