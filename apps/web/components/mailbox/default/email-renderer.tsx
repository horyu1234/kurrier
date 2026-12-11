// @ts-nocheck
"use client";

import { getMessageAddress, getMessageName } from "@common/mail-client";
import type { MessageAttachmentEntity, MessageEntity } from "@db";
import { Temporal } from "@js-temporal/polyfill";
import { ActionIcon, Button, Menu, Modal } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import type { PublicConfig } from "@schema";
import slugify from "@sindresorhus/slugify";
import {
	Code,
	Download,
	EllipsisVertical,
	Forward,
	Reply,
	ReplyAll,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";

import ThreadLabelHoverButtons from "@/components/dashboard/labels/thread-label-hover-buttons";
import MailComposer from "@/components/mailbox/default/composer/mail-composer";
import EditorAttachmentItem from "@/components/mailbox/default/editor/editor-attachment-item";
import MailUnsubscriber from "@/components/mailbox/default/mail-unsubscriber";
import { useOptionalI18n } from "@/components/providers/dictionary-provider";
import type {
	FetchLabelsResult,
	FetchMailboxThreadLabelsResult,
} from "@/lib/actions/labels";
import {
	type FetchIdentityMailboxListResult,
	type FetchThreadMailSubsResult,
	setReadStatus,
} from "@/lib/actions/mailbox";
import { getRawMessageDownloadUrl } from "@/lib/actions/uploads-actions";

const InspectorBar = dynamic(
	() => import("@/components/dashboard/inspector/inspector-bar"),
	{
		ssr: true,
		loading: () => <InspectorLoading />,
	},
);

function InspectorLoading() {
	const dict = useOptionalI18n()?.dict;

	return (
		<div className="my-5 rounded-xl border bg-card p-6 text-sm text-muted-foreground">
			{dict?.mailbox?.loadingMessageInspector ?? "Loading message inspector…"}
		</div>
	);
}

export type MessageAttachmentWithUrl = MessageAttachmentEntity & {
	signedUrl: string;
};

type ComposerMode = "reply" | "replyAll" | "forward";

function getScrollParent(el: HTMLElement): HTMLElement {
	let parent: HTMLElement | null = el.parentElement;

	while (parent) {
		const style = getComputedStyle(parent);
		const overflowY = style.overflowY || style.overflow;

		const canScrollY =
			(overflowY === "auto" || overflowY === "scroll") &&
			parent.scrollHeight > parent.clientHeight;

		if (canScrollY) {
			return parent;
		}

		parent = parent.parentElement;
	}

	return (document.scrollingElement || document.documentElement) as HTMLElement;
}

export function scrollToEditor(
	el: HTMLElement,
	{
		offsetTop = 96,
		minBottomGap = 48,
	}: {
		offsetTop?: number;
		minBottomGap?: number;
	} = {},
) {
	const container = getScrollParent(el);

	const isWindow = container === (document.scrollingElement as HTMLElement);

	const containerRect = isWindow
		? ({
				top: 10,
				height: window.innerHeight,
			} as DOMRect)
		: container.getBoundingClientRect();

	const editorRect = el.getBoundingClientRect();

	const currentTop = isWindow ? window.scrollY : container.scrollTop;

	const targetTop =
		currentTop + (editorRect.top - containerRect.top) - offsetTop;

	const doScroll = (top: number) => {
		if (isWindow) {
			window.scrollTo({
				top,
				behavior: "smooth",
			});
		} else {
			container.scrollTo({
				top,
				behavior: "smooth",
			});
		}
	};

	doScroll(targetTop);

	setTimeout(() => {
		const editorRectAfterScroll = el.getBoundingClientRect();

		const viewHeight = isWindow ? window.innerHeight : container.clientHeight;

		const bottomGap = viewHeight - editorRectAfterScroll.bottom;

		if (bottomGap < minBottomGap) {
			const delta = minBottomGap - bottomGap;

			if (isWindow) {
				window.scrollBy({
					top: delta,
					behavior: "smooth",
				});
			} else {
				container.scrollBy({
					top: delta,
					behavior: "smooth",
				});
			}
		}
	}, 120);
}

function EmailRenderer({
	threadIndex,
	numberOfMessages,
	message,
	attachments,
	publicConfig,
	threadId,
	activeMailboxId,
	mailSubscription,
	identityMailboxes,
	allLabels,
	labelsByThreadId,
	children,
}: {
	threadIndex: number;
	numberOfMessages: number;
	message: MessageEntity;
	attachments: MessageAttachmentWithUrl[];
	publicConfig: PublicConfig;
	threadId: string;
	activeMailboxId: string;
	mailSubscription: FetchThreadMailSubsResult["byMessageId"] | null;
	identityMailboxes: FetchIdentityMailboxListResult;
	allLabels: FetchLabelsResult;
	labelsByThreadId: FetchMailboxThreadLabelsResult;
	children?: React.ReactNode;
}) {
	const i18n = useOptionalI18n();
	const dict = i18n?.dict;
	const format = i18n?.format;
	const params = useParams();
	const composerRef = useRef<HTMLDivElement>(null);
	// The message's own Date header; createdAt is when Kurrier stored it,
	// which for synced older mail is the sync time.
	const sentAt = message.date ?? message.createdAt;
	const formatted = Temporal.Instant.from(sentAt.toISOString())
		.toZonedDateTimeISO(Temporal.Now.timeZoneId())
		.toLocaleString(dict?.locale ?? "en", {
			day: "2-digit",
			month: "short",
			year: "numeric",
			hour: "2-digit",
			minute: "2-digit",
		});

	const [showEditor, setShowEditor] = useState(false);

	const [showEditorMode, setShowEditorMode] = useState<ComposerMode>("reply");

	useEffect(() => {
		if (!activeMailboxId || threadIndex !== 0) return;

		const formData = new FormData();
		formData.set("threadId", threadId);
		formData.set("mailboxId", activeMailboxId);
		formData.set("op", "read");

		void setReadStatus({}, formData);
	}, [activeMailboxId, threadId, threadIndex]);

	useEffect(() => {
		if (!showEditor) return;

		requestAnimationFrame(() => {
			const el = composerRef.current;

			if (!el) return;

			scrollToEditor(el, {
				offsetTop: 96,
				minBottomGap: 64,
			});
		});
	}, [showEditor]);

	const downloadEml = async () => {
		const { url } = await getRawMessageDownloadUrl(message.id);

		if (url) {
			window.open(url, "_blank");
		}
	};

	const [opened, { open, close }] = useDisclosure(false);

	const [emailString, setEmailString] = useState<string | null>(null);

	useEffect(() => {
		if (!opened) return;

		getRawMessageDownloadUrl(message.id).then(({ url }) => {
			if (!url) return;

			fetch(url)
				.then((res) => res.text())
				.then((raw) => setEmailString(raw.slice(0, 10000)));
		});
	}, [opened, message.id]);

	const formattedTime = useMemo(() => {
		return Temporal.Instant.from(sentAt.toISOString())
			.toZonedDateTimeISO(Temporal.Now.timeZoneId())
			.toLocaleString(dict?.locale ?? "en", {
				day: "numeric",
				month: "long",
				year: "numeric",
				hour: "2-digit",
				minute: "2-digit",
			});
	}, [dict?.locale, sentAt]);

	const activeIdentityPublicId = useMemo(() => {
		const routeIdentityPublicId = String(params.identityPublicId ?? "");

		const exists = identityMailboxes.some(
			(item) => item.identity.publicId === routeIdentityPublicId,
		);

		if (exists) {
			return routeIdentityPublicId;
		}

		return identityMailboxes[0]?.identity.publicId;
	}, [params.identityPublicId, identityMailboxes]);

	// Reply all only makes sense when someone besides the sender got it.
	const recipientCount =
		(message.to?.value?.length ?? 0) + (message.cc?.value?.length ?? 0);
	const canReplyAll = recipientCount > 1;

	const openComposer = (mode: ComposerMode) => {
		setShowEditorMode(mode);
		setShowEditor(true);
	};

	return (
		<>
			<Modal
				opened={opened}
				onClose={close}
				title={dict?.mailbox?.originalMessage ?? "Original message"}
				size="xl"
			>
				<div className="overflow-hidden rounded-md border text-sm">
					<div className="grid grid-cols-1 border-b sm:grid-cols-[160px_minmax(0,1fr)]">
						<div className="bg-muted px-3 py-2 font-medium text-muted-foreground">
							{dict?.mailbox?.messageId ?? "Message ID"}
						</div>

						<div className="break-all px-3 py-2 text-green-700">
							{message.messageId}
						</div>
					</div>

					<div className="grid grid-cols-1 border-b sm:grid-cols-[160px_minmax(0,1fr)]">
						<div className="bg-muted px-3 py-2 font-medium text-muted-foreground">
							{dict?.mailbox?.createdOn ?? "Created on"}
						</div>

						<div className="px-3 py-2">{formattedTime}</div>
					</div>

					<div className="grid grid-cols-1 border-b sm:grid-cols-[160px_minmax(0,1fr)]">
						<div className="bg-muted px-3 py-2 font-medium text-muted-foreground">
							{dict?.mailbox?.from ?? "From"}
						</div>

						<div className="min-w-0 break-words px-3 py-2">
							{String(message?.headersJson?.from?.text)}
						</div>
					</div>

					<div className="grid grid-cols-1 border-b sm:grid-cols-[160px_minmax(0,1fr)]">
						<div className="bg-muted px-3 py-2 font-medium text-muted-foreground">
							{dict?.mailbox?.to ?? "To"}
						</div>

						<div className="min-w-0 break-words px-3 py-2">
							{String(message?.headersJson?.to?.text)}
						</div>
					</div>

					<div className="grid grid-cols-1 sm:grid-cols-[160px_minmax(0,1fr)]">
						<div className="bg-muted px-3 py-2 font-medium text-muted-foreground">
							{dict?.mailbox?.subject ?? "Subject"}
						</div>

						<div className="min-w-0 break-words px-3 py-2">
							{message?.headersJson?.subject}
						</div>
					</div>
				</div>

				<div
					className="
						mt-4 overflow-x-auto whitespace-pre-wrap break-words
						rounded-md border border-neutral-200 bg-neutral-50
						p-4 font-mono text-sm text-neutral-800 shadow-sm
						dark:border-neutral-800 dark:bg-neutral-900
						dark:text-neutral-200
					"
				>
					{emailString ||
						(dict?.mailbox?.loadingRawMessage ?? "Loading raw message...")}
				</div>
			</Modal>

			<div className="min-w-0">
				<div className="min-w-0">
					{threadIndex === 0 && (
						<div className="flex min-w-0 flex-wrap items-start gap-2 sm:gap-3">
							<h1 className="min-w-0 flex-1 break-words text-pretty text-base font-semibold leading-6 sm:text-lg sm:leading-7">
								{message.subject ||
									(dict?.mailbox?.noSubjectTitle ?? "No Subject")}
							</h1>

							<MailUnsubscriber
								mailSubscription={mailSubscription}
								message={message}
							/>
						</div>
					)}
				</div>

				<div className="mt-2 flex min-w-0 flex-col gap-1 md:flex-row md:items-center md:justify-between md:gap-3">
					<div className="min-w-0">
						<div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
							<div className="min-w-0 break-words text-sm font-semibold capitalize">
								{getMessageName(message, "from") ??
									slugify(String(getMessageAddress(message, "from")), {
										separator: " ",
									})}
							</div>

							<div className="min-w-0 break-all text-xs text-muted-foreground sm:truncate">
								{`<${
									getMessageAddress(message, "from") ??
									getMessageName(message, "from")
								}>`}
							</div>
						</div>

						<div className="min-w-0 break-all text-xs text-muted-foreground">
							{dict?.mailbox?.toLower ?? "to"}{" "}
							{`<${
								getMessageAddress(message, "to") ??
								getMessageName(message, "to")
							}>`}
						</div>
					</div>

					<div className="flex min-w-0 items-center justify-between gap-2 md:shrink-0">
						<time
							dateTime={sentAt.toISOString()}
							className="min-w-0 text-xs text-muted-foreground sm:whitespace-nowrap"
						>
							{formatted}
						</time>

						<div className="flex shrink-0 items-center justify-end gap-1">
							<ThreadLabelHoverButtons
								mailboxThreadItem={{
									threadId,
									mailboxId: activeMailboxId,
								}}
								allLabels={allLabels}
								labelsByThreadId={labelsByThreadId}
							/>

							<ActionIcon
								variant="transparent"
								size={32}
								aria-label={dict?.mailbox?.reply ?? "Reply"}
								onClick={() => openComposer("reply")}
							>
								<Reply size={16} />
							</ActionIcon>

							<Menu shadow="md" width={175} position="bottom-end">
								<Menu.Target>
									<ActionIcon
										variant="transparent"
										size={32}
										aria-label={dict?.mailbox?.actions ?? "More actions"}
									>
										<EllipsisVertical size={16} />
									</ActionIcon>
								</Menu.Target>

								<Menu.Dropdown>
									<Menu.Item
										leftSection={<Reply size={14} />}
										onClick={() => openComposer("reply")}
									>
										{dict?.mailbox?.reply ?? "Reply"}
									</Menu.Item>

									{canReplyAll && (
										<Menu.Item
											leftSection={<ReplyAll size={14} />}
											onClick={() => openComposer("replyAll")}
										>
											{dict?.mailbox?.replyAll ?? "Reply all"}
										</Menu.Item>
									)}

									<Menu.Item
										leftSection={<Forward size={14} />}
										onClick={() => openComposer("forward")}
									>
										{dict?.mailbox?.forward ?? "Forward"}
									</Menu.Item>

									<Menu.Divider />

									<Menu.Item
										leftSection={<Download size={14} />}
										onClick={downloadEml}
									>
										{dict?.mailbox?.download ?? "Download"}
									</Menu.Item>

									<Menu.Item leftSection={<Code size={14} />} onClick={open}>
										{dict?.mailbox?.showOriginal ?? "Show Original"}
									</Menu.Item>
								</Menu.Dropdown>
							</Menu>
						</div>
					</div>
				</div>
			</div>

			<InspectorBar message={message} onDownloadEml={downloadEml}>
				{children}
			</InspectorBar>

			{attachments?.length > 0 && (
				<div className="border-t border-dotted py-4">
					<div className="mb-4 font-semibold">
						{format?.message(
							attachments.length,
							dict?.mailbox?.attachmentsCount ?? {
								other: "{count} attachments",
							},
						) ?? `${attachments.length} attachments`}
					</div>

					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
						{attachments.map((attachment) => (
							<EditorAttachmentItem
								key={attachment.id}
								attachment={attachment}
								publicConfig={publicConfig}
							/>
						))}
					</div>
				</div>
			)}

			{threadIndex === numberOfMessages - 1 && !showEditor && (
				<div className="flex flex-wrap gap-3 sm:gap-6">
					<Button
						onClick={() => openComposer("reply")}
						leftSection={<Reply />}
						variant="outline"
						radius="xl"
					>
						{dict?.mailbox?.reply ?? "Reply"}
					</Button>

					{canReplyAll && (
						<Button
							onClick={() => openComposer("replyAll")}
							leftSection={<ReplyAll />}
							variant="outline"
							radius="xl"
						>
							{dict?.mailbox?.replyAll ?? "Reply all"}
						</Button>
					)}

					<Button
						onClick={() => openComposer("forward")}
						rightSection={<Forward />}
						variant="outline"
						radius="xl"
					>
						{dict?.mailbox?.forward ?? "Forward"}
					</Button>
				</div>
			)}

			{showEditor && (
				<div
					ref={composerRef}
					className="mt-4 overflow-hidden rounded-lg border"
				>
					<MailComposer
						key={`${message.id}-${showEditorMode}`}
						publicConfig={publicConfig}
						identityMailboxes={identityMailboxes}
						activeIdentityPublicId={activeIdentityPublicId}
						message={message}
						initialMode={showEditorMode === "forward" ? "forward" : "reply"}
						replyAll={showEditorMode === "replyAll"}
						onClose={() => setShowEditor(false)}
						onDiscard={() => setShowEditor(false)}
					/>
				</div>
			)}
		</>
	);
}

export default EmailRenderer;
