import { db, workspaceMembers, workspaces } from "@db";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import { getWorkspaceRedirectUrl, isSignedIn } from "@/lib/actions/auth";
import { updateWorkSpaceContext } from "@/lib/actions/workspace";

/**
 * Re-creates the workspace-context cookies (workspaceId, workspacePublicId,
 * workspaceRole) for a signed-in user who lost them, then sends the user back
 * to where they were going. The proxy redirects here when a /w/... page is
 * requested with a session cookie but no workspaceId cookie, e.g. after a
 * mobile browser dropped its session cookies while the 30-day login survived.
 */
export async function GET(request: NextRequest) {
	// Behind a reverse proxy request.url carries the server's own host.
	const baseUrl = process.env.WEB_URL || request.url;
	const wPublicId = request.nextUrl.searchParams.get("wPublicId");
	const next = safeNext(request.nextUrl.searchParams.get("next"));

	const user = await isSignedIn();

	if (!user) {
		return NextResponse.redirect(new URL("/auth/login", baseUrl));
	}

	if (wPublicId) {
		const [workspace] = await db
			.select({ id: workspaces.id, publicId: workspaces.publicId })
			.from(workspaces)
			.innerJoin(
				workspaceMembers,
				eq(workspaceMembers.workspaceId, workspaces.id),
			)
			.where(
				and(
					eq(workspaces.publicId, wPublicId),
					eq(workspaceMembers.userId, user.id),
				),
			)
			.limit(1);

		if (workspace) {
			await updateWorkSpaceContext(workspace.publicId, workspace.id, user);
			return NextResponse.redirect(new URL(next ?? "/", baseUrl));
		}
	}

	// No access to the requested workspace: fall back to the user's own one,
	// which also sets the workspace cookies.
	const target = await getWorkspaceRedirectUrl(user);

	if (target === "/auth/login") {
		// No workspace to restore. Drop the session too, or the login page
		// would send the user straight back to the dashboard in a loop.
		(await cookies()).delete("session");
	}

	return NextResponse.redirect(new URL(target, baseUrl));
}

/** Only same-origin relative paths, so this can't become an open redirect. */
function safeNext(next: string | null) {
	if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
	if (next.startsWith("/\\")) return null;
	return next;
}
