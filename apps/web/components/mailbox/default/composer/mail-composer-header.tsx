"use client";

import React, { useMemo, useState } from "react";
import { ActionIcon, Input, Select } from "@mantine/core";
import { X } from "lucide-react";

import type { MessageEntity } from "@db";
import { getMessageAddress } from "@common/mail-client";

import type { FetchIdentityMailboxListResult } from "@/lib/actions/mailbox";
import EmailHeaderContacts from "@/components/mailbox/default/editor/email-header-contacts";
import { useOptionalDictionary } from "@/components/providers/dictionary-provider";

type ComposerMode = "compose" | "reply" | "forward";

type AddressField = "from" | "to" | "cc" | "bcc";

function addressesOf(message: MessageEntity, field: AddressField): string[] {
	const value = message[field];

	if (value && typeof value === "object" && Array.isArray(value.value)) {
		return (value.value as Array<{ address?: string | null }>)
			.map((entry) => entry.address?.trim() ?? "")
			.filter(Boolean);
	}

	const single = getMessageAddress(message, field)?.trim();

	return single ? [single] : [];
}

function uniqueAddresses(addresses: string[], exclude: Set<string>): string[] {
	const seen = new Set(exclude);

	return addresses.filter((address) => {
		const key = address.toLowerCase();

		if (seen.has(key)) return false;

		seen.add(key);
		return true;
	});
}

// Recipients a reply starts with. A reply goes to Reply-To (else From); a
// reply to the user's own message goes to its original recipients. Reply all
// adds the other To and Cc addresses as Cc. The user's own addresses are left
// out, and forwarding starts empty.
export function getInitialRecipients(
	message: MessageEntity | null | undefined,
	mode: ComposerMode,
	replyAll: boolean,
	ownAddresses: Set<string>,
): { to: string[]; cc: string[] } {
	if (!message || mode !== "reply") {
		return { to: [], cc: [] };
	}

	const from = addressesOf(message, "from");
	const sentByMe = from.some((address) =>
		ownAddresses.has(address.toLowerCase()),
	);

	const replyTo = ((message.replyTo ?? []) as Array<{ email?: string | null }>)
		.map((entry) => entry.email?.trim() ?? "")
		.filter(Boolean);

	const primary = sentByMe
		? addressesOf(message, "to")
		: replyTo.length > 0
			? replyTo
			: from;

	const withoutOwn = uniqueAddresses(primary, ownAddresses);
	// Mail to oneself still needs a recipient.
	const to =
		withoutOwn.length > 0 ? withoutOwn : uniqueAddresses(primary, new Set());

	if (!replyAll) {
		return { to, cc: [] };
	}

	const others = sentByMe
		? addressesOf(message, "cc")
		: [...addressesOf(message, "to"), ...addressesOf(message, "cc")];

	const cc = uniqueAddresses(
		others,
		new Set([...ownAddresses, ...to.map((address) => address.toLowerCase())]),
	);

	return { to, cc };
}

type MailComposerHeaderProps = {
	mode: ComposerMode;
	subject: string;
	identityPublicId: string;
	identityMailboxes: FetchIdentityMailboxListResult;
	message?: MessageEntity | null;
	replyAll?: boolean;

	onModeChange: (mode: ComposerMode) => void;
	onSubjectChange: (subject: string) => void;
	onIdentityChange: (identityPublicId: string) => void;
};

