"use client";

import { Switch } from "@mantine/core";
import type { FieldConfig } from "@schema";

import { ReusableForm } from "@/components/common/reusable-form";
import { saveCustomEmailProvider } from "@/lib/actions/dashboard";
import { useOptionalDictionary } from "@/components/providers/dictionary-provider";

export default function CustomEmailProviderConfigForm({
	onCompleted,
}: {
	onCompleted?: () => void;
}) {
	const dict = useOptionalDictionary();

	const fields: FieldConfig[] = [
		{
			name: "name",
			label: dict?.platform?.providerName ?? "Provider name",
			wrapperClasses: "col-span-12",
			props: {
				required: true,
				placeholder: dict?.platform?.companyMailPlaceholder ?? "Company Mail",
			},
		},
		{
			name: "description",
			label: dict?.platform?.providerDescription ?? "Description",
			wrapperClasses: "col-span-12",
			props: {
				placeholder:
					dict?.platform?.corporateEmailPlaceholder ?? "Corporate email",
			},
		},
		{
			name: "credentialMode",
			label: dict?.platform?.credentials ?? "Credentials",
			kind: "select",
			wrapperClasses: "col-span-12",
			options: [
				{
					label:
						dict?.platform?.sameLoginSmtpImap ?? "Same login for SMTP and IMAP",
					value: "shared",
				},
				{
					label:
						dict?.platform?.separateLoginSmtpImap ??
						"Separate SMTP and IMAP logins",
					value: "separate",
				},
			],
			props: {
				defaultValue: "shared",
			},
		},
		{
			el: (
				<div className="col-span-12 border-t pt-4">
					<p className="text-sm font-medium">
						{dict?.platform?.outgoingMailSmtp ?? "Outgoing mail (SMTP)"}
					</p>
					<p className="mt-1 text-xs text-muted-foreground">
						{dict?.platform?.outgoingMailHelp ??
							"Server settings used to send email."}
					</p>
				</div>
			),
		},
		{
			name: "smtpHost",
			label: dict?.platform?.smtpHost ?? "SMTP host",
			wrapperClasses: "col-span-8",
			props: {
				required: true,
				placeholder: "mail.example.com",
			},
		},
		{
			name: "smtpPort",
			label: dict?.platform?.port ?? "Port",
			wrapperClasses: "col-span-4",
			props: {
				type: "number",
				required: true,
				defaultValue: 465,
			},
		},
		{
			name: "smtpSecure",
			label: dict?.platform?.useTls ?? "Use TLS",
			kind: "custom",
			wrapperClasses: "col-span-6",
			component: Switch,
			props: {
				defaultChecked: true,
				value: "true",
			},
		},
		{
			name: "smtpPool",
			label: dict?.platform?.connectionPooling ?? "Connection pooling",
			kind: "custom",
			wrapperClasses: "col-span-6",
			component: Switch,
			props: {
				value: "true",
			},
		},
		{
			el: (
				<div className="col-span-12 border-t pt-4">
					<p className="text-sm font-medium">
						{dict?.platform?.incomingMailImap ?? "Incoming mail (IMAP)"}
					</p>
					<p className="mt-1 text-xs text-muted-foreground">
						{dict?.platform?.incomingMailHelp ??
							"Optional. Configure this to allow mailbox synchronization."}
					</p>
				</div>
			),
		},
		{
			name: "imapHost",
			label: dict?.platform?.imapHost ?? "IMAP host",
			wrapperClasses: "col-span-8",
			props: {
				placeholder: "mail.example.com",
			},
		},
		{
			name: "imapPort",
			label: dict?.platform?.port ?? "Port",
			wrapperClasses: "col-span-4",
			props: {
				type: "number",
				defaultValue: 993,
			},
		},
		{
			name: "imapSecure",
			label: dict?.platform?.useTls ?? "Use TLS",
			kind: "custom",
			wrapperClasses: "col-span-12",
			component: Switch,
			props: {
				defaultChecked: true,
				value: "true",
			},
		},
	];

	return (
		<ReusableForm
			action={saveCustomEmailProvider}
			fields={fields}
			onSuccess={onCompleted}
			notify={{ kind: "toast" }}
			submitButtonProps={{
				submitLabel: dict?.platform?.addEmailProvider ?? "Add email provider",
				wrapperClasses: "mt-6",
				fullWidth: true,
			}}
		/>
	);
}
