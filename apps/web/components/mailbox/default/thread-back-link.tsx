"use client";

import { ArrowLeft, Mail, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { ReusableFormButton } from "@/components/common/reusable-form-button";
import { useOptionalDictionary } from "@/components/providers/dictionary-provider";
import { Button } from "@/components/ui/button";
import {
	permanentlyDeleteThreads,
	setReadStatus,
	trashThreads,
} from "@/lib/actions/mailbox";

type ThreadBackLinkProps = {
	href: string;
	threadId?: string;
	mailboxId?: string;
	isTrash?: boolean;
};

// Toolbar above an open thread: back to the list, and the thread-level
// actions. The list is hidden while a thread is open, so this shows on every
// screen size.
export default function ThreadBackLink({
	href,
	threadId,
	mailboxId,
	isTrash = false,
}: ThreadBackLinkProps) {
	const dict = useOptionalDictionary();
	const router = useRouter();

	// Stable: ReusableFormButton calls onSuccess from an effect that re-runs
	// whenever the callback changes. Leaving the thread also keeps its
	// mark-as-read effect from undoing "mark as unread".
	const backToList = useCallback(() => {
		router.push(href);
	}, [router, href]);

	const deleteLabel = dict?.mailbox?.delete ?? "Delete";
	const unreadLabel = dict?.mailbox?.markAsUnread ?? "Mark as unread";

	return (
		<div className="flex items-center gap-1 border-b px-3 py-1.5">
			<Button asChild variant="ghost" size="sm">
				<Link href={href}>
					<ArrowLeft />
					{dict?.common?.back ?? "Back"}
				</Link>
			</Button>

			{threadId && mailboxId && (
				<div className="ml-auto flex items-center gap-1">
					<ReusableFormButton
						action={setReadStatus}
						onSuccess={backToList}
						actionIcon
						actionIconProps={{
							variant: "subtle",
							color: "gray",
							title: unreadLabel,
							"aria-label": unreadLabel,
							children: <Mail size={16} />,
						}}
					>
						<input type="hidden" name="threadId" value={threadId} />
						<input type="hidden" name="mailboxId" value={mailboxId} />
						<input type="hidden" name="op" value="unread" />
					</ReusableFormButton>

					<ReusableFormButton
						action={isTrash ? permanentlyDeleteThreads : trashThreads}
						onSuccess={backToList}
						actionIcon
						actionIconProps={{
							variant: "subtle",
							color: "gray",
							title: deleteLabel,
							"aria-label": deleteLabel,
							children: <Trash2 size={16} />,
						}}
						notify={{
							kind: "toast",
							successMessage: isTrash
								? (dict?.mailbox?.threadDeletedForever ??
									"Thread deleted forever")
								: (dict?.mailbox?.movedToTrash ?? "Messages moved to Trash"),
							toastProps: { position: "bottom-left" },
						}}
					>
						<input type="hidden" name="threadId" value={threadId} />
						<input type="hidden" name="mailboxId" value={mailboxId} />
					</ReusableFormButton>
				</div>
			)}
		</div>
	);
}
