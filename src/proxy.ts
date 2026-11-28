import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, hasLocale, localizePath, stripLocale } from "@/lib/i18n";
import { solutionHref, technologyHref } from "@/lib/site-nav";

// Each language has its own URLs, so search engines can index both: the
// default language at the root (/features), the others under their prefix
// (/vi/features). There is no redirect by cookie, browser language or IP;
// visitors switch with the language selector.

// Paths that moved, so old links and any index that already crawled them keep
// working: the technology pages used to sit under /technology/ and two of the
// solution pages had singular slugs. Strip the language prefix before looking
// up, and add the prefix back when redirecting.
const movedPaths: Record<string, string> = {
  "/technology/docker-manager": technologyHref.dockerManager,
  "/technology/pm2-gui": technologyHref.pm2Gui,
  "/technology/systemd-gui": technologyHref.systemdGui,
  "/technology/ssh-client-for-mac": technologyHref.sshClient,
  "/solutions/agency": solutionHref.agency,
  "/solutions/indie-developer": solutionHref.indie,
};

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const [, first = ""] = pathname.split("/");

  // A page that changed address: permanent, keeping the visitor's language.
  const moved = movedPaths[stripLocale(pathname)];
  if (moved) {
    const url = request.nextUrl.clone();
    url.pathname = localizePath(hasLocale(first) ? first : defaultLocale, moved);
    return NextResponse.redirect(url, 308);
  }

  // /en/... duplicates the root pages: send it to the canonical URL.
  if (first === defaultLocale) {
    const url = request.nextUrl.clone();
    url.pathname = stripLocale(pathname);
    return NextResponse.redirect(url, 308);
  }

  // /vi/... maps straight onto the [lang] segment.
  if (hasLocale(first)) return NextResponse.next();

  // Unprefixed paths are the default language, served from /en/... internally.
  const url = request.nextUrl.clone();
  url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Skip Next internals, API routes and any path with a file extension.
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
