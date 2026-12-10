"use client";

import SectionCard from "@/components/mailbox/settings/settings-section-card";
import { useOptionalDictionary } from "@/components/providers/dictionary-provider";

export default function SignaturesFallback() {
	const dict = useOptionalDictionary();

	return (
		<SectionCard
			title={dict?.mailbox?.signatures ?? "Signatures"}
			description={
				dict?.mailbox?.signaturesDescription ??
				"Manage signatures for this identity."
			}
		>
			<div className="animate-pulse space-y-5">
				<div className="grid gap-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
					<div className="flex gap-3">
						<div className="h-10 flex-1 rounded-md bg-neutral-100 dark:bg-neutral-800" />
						<div className="h-10 w-20 rounded-md bg-neutral-100 dark:bg-neutral-800" />
						<div className="h-10 flex-1 rounded-md bg-neutral-100 dark:bg-neutral-800" />
						<div className="h-10 w-32 rounded-md bg-neutral-100 dark:bg-neutral-800" />
					</div>

					<div className="h-6 w-72 rounded-md bg-neutral-100 dark:bg-neutral-800" />
				</div>

				<div className="h-[500px] rounded-xl bg-neutral-100 dark:bg-neutral-800" />
			</div>
		</SectionCard>
	);
}
