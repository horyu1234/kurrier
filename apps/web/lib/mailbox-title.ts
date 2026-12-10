import type { MailboxKind } from "@schema";

type MailboxTitleDictionary = Record<string, unknown> | undefined;

const FALLBACK_TITLES: Record<MailboxKind, string> = {
	inbox: "Inbox",
	sent: "Sent",
	drafts: "Drafts",
	archive: "Archive",
	spam: "Spam",
	trash: "Trash",
	outbox: "Outbox",
	custom: "Mailbox",
};

const TITLE_KEYS: Record<MailboxKind, string> = {
	inbox: "folderInbox",
	sent: "folderSent",
	drafts: "folderDrafts",
	archive: "folderArchive",
	spam: "folderSpam",
	trash: "folderTrash",
	outbox: "folderOutbox",
	custom: "folderMailbox",
};

/**
 * Display name of a mailbox: system mailboxes use the localized name of their
 * kind, custom folders keep the name the user gave them.
 */
export function getMailboxTitle(
	mailbox: { kind?: string | null; name?: string | null },
	dictionary: MailboxTitleDictionary,
): string {
	const kind = (
		mailbox.kind && mailbox.kind in FALLBACK_TITLES ? mailbox.kind : "custom"
	) as MailboxKind;

	if (kind === "custom" && mailbox.name) return mailbox.name;

	const title = dictionary?.[TITLE_KEYS[kind]];
	return typeof title === "string" ? title : FALLBACK_TITLES[kind];
}
