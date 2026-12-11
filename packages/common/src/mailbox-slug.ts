import slugify from "@sindresorhus/slugify";

/** FNV-1a 32-bit as 8 hex chars. Pure JS, so it is safe in any bundle. */
function shortHash(input: string) {
	let hash = 0x811c9dc5;

	for (let i = 0; i < input.length; i++) {
		hash ^= input.charCodeAt(i);
		hash = Math.imul(hash, 0x01000193);
	}

	return (hash >>> 0).toString(16).padStart(8, "0");
}

/**
 * Picks a URL slug for a mailbox folder that is unique within its identity.
 *
 * `source` is what identifies the folder (its IMAP path, or its name for
 * local folders). For ordinary names the result is exactly
 * `slugify(source.toLowerCase())`, so existing slugs and URLs are unchanged.
 *
 * slugify drops characters it can't transliterate, so Korean, Japanese or
 * Chinese names collapse to "" ("업무") or to a sibling's slug ("INBOX/업무"
 * becomes "inbox"). Those, and any other clash with `taken`, get a stable
 * hash of `source` appended instead of hitting the per-identity unique index.
 */
export function pickMailboxSlug(
	source: string,
	taken: ReadonlySet<string>,
): string {
	const base = slugify(source.toLowerCase());

	if (base && !taken.has(base)) {
		return base;
	}

	const hashed = `${base || "folder"}-${shortHash(source)}`;
	let candidate = hashed;

	for (let i = 2; taken.has(candidate); i++) {
		candidate = `${hashed}-${i}`;
	}

	return candidate;
}
