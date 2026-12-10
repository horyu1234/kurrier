"use client";
import type { MailboxEntity, MailboxSyncEntity } from "@db";
import type { PublicConfig } from "@schema";
import { useParams } from "next/navigation";
import MailListHeader from "@/components/mailbox/default/mail-list-header";
import WebmailListItem from "@/components/mailbox/default/webmail-list-item";
import { useOptionalDictionary } from "@/components/providers/dictionary-provider";
import { getMailboxTitle } from "@/lib/mailbox-title";
import { DynamicContextProvider } from "@/hooks/use-dynamic-context";
import type {
	FetchLabelsResult,
	FetchMailboxThreadLabelsResult,
} from "@/lib/actions/labels";
import type {
	FetchIdentityMailboxListResult,
	FetchMailboxThreadsResult,
} from "@/lib/actions/mailbox";

type WebListProps = {
	mailboxThreads: FetchMailboxThreadsResult;
	publicConfig: PublicConfig;
	activeMailbox: MailboxEntity;
	identityPublicId: string;
	identityMailboxes: FetchIdentityMailboxListResult;
	globalLabels: FetchLabelsResult;
	labelsByThreadId: FetchMailboxThreadLabelsResult;
	workspacePublicId: string;
	mailboxSync?: MailboxSyncEntity;
};

export default function WebmailListLabelSearch({
	mailboxThreads,
	identityPublicId,
	mailboxSync,
	activeMailbox,
	publicConfig,
	identityMailboxes,
	globalLabels,
	workspacePublicId,
	labelsByThreadId,
}: WebListProps) {
	const params = useParams();
	const dict = useOptionalDictionary();
	const [emptyBefore, emptyAfter = ""] = (
		dict?.mailbox?.noMessagesIn ?? "No messages in {name}"
	).split("{name}");

	return (
		<div className={params?.threadId ? "hidden" : ""}>
			<DynamicContextProvider
				initialState={{
					selectedThreadIds: new Set(),
					activeMailbox,
					identityPublicId,
				}}
			>
				{mailboxThreads.length === 0 ? (
					<div className="p-4 text-center text-base text-muted-foreground">
						{emptyBefore}
						<span className={"lowercase"}>
							{getMailboxTitle(activeMailbox, dict?.mailbox)}
						</span>
						{emptyAfter}
					</div>
				) : (
					<div className="min-w-0 overflow-hidden rounded-xl border bg-background/50">
						<MailListHeader
							mailboxThreads={mailboxThreads}
							mailboxSync={mailboxSync ?? undefined}
							publicConfig={publicConfig}
							identityMailboxes={identityMailboxes}
							activeMailbox={activeMailbox}
						/>

						<ul className="divide-y rounded-4xl">
							{mailboxThreads.map((mailboxThreadItem) => (
								<WebmailListItem
									key={mailboxThreadItem.threadId + mailboxThreadItem.mailboxId}
									mailboxThreadItem={mailboxThreadItem}
									workspacePublicId={workspacePublicId}
									activeMailbox={activeMailbox}
									identityPublicId={identityPublicId}
									mailboxSync={mailboxSync ?? undefined}
									globalLabels={globalLabels}
									labelsByThreadId={labelsByThreadId}
								/>
							))}
						</ul>
					</div>
				)}
			</DynamicContextProvider>
		</div>
	);
}
