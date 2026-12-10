import { Suspense } from "react";
import { connection } from "next/server";
import { SidebarProvider } from "@/components/ui/sidebar";
import WorkspaceThemeSync from "@/components/providers/workspace-theme-sync";
import { fetchWorkspace } from "@/lib/actions/workspace";
import { access } from "@/lib/actions/shared";
import { ThemeNameSchema } from "@schema/types/themes";
import Loading from "@/app/loading";
import { getDictionary, type Locale } from "@/lib/dictionaries";

async function WorkspaceDashboard({
	children,
	params,
}: {
	children: React.ReactNode;
	params: Promise<{ locale: Locale }>;
}) {
	await connection();

	const { canSyncMail, reason } = await access("canSyncMail");
	const { locale } = await params;
	const dict = !canSyncMail ? await getDictionary(locale) : null;
	const workspace = await fetchWorkspace();
	const theme = ThemeNameSchema.catch("indigo").parse(workspace?.theme);

	return (
		<SidebarProvider
			style={{ "--sidebar-width": "250px" } as React.CSSProperties}
			className="sidebar-animation"
		>
			<WorkspaceThemeSync theme={theme} />

			{!canSyncMail && (
				<div
					role="alert"
					className="fixed bottom-12 left-16 z-50 w-[calc(100vw-2rem)] max-w-md rounded-xl border border-amber-500/30 bg-amber-50 p-4 text-sm text-amber-950 shadow-lg dark:bg-amber-950 dark:text-amber-100"
				>
					<div className="font-semibold">{dict?.mailbox.syncPaused}</div>
					<p className="mt-1">
						{dict?.mailbox.syncPausedDescription.replace(
							"{reason}",
							String(reason ?? ""),
						)}
					</p>
				</div>
			)}

			{children}
		</SidebarProvider>
	);
}

export default function DashboardLayout({
	children,
	params,
}: {
	children: React.ReactNode;
	params: Promise<{ locale: Locale }>;
}) {
	return (
		<Suspense fallback={<Loading />}>
			<WorkspaceDashboard params={params}>{children}</WorkspaceDashboard>
		</Suspense>
	);
}
