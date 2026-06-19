import Link from "next/link";

import { signOut } from "@/app/actions/auth";
import { isAdminUser } from "@/lib/auth/admin";
import { getCurrentProfile } from "@/lib/auth/session";
import { getUnreadCount } from "@/lib/messages/queries";

const navItems = [
  { href: "/explore", label: "Explore" },
  { href: "/board", label: "Board" },
  { href: "/waffles", label: "Waffles" },
  { href: "/auctions", label: "Auctions" },
  { href: "/sales", label: "Sales" },
];

export async function SiteHeader() {
  const { user, profile, configured } = await getCurrentProfile();
  const isAdmin =
    user && (await isAdminUser(user.id, user.email));
  const unreadCount = user ? await getUnreadCount(user.id) : 0;

  return (
    <header className="border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-4">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-stone-900"
        >
          FB Collector
        </Link>
        <nav className="hidden items-center gap-5 text-sm text-stone-600 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="transition-colors hover:text-stone-900"
            >
              {item.label}
            </Link>
          ))}
          {user ? (
            <Link
              href="/messages"
              className="relative transition-colors hover:text-stone-900"
            >
              Messages
              {unreadCount > 0 ? (
                <span className="absolute -right-3 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-stone-900 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              ) : null}
            </Link>
          ) : null}
        </nav>
        <div className="flex items-center gap-3 text-sm">
          {!configured ? (
            <span className="text-amber-700">Setup required</span>
          ) : isAdmin ? (
            <>
              <Link
                href="/admin/verifications"
                className="hidden rounded-full px-3 py-1.5 text-stone-600 transition-colors hover:text-stone-900 sm:inline"
              >
                Members
              </Link>
              <Link
                href="/admin/posts"
                className="hidden rounded-full px-3 py-1.5 text-stone-600 transition-colors hover:text-stone-900 sm:inline"
              >
                Posts
              </Link>
              <Link
                href="/admin/listings"
                className="hidden rounded-full px-3 py-1.5 text-stone-600 transition-colors hover:text-stone-900 sm:inline"
              >
                Listings
              </Link>
              <Link
                href="/admin/donations"
                className="hidden rounded-full px-3 py-1.5 text-stone-600 transition-colors hover:text-stone-900 sm:inline"
              >
                Donations
              </Link>
            </>
          ) : null}
          {user && profile ? (
            <>
              <Link
                href={`/profile/${profile.username}`}
                className="hidden rounded-full px-3 py-1.5 text-stone-600 transition-colors hover:text-stone-900 sm:inline"
              >
                @{profile.username}
              </Link>
              <form action={signOut}>
                <button
                  type="submit"
                  className="rounded-full px-3 py-1.5 text-stone-600 transition-colors hover:text-stone-900"
                >
                  Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-full px-3 py-1.5 text-stone-600 transition-colors hover:text-stone-900"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-full bg-stone-900 px-4 py-1.5 font-medium text-white transition-colors hover:bg-stone-700"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
