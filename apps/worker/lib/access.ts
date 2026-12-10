import { db, identities } from "@db";
import { eq } from "drizzle-orm";
import { DISTRIBUTION_ACCESS } from "@distribution";

export async function canSyncIdentity(identityId: string): Promise<boolean> {
	const [identity] = await db
		.select({
			workspaceId: identities.workspaceId,
			kind: identities.kind,
			metaData: identities.metaData,
		})
		.from(identities)
		.where(eq(identities.id, identityId))
		.limit(1);

	if (!identity) {
		return false;
	}

	// Domains and send-only addresses that reuse an SMTP account's credentials
	// have no mailbox of their own; the account's identity already syncs it.
	if (identity.kind !== "email" || identity.metaData?.sendOnly) {
		return false;
	}

	const access = await DISTRIBUTION_ACCESS.workspace(identity.workspaceId);

	return access.canSyncMail;
}
