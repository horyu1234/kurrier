"use client";
import React, { use, useEffect, useState } from "react";
import { Pagination } from "@mantine/core";
import { useParams, usePathname, useRouter } from "next/navigation";
import { PAGE_SIZE } from "@common/mail-client";
import { FetchMailboxResult } from "@/lib/actions/mailbox";

function MailPagination({
	// count,
	// mailboxSlug,
	workspacePublicId,
	identityPublicId,
	fetchMailboxPromise,
	page,
}: {
	// count: number;
	// mailboxSlug: string | null;
	workspacePublicId: string;
	identityPublicId: string;
	fetchMailboxPromise: Promise<FetchMailboxResult>;
	page?: number;
}) {
	const { count, activeMailbox } = use(fetchMailboxPromise);
	const mailboxSlug = activeMailbox?.slug || null;
	const [activePage, setPage] = useState(page || 1);
	const router = useRouter();
	const pathname = usePathname();
	const params = useParams();

	const updatePageNumber = async (number: number) => {
		if (number < 1) return;
		if (Number(number) === 1) {
			router.push(
				`/w/${workspacePublicId}/dashboard/mail/${identityPublicId}/${mailboxSlug}`,
			);
			return;
		}
		router.push(
			`/w/${workspacePublicId}/dashboard/mail/${identityPublicId}/${mailboxSlug}?page=${number}`,
		);
		setPage(number);
	};

	// Keep the current page reachable even when deletions left it past the
	// end, so there is always a way back.
	const totalPages = Math.max(Math.ceil(count / PAGE_SIZE), activePage);

	if (totalPages <= 1) {
		return null;
	}

	return (
		<div className={params?.threadId ? "hidden" : "flex justify-center"}>
			<Pagination
				value={activePage}
				onChange={updatePageNumber}
				total={totalPages}
			/>
		</div>
	);
}

export default MailPagination;
