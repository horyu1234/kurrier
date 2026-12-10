"use client";

import { ActionIcon } from "@mantine/core";
import { modals } from "@mantine/modals";
import { ArrowDownToLine, Trash2 } from "lucide-react";
import React from "react";
import { toast } from "sonner";
import {
	deleteProviderIdentity,
	type FetchProviderIdentitiesResultRow,
} from "@/lib/actions/dashboard";
import { cn } from "@/lib/utils";
import { useOptionalDictionary } from "@/components/providers/dictionary-provider";

export default function MailtrapIdentityCard({
	row,
}: {
	row: FetchProviderIdentitiesResultRow;
}) {
	const dict = useOptionalDictionary();
	const [deleteConfirmBefore, deleteConfirmAfter = ""] = (
		dict?.platform?.confirmDeleteName ??
		"Are you sure you want to delete {name}?"
	).split("{name}");

	const identity = row.identity;

	const confirmDelete = () =>
		modals.openConfirmModal({
			title: (
				<div className="font-semibold text-brand-foreground">
					{dict?.platform?.mailtrapDeleteIdentity ?? "Delete Mailtrap Identity"}
				</div>
			),
			centered: true,
			children: (
				<div className="text-sm">
					{deleteConfirmBefore}
					<b>{identity.value}</b>
					{deleteConfirmAfter}
				</div>
			),
			labels: {
				confirm: dict?.platform?.delete ?? "Delete",
				cancel: dict?.platform?.cancel ?? "Cancel",
			},
			confirmProps: {
				color: "red",
			},
			onConfirm: async () => {
				const { success, error } = await deleteProviderIdentity(
					identity.id,
					"mailtrap",
				);

				if (success) {
					toast.success(
						dict?.platform?.mailtrapIdentityDeleted ??
							"Mailtrap identity deleted",
					);
				} else {
					toast.error(
						error ||
							(dict?.platform?.mailtrapDeleteFailed ??
								"Failed to delete Mailtrap identity"),
					);
				}
			},
		});

	return (
		<div
			className={cn(
				"rounded-lg border text-brand-foreground p-5 bg-card border-border",
			)}
		>
			<div className="flex items-start justify-between gap-3">
				<div>
					<div className="text-base font-medium">
						{identity.displayName || identity.value}
					</div>

					<div className="mt-1 text-sm flex items-center gap-2 text-muted-foreground">
						<ArrowDownToLine className="h-3.5 w-3.5" />
						<code>{identity.value}</code>
					</div>

					<div className="mt-2 text-xs text-muted-foreground">
						{dict?.platform?.mailtrapInboundIdentity ??
							"Mailtrap inbound identity"}
					</div>
				</div>

				<ActionIcon color="red" onClick={confirmDelete}>
					<Trash2 className="h-3 w-3" />
				</ActionIcon>
			</div>
		</div>
	);
}
