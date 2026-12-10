"use client";

import "@mantine/tiptap/styles.css";

import React, {
	useActionState,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import Form from "next/form";
import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";

import { Link, RichTextEditor } from "@mantine/tiptap";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";

import type { MessageEntity } from "@db";
import type { FormState, PublicConfig } from "@schema";

import { useOptionalDictionary } from "@/components/providers/dictionary-provider";
import {
	type FetchIdentityMailboxListResult,
	sendMail,
} from "@/lib/actions/mailbox";
import {
	createAttachmentDownloadUrl,
	createAttachmentUploadUrl,
} from "@/lib/actions/uploads-actions";
import {
	listEmailSignatures,
	type EmailSignatureResult,
} from "@/lib/actions/email-signatures";

import MailComposerBody from "./mail-composer-body";
import MailComposerFooter from "./mail-composer-footer";
import MailComposerHeader from "./mail-composer-header";

type ComposerMode = "compose" | "reply" | "forward";

export type ComposerAttachment = {
	path: string;
	sizeBytes: number;
	messageId: string;
	filenameOriginal: string;
	contentType: string;
};

export type ComposerUpload = {
	id: string;
	name: string;
	size: number;
	progress: number;
	status: "uploading" | "done" | "error";
	error?: string;
	path?: string;
};

// When replying or forwarding from an SMTP account's mailbox, pick the
// send-only address of that account the original message was sent to
// (To, then Cc, then Delivered-To). The active identity is kept when it is
// itself a recipient, and other accounts are never picked.
function findRecipientIdentityPublicId(
	message: MessageEntity | null,
	identityMailboxes: FetchIdentityMailboxListResult,
	activeIdentityPublicId: string | undefined,
): string | undefined {
	const active = identityMailboxes.find(
		(item) => item.identity.publicId === activeIdentityPublicId,
	)?.identity;

	if (!message || !active?.smtpAccountId) return undefined;

	const addresses = [message.to, message.cc]
		.flatMap((field) => field?.value ?? [])
		.map((entry) => entry.address);

	addresses.push(message.deliveredTo);

	const recipients = addresses
		.map((address) => address?.trim().toLowerCase())
		.filter((address): address is string => Boolean(address));

	if (recipients.includes(active.value.toLowerCase())) return undefined;

	for (const recipient of recipients) {
		const match = identityMailboxes.find(
			(item) =>
				item.identity.metaData?.sendOnly &&
				item.identity.smtpAccountId === active.smtpAccountId &&
				item.identity.value.toLowerCase() === recipient,
		);

		if (match) return match.identity.publicId;
	}

	return undefined;
}

type MailComposerProps = {
	message?: MessageEntity | null;
	publicConfig: PublicConfig;
	identityMailboxes: FetchIdentityMailboxListResult;
	activeIdentityPublicId?: string;
	initialMode?: ComposerMode;
	/** Start a reply with the other recipients in Cc. */
	replyAll?: boolean;
	/** Called after the message is sent. */
	onClose?: () => void;
	/** Called when the user discards the message, after confirming. */
	onDiscard?: () => void;
	/** Reports whether there is anything to lose on discard. */
	onDirtyChange?: (dirty: boolean) => void;
	/** Stretch to the parent's height, scrolling only the message body. */
	fillHeight?: boolean;
};

import { renderEmailFragment } from "@email-editor";
import { resolveDictMessage } from "@/lib/resolve-dict-message";

export default function MailComposer({
	message = null,
	publicConfig,
	identityMailboxes,
	activeIdentityPublicId,
	initialMode = "compose",
	replyAll = false,
	onClose,
	onDiscard,
	onDirtyChange,
	fillHeight = false,
}: MailComposerProps) {
	const dict = useOptionalDictionary();

	const [mode, setMode] = useState<ComposerMode>(initialMode);

	const [isDraggingFiles, setIsDraggingFiles] = useState(false);

	const dragDepthRef = useRef(0);

	const [subject, setSubject] = useState(() => {
		if (!message) {
			return "";
		}

		const original = message.subject?.trim() || "";

		const cleaned = original.replace(/^(re|fwd)\s*:\s*/gi, "");

		if (initialMode === "reply") {
			return `${dict?.mailbox?.replyPrefix ?? "Re: "}${cleaned}`;
		}

		if (initialMode === "forward") {
			return `${dict?.mailbox?.forwardPrefix ?? "Fwd: "}${cleaned}`;
		}

		return original;
	});

	const [html, setHtml] = useState("");

	const [text, setText] = useState("");

	const [identityPublicId, setIdentityPublicId] = useState(
		() =>
			findRecipientIdentityPublicId(
				message,
				identityMailboxes,
				activeIdentityPublicId,
			) ??
			activeIdentityPublicId ??
			identityMailboxes[0]?.identity.publicId ??
			"",
	);

	const [signatures, setSignatures] = useState<EmailSignatureResult[]>([]);

	const [signaturePublicId, setSignaturePublicId] = useState("");

	const [signaturesLoading, setSignaturesLoading] = useState(false);

	const [uploads, setUploads] = useState<ComposerUpload[]>([]);

	const [attachments, setAttachments] = useState<ComposerAttachment[]>([]);

	const fileInputRef = useRef<HTMLInputElement | null>(null);

	const newMessageId = useRef(uuidv4());

	const editor = useEditor({
		immediatelyRender: false,
		extensions: [StarterKit, Link, Image],
		parseOptions: {
			preserveWhitespace: "full",
		},
		editorProps: {
			// Ctrl/⌘+Enter sends (handled on the composer); keep the hard-break
			// extension from also inserting a line break.
			handleKeyDown: (_view, event) =>
				(event.metaKey || event.ctrlKey) && event.key === "Enter",
		},
		onUpdate: ({ editor }) => {
			setHtml(editor.getHTML().trim());

			setText(editor.getText().trim());
		},
	});

	const [formState, formAction, isPending] = useActionState<
		FormState,
		FormData
	>(sendMail, {});

	useEffect(() => {
		if (!editor) {
			return;
		}

		editor.commands.focus("end");
	}, [editor]);

	useEffect(() => {
		if (!activeIdentityPublicId) {
			return;
		}

		setIdentityPublicId(activeIdentityPublicId);
	}, [activeIdentityPublicId]);

	useEffect(() => {
		let cancelled = false;

		if (!identityPublicId) {
			setSignatures([]);
			setSignaturePublicId("");
			setSignaturesLoading(false);
			return;
		}

		const loadSignatures = async () => {
			setSignaturesLoading(true);

			try {
				const items = await listEmailSignatures(identityPublicId);

				if (cancelled) {
					return;
				}

				setSignatures(items);

				const defaultSignature =
					mode === "compose"
						? items.find((item) => item.isDefaultForNew)
						: items.find((item) => item.isDefaultForReplyForward);

				setSignaturePublicId(defaultSignature?.publicId ?? "");
			} catch (error) {
				if (cancelled) {
					return;
				}

				setSignatures([]);
				setSignaturePublicId("");

				toast.error(dict?.common?.error ?? "Error", {
					description:
						error instanceof Error
							? error.message
							: (dict?.mailbox?.failedToLoadSignatures ??
								"Failed to load signatures"),
				});
			} finally {
				if (!cancelled) {
					setSignaturesLoading(false);
				}
			}
		};

		void loadSignatures();

		return () => {
			cancelled = true;
		};
	}, [identityPublicId, mode, dict]);

	useEffect(() => {
		if (formState.error) {
			toast.error(dict?.common?.error ?? "Error", {
				description: resolveDictMessage(dict?.actions, String(formState.error)),
			});

			return;
		}

		if (formState.success) {
			toast.success(dict?.common?.success ?? "Success", {
				description: formState.success,
			});

			onClose?.();
		}
	}, [formState, dict, onClose]);

	const uploadFile = async (file: File) => {
		const uploadId = uuidv4();

		setUploads((current) => [
			...current,
			{
				id: uploadId,
				name: file.name,
				size: file.size,
				progress: 0,
				status: "uploading",
			},
		]);

		try {
			const { uploadUrl, key } = await createAttachmentUploadUrl({
				fileName: file.name,
				contentType: file.type,
				messageId: newMessageId.current,
			});

			await new Promise<void>((resolve, reject) => {
				const xhr = new XMLHttpRequest();

				xhr.open("PUT", uploadUrl);

				xhr.setRequestHeader(
					"Content-Type",
					file.type || "application/octet-stream",
				);

				xhr.upload.onprogress = (event) => {
					if (!event.lengthComputable) {
						return;
					}

					const progress = Math.round((event.loaded / event.total) * 100);

					setUploads((current) =>
						current.map((upload) =>
							upload.id === uploadId
								? {
										...upload,
										progress,
									}
								: upload,
						),
					);
				};

				xhr.onload = () => {
					if (xhr.status >= 200 && xhr.status < 300) {
						resolve();
						return;
					}

					reject(
						new Error(
							`${
								dict?.mailbox?.uploadFailedPrefix ?? "Upload failed: "
							}${xhr.status}`,
						),
					);
				};

				xhr.onerror = () => {
					reject(new Error(dict?.mailbox?.networkError ?? "Network error"));
				};

				xhr.send(file);
			});

			const attachment: ComposerAttachment = {
				path: key,
				sizeBytes: file.size,
				messageId: newMessageId.current,
				filenameOriginal: file.name,
				contentType: file.type || "application/octet-stream",
			};

			setAttachments((current) => [...current, attachment]);

			setUploads((current) =>
				current.map((upload) =>
					upload.id === uploadId
						? {
								...upload,
								progress: 100,
								status: "done",
								path: key,
							}
						: upload,
				),
			);
		} catch (error) {
			setUploads((current) =>
				current.map((upload) =>
					upload.id === uploadId
						? {
								...upload,
								progress: 100,
								status: "error",
								error: String(error),
							}
						: upload,
				),
			);
		}
	};

	const handleFileSelect = async (
		event: React.ChangeEvent<HTMLInputElement>,
	) => {
		const files = Array.from(event.target.files ?? []);

		for (const file of files) {
			await uploadFile(file);
		}

		event.target.value = "";
	};

	const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
		if (!event.dataTransfer.types.includes("Files")) {
			return;
		}

		event.preventDefault();

		dragDepthRef.current += 1;
		setIsDraggingFiles(true);
	};

	const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
		if (!event.dataTransfer.types.includes("Files")) {
			return;
		}

		event.preventDefault();
		event.dataTransfer.dropEffect = "copy";
	};

	const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
		if (!event.dataTransfer.types.includes("Files")) {
			return;
		}

		event.preventDefault();

		dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);

		if (dragDepthRef.current === 0) {
			setIsDraggingFiles(false);
		}
	};

	const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
		if (!event.dataTransfer.types.includes("Files")) {
			return;
		}

		event.preventDefault();
		event.stopPropagation();

		dragDepthRef.current = 0;
		setIsDraggingFiles(false);

		const files = Array.from(event.dataTransfer.files);

		for (const file of files) {
			await uploadFile(file);
		}
	};

	const handleRemoveUpload = (uploadId: string) => {
		const upload = uploads.find((item) => item.id === uploadId);

		setUploads((current) => current.filter((item) => item.id !== uploadId));

		if (upload?.path) {
			setAttachments((current) =>
				current.filter((attachment) => attachment.path !== upload.path),
			);
		}
	};

	const handleOpenAttachment = async (upload: ComposerUpload) => {
		if (!upload.path) {
			return;
		}

		const { url } = await createAttachmentDownloadUrl(upload.path);

		window.open(url, "_blank", "noopener,noreferrer");
	};

	const submittedSignaturePublicId = signatures.some(
		(signature) => signature.publicId === signaturePublicId,
	)
		? signaturePublicId
		: "";

	const selectedSignature = useMemo(
		() =>
			signatures.find(
				(signature) => signature.publicId === submittedSignaturePublicId,
			) ?? null,
		[signatures, submittedSignaturePublicId],
	);

	const signaturePreviewHtml = useMemo(
		() =>
			selectedSignature ? renderEmailFragment(selectedSignature.document) : "",
		[selectedSignature],
	);

	const [initialSubject] = useState(subject);

	const isUploading = uploads.some((upload) => upload.status === "uploading");

	const isDirty =
		text.length > 0 ||
		uploads.length > 0 ||
		subject.trim() !== initialSubject.trim();

	useEffect(() => {
		onDirtyChange?.(isDirty);
	}, [isDirty, onDirtyChange]);

	const handleDiscard = () => {
		if (
			isDirty &&
			!window.confirm(
				dict?.mailbox?.discardDraftConfirm ??
					"Discard this message? What you have written will be lost.",
			)
		) {
			return;
		}

		onDiscard?.();
	};

	const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
		// Enter in a one-line field (subject, recipients) would submit the form
		// and send the mail. The fields have already handled the key.
		if (
			event.key === "Enter" &&
			!(event.metaKey || event.ctrlKey) &&
			event.target instanceof HTMLInputElement
		) {
			event.preventDefault();
			return;
		}

		if (
			!(event.metaKey || event.ctrlKey) ||
			event.key !== "Enter" ||
			event.nativeEvent.isComposing
		) {
			return;
		}

		event.preventDefault();

		// The Send button is disabled for these, but requestSubmit ignores that.
		if (isPending || isUploading) {
			return;
		}

		const form = event.currentTarget.querySelector("form");

		// Let a recipient typed into a field become a tag before submitting.
		setTimeout(() => form?.requestSubmit(), 0);
	};

	return (
		<div
			className={
				fillHeight ? "relative flex min-h-0 flex-1 flex-col" : "relative"
			}
			onKeyDown={handleKeyDown}
			onDragEnter={handleDragEnter}
			onDragOver={handleDragOver}
			onDragLeave={handleDragLeave}
			onDrop={handleDrop}
		>
			<Form
				action={formAction}
				className={fillHeight ? "flex min-h-0 flex-1 flex-col" : undefined}
			>
				<RichTextEditor
					editor={editor}
					className={[
						"!overflow-hidden !rounded-none !border-0",
						fillHeight ? "flex min-h-0 flex-1 flex-col" : "",
					].join(" ")}
				>
					<MailComposerHeader
						mode={mode}
						subject={subject}
						identityPublicId={identityPublicId}
						identityMailboxes={identityMailboxes}
						message={message}
						replyAll={replyAll}
						onModeChange={setMode}
						onSubjectChange={setSubject}
						onIdentityChange={setIdentityPublicId}
					/>

					<MailComposerBody
						signatureHtml={signaturePreviewHtml}
						fillHeight={fillHeight}
					/>

					<MailComposerFooter
						editor={editor}
						isPending={isPending}
						uploads={uploads}
						signatures={signatures}
						signaturePublicId={submittedSignaturePublicId}
						signaturesLoading={signaturesLoading}
						onSignatureChange={setSignaturePublicId}
						onAttach={() => fileInputRef.current?.click()}
						onRemoveUpload={handleRemoveUpload}
						onOpenUpload={handleOpenAttachment}
						onDiscard={onDiscard ? handleDiscard : undefined}
					/>
				</RichTextEditor>

				<input type="hidden" name="html" value={html} />

				<input type="hidden" name="text" value={text} />

				<input
					type="hidden"
					name="signaturePublicId"
					value={submittedSignaturePublicId}
				/>

				<input type="hidden" name="newMessageId" value={newMessageId.current} />

				<input
					type="hidden"
					name="attachments"
					value={JSON.stringify(attachments)}
				/>

				<input
					ref={fileInputRef}
					type="file"
					multiple
					hidden
					onChange={handleFileSelect}
				/>

				{message && (
					<input type="hidden" name="originalMessageId" value={message.id} />
				)}
			</Form>

			{isDraggingFiles && (
				<div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center border-2 border-dashed border-primary bg-background/85 backdrop-blur-[1px]">
					<div className="rounded-lg bg-background px-5 py-3 text-sm font-medium shadow-sm">
						{dict?.mailbox?.dropFilesToAttach ?? "Drop files to attach"}
					</div>
				</div>
			)}
		</div>
	);
}