export default function MailComposerHeader({
	mode,
	subject,
	identityPublicId,
	identityMailboxes,
	message,
	replyAll = false,
	onModeChange,
	onSubjectChange,
	onIdentityChange,
}: MailComposerHeaderProps) {
	const dict = useOptionalDictionary();

	// Computed once: the fields are uncontrolled and keep what the user types.
	const [initialRecipients] = useState(() =>
		getInitialRecipients(
			message,
			mode,
			replyAll,
			new Set(
				identityMailboxes.map((item) => item.identity.value.toLowerCase()),
			),
		),
	);

	const [ccVisible, setCcVisible] = useState(initialRecipients.cc.length > 0);
	// A removed Cc row comes back empty, not with the reply-all addresses.
	const [ccSeed, setCcSeed] = useState(initialRecipients.cc);
	const [bccVisible, setBccVisible] = useState(false);

	const fromOptions = useMemo(
		() =>
			identityMailboxes.map((item) => ({
				value: item.identity.publicId,
				label: item.identity.value,
			})),
		[identityMailboxes],
	);

	// Plain buttons: Mantine's unlayered button CSS would override these
	// utilities.
	const toggleClassName =
		"whitespace-nowrap rounded px-1.5 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground";

	const removeRowButton = (label: string, onClick: () => void) => (
		<ActionIcon
			type="button"
			variant="subtle"
			color="gray"
			size="sm"
			className="mt-1.5 shrink-0"
			onClick={onClick}
			aria-label={label}
			title={label}
		>
			<X size={14} />
		</ActionIcon>
	);

	return (
		<div>
			<input type="hidden" name="mode" value={mode} />

			<div className="flex items-start gap-3 border-b px-4 py-2">
				<span className="w-14 shrink-0 pt-2 text-sm text-muted-foreground">
					{dict?.mailbox?.to ?? "To"}
				</span>

				<div className="min-w-0 flex-1">
					<EmailHeaderContacts
						name="to"
						initialEmails={initialRecipients.to}
						fullWidth
					/>
				</div>

				<div className="flex shrink-0 items-center gap-0.5 pt-1">
					{!ccVisible && (
						<button
							type="button"
							className={toggleClassName}
							onClick={() => setCcVisible(true)}
						>
							{dict?.mailbox?.cc ?? "Cc"}
						</button>
					)}

					{!bccVisible && (
						<button
							type="button"
							className={toggleClassName}
							onClick={() => setBccVisible(true)}
						>
							{dict?.mailbox?.bcc ?? "Bcc"}
						</button>
					)}
				</div>
			</div>

			{ccVisible && (
				<div className="flex items-start gap-3 border-b px-4 py-2">
					<span className="w-14 shrink-0 pt-2 text-sm text-muted-foreground">
						{dict?.mailbox?.cc ?? "Cc"}
					</span>

					<div className="min-w-0 flex-1">
						<EmailHeaderContacts name="cc" initialEmails={ccSeed} fullWidth />
					</div>

					{/* Unmounting the row also drops its hidden input, so
					    removed addresses are not sent. */}
					{removeRowButton(dict?.mailbox?.removeCc ?? "Remove Cc", () => {
						setCcVisible(false);
						setCcSeed([]);
					})}
				</div>
			)}

			{bccVisible && (
				<div className="flex items-start gap-3 border-b px-4 py-2">
					<span className="w-14 shrink-0 pt-2 text-sm text-muted-foreground">
						{dict?.mailbox?.bcc ?? "Bcc"}
					</span>

					<div className="min-w-0 flex-1">
						<EmailHeaderContacts name="bcc" fullWidth />
					</div>

					{removeRowButton(dict?.mailbox?.removeBcc ?? "Remove Bcc", () =>
						setBccVisible(false),
					)}
				</div>
			)}

			<div className="flex items-center gap-3 border-b px-4 py-2">
				<span className="w-14 shrink-0 text-sm text-muted-foreground">
					{dict?.mailbox?.subject ?? "Subject"}
				</span>

				<Input
					name="subject"
					variant="unstyled"
					className="flex-1"
					value={subject}
					onChange={(event) => onSubjectChange(event.currentTarget.value)}
				/>
			</div>

			<div className="flex items-center gap-3 border-b px-4 py-2">
				<span className="w-14 shrink-0 text-sm text-muted-foreground">
					{dict?.mailbox?.from ?? "From"}
				</span>

				<Select
					name="identityPublicId"
					variant="unstyled"
					className="flex-1"
					value={identityPublicId || null}
					onChange={(value) => {
						if (value) {
							onIdentityChange(value);
						}
					}}
					data={fromOptions}
					comboboxProps={{
						withinPortal: true,
						position: "bottom-start",
						offset: 8,
						zIndex: 3000,
					}}
				/>
			</div>
		</div>
	);
}
