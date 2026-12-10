"use client";

import React from "react";
import { RichTextEditor } from "@mantine/tiptap";
import { useOptionalDictionary } from "@/components/providers/dictionary-provider";

type MailComposerBodyProps = {
	signatureHtml?: string;
	fillHeight?: boolean;
};

const createPreviewDocument = (signatureHtml: string) => `<!doctype html>
<html>
    <head>
        <meta charset="utf-8" />

        <meta
            name="viewport"
            content="width=device-width, initial-scale=1"
        />

        <style>
            html,
            body {
                margin: 0;
                padding: 0;
                background: transparent;
                overflow: hidden;
            }

            body {
                color: #111827;
                font-family:
                    Arial,
                    Helvetica,
                    sans-serif;
            }

            img {
                max-width: 100%;
                height: auto;
            }

            table {
                max-width: 100%;
            }
        </style>
    </head>

    <body>
        ${signatureHtml}
    </body>
</html>`;

export default function MailComposerBody({
	signatureHtml = "",
	fillHeight = false,
}: MailComposerBodyProps) {
	const dict = useOptionalDictionary();

	return (
		<div
			className={
				fillHeight
					? "flex min-h-0 flex-1 cursor-text flex-col overflow-y-auto"
					: "min-h-72"
			}
		>
			{/* className lands on Mantine's typography wrapper; the editable area
			    is its child, so stretch that child (and ProseMirror) to the
			    wrapper's height and drop Mantine's body colour so it matches
			    the composer. */}
			<RichTextEditor.Content
				className={[
					"prose flex max-w-none flex-col px-4 pt-4 text-sm leading-5",
					"[&>div]:flex [&>div]:flex-1 [&>div]:flex-col [&>div]:!bg-transparent",
					"[&_.ProseMirror]:flex-1",
					signatureHtml ? "min-h-[64px] pb-2" : "min-h-72 pb-4",
					fillHeight && !signatureHtml ? "flex-1" : "",
				].join(" ")}
			/>

			{signatureHtml && (
				<div className="px-4 pb-4" contentEditable={false}>
					<div className="mb-3 w-12 border-t border-neutral-300 dark:border-neutral-700" />

					<iframe
						title={dict?.mailbox?.signaturePreview ?? "Email signature preview"}
						srcDoc={createPreviewDocument(signatureHtml)}
						sandbox="allow-same-origin"
						tabIndex={-1}
						scrolling="no"
						className="pointer-events-none block h-20 w-full border-0 bg-transparent"
						onLoad={(event) => {
							const frame = event.currentTarget;

							const frameDocument = frame.contentDocument;

							if (!frameDocument) {
								return;
							}

							const height = Math.max(
								frameDocument.body?.scrollHeight ?? 0,
								frameDocument.documentElement.scrollHeight,
							);

							frame.style.height = `${Math.min(Math.max(height, 48), 220)}px`;
						}}
					/>
				</div>
			)}
		</div>
	);
}
