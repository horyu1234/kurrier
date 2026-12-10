import { DISTRIBUTION_CONFIG } from "@distribution/config";
import { getPublicEnv } from "@schema";
import Link from "next/link";
import { cookies } from "next/headers";
import { connection } from "next/server";
import * as React from "react";
import KurrierLogo from "@/components/common/kurrier-logo";
import { LanguageSwitcher } from "@/components/common/language-switcher";
import { getDictionary } from "@/lib/dictionaries";
import { hasLocale, type Locale } from "@/lib/locale";

export async function RootPage({
	locale: routeLocale,
}: {
	locale?: string;
} = {}) {
	// Read DISABLE_SIGNUP at request time, not when the page is prerendered.
	await connection();
	const { DISABLE_SIGNUP } = getPublicEnv();
	const cookieStore = await cookies();
	const cookieLocale = cookieStore.get("locale")?.value;
	// `/[locale]` passes the route locale; `/` falls back to the cookie.
	const locale: Locale =
		routeLocale && hasLocale(routeLocale)
			? routeLocale
			: cookieLocale && hasLocale(cookieLocale)
				? cookieLocale
				: DISTRIBUTION_CONFIG.defaultLocale;
	const dict = await getDictionary(locale);

	return (
		<div className="bg-muted flex min-h-svh items-center justify-center p-6">
			<div className="w-full max-w-sm">
				<div className="relative flex flex-col items-center rounded-xl border bg-background p-8 shadow-sm">
					<div className="absolute top-3 right-3">
						<LanguageSwitcher locale={locale} />
					</div>

					<div className="mb-6 flex items-center gap-3">
						<KurrierLogo size={52} />
						<span className="text-3xl font-semibold tracking-tight">
							Kurrier
						</span>
					</div>

					<div className="mb-8 text-center">
						<h1 className="text-xl font-semibold">
							{dict.auth.welcomeToKurrier}
						</h1>

						<p className="text-muted-foreground mt-2 text-sm">
							{dict.auth.rootTagline}
						</p>
					</div>

					<div className="flex w-full flex-col gap-3">
						<Link
							href={`/${locale}/auth/login`}
							className="bg-primary text-primary-foreground hover:bg-primary/90 flex h-10 items-center justify-center rounded-md px-4 text-sm font-medium transition-colors"
						>
							{dict.auth.logIn}
						</Link>

						{!DISABLE_SIGNUP && (
							<Link
								href={`/${locale}/auth/signup`}
								className="hover:bg-accent hover:text-accent-foreground flex h-10 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium transition-colors"
							>
								{dict.auth.createAccount}
							</Link>
						)}
					</div>
				</div>

				<p className="text-muted-foreground mt-6 text-center text-xs">
					{dict.auth.rootFooter}
				</p>
			</div>
		</div>
	);
}
