"use client";

import * as React from "react";
import { Maximize2, Minimize2, Minus, PenLine, X } from "lucide-react";
import { useParams } from "next/navigation";
import { createPortal } from "react-dom";

import { useOptionalDictionary } from "@/components/providers/dictionary-provider";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import MailComposer from "./mail-composer";

type MailComposerProps = React.ComponentProps<typeof MailComposer>;

type MailComposerLauncherProps = Pick<
	MailComposerProps,
	"publicConfig" | "identityMailboxes"
>;

export default function MailComposerLauncher({
	publicConfig,
	identityMailboxes,
}: MailComposerLauncherProps) {
	const params = useParams();

	const dict = useOptionalDictionary();
	const { isMobile } = useSidebar();
	const [open, setOpen] = React.useState(false);
	const [minimized, setMinimized] = React.useState(false);
	const [expanded, setExpanded] = React.useState(false);
	const [dirty, setDirty] = React.useState(false);

	const activeIdentityPublicId = React.useMemo(() => {
		const paramValues = Object.values(params).flatMap((value) =>
			Array.isArray(value) ? value : value ? [value] : [],
		);

		return identityMailboxes.find((item) =>
			paramValues.includes(item.identity.publicId),
		)?.identity.publicId;
	}, [params, identityMailboxes]);

	const handleOpen = () => {
		setOpen(true);
		setMinimized(false);
	};

	// Stable: MailComposer's send-result effect depends on onClose.
	const handleClose = React.useCallback(() => {
		setOpen(false);
		setMinimized(false);
		setExpanded(false);
		setDirty(false);
	}, []);

	// The header's close button: confirm before losing what was written.
	// (handleClose itself also runs after a successful send.)
	const handleDismiss = () => {
		if (
			dirty &&
			!window.confirm(
				dict?.mailbox?.discardDraftConfirm ??
					"Discard this message? What you have written will be lost.",
			)
		) {
			return;
		}

		handleClose();
	};

	const handleMinimize = () => {
		setMinimized(true);
		setExpanded(false);
	};

	const handleToggleExpanded = () => {
		setExpanded((current) => !current);
	};

	const isFullScreen = open && expanded && !minimized;

	React.useEffect(() => {
		if (!isFullScreen) {
			return;
		}

		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";

		return () => {
			document.body.style.overflow = previousOverflow;
		};
	}, [isFullScreen]);

	const handleRestore = () => {
		setMinimized(false);
	};

	const composerWindow = open ? (
		<div
			className={[
				"fixed z-[1000] overflow-hidden bg-background",
				isFullScreen
					? "inset-0 flex flex-col"
					: [
							"bottom-0 right-0 w-full border shadow-xl",
							"sm:bottom-4 sm:right-8 sm:w-[560px] sm:rounded-lg",
							minimized ? "h-auto sm:w-[320px]" : "h-full sm:h-auto",
						].join(" "),
			].join(" ")}
		>
			<div
				className={[
					"flex h-11 shrink-0 items-center justify-between border-b bg-muted/40 px-3",
					minimized ? "cursor-pointer" : "",
				].join(" ")}
				onClick={minimized ? handleRestore : undefined}
			>
				<div className="text-sm font-medium">
					{dict?.mailbox?.newMessage ?? "New message"}
				</div>

				<div
					className="flex items-center gap-1"
					onClick={(event) => event.stopPropagation()}
				>
					{!minimized && (
						<Button
							type="button"
							variant="ghost"
							size="icon"
							className="h-7 w-7"
							onClick={handleMinimize}
							aria-label={
								dict?.mailbox?.minimizeComposer ?? "Minimize composer"
							}
						>
							<Minus size={16} />
						</Button>
					)}

					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="h-7 w-7"
						onClick={handleToggleExpanded}
						aria-label={
							isFullScreen
								? (dict?.mailbox?.exitFullScreenComposer ?? "Exit full screen")
								: (dict?.mailbox?.fullScreenComposer ?? "Full screen")
						}
						title={
							isFullScreen
								? (dict?.mailbox?.exitFullScreenComposer ?? "Exit full screen")
								: (dict?.mailbox?.fullScreenComposer ?? "Full screen")
						}
					>
						{isFullScreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
					</Button>

					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="h-7 w-7"
						onClick={handleDismiss}
						aria-label={dict?.mailbox?.closeComposer ?? "Close composer"}
					>
						<X size={16} />
					</Button>
				</div>
			</div>

			<div
				className={
					minimized
						? "hidden"
						: isFullScreen
							? "flex min-h-0 flex-1 flex-col"
							: "block"
				}
			>
				<MailComposer
					publicConfig={publicConfig}
					identityMailboxes={identityMailboxes}
					activeIdentityPublicId={activeIdentityPublicId}
					message={null}
					onClose={handleClose}
					onDiscard={handleClose}
					onDirtyChange={setDirty}
					fillHeight={isFullScreen}
				/>
			</div>
		</div>
	) : null;

	return (
		<>
			<Button
				type="button"
				onClick={handleOpen}
				className="w-full justify-start gap-2"
			>
				<PenLine size={16} />
				{dict?.mailbox?.compose ?? "Compose"}
			</Button>

			{/* The desktop sidebar is its own stacking context (fixed, z-10), so
			    the window is moved to <body> to sit above the page header. The
			    mobile sidebar is a modal sheet that traps focus, so the window
			    stays inside it there. */}
			{composerWindow &&
				(isMobile
					? composerWindow
					: createPortal(composerWindow, document.body))}
		</>
	);
}
