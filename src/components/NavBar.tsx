"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc";

export function NavBar() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const { data: user } = trpc.auth.me.useQuery();
  const { data: unreadCount } = trpc.notifications.unreadCount.useQuery(undefined, {
    enabled: !!user,
    refetchInterval: 30000,
  });
  const { data: profile } = trpc.members.profile.useQuery(undefined, {
    enabled: !!user,
    retry: false,
  });
  const ms = profile?.membership;
  const showCredits =
    ms && ms.status === "active" && ms.endDate >= new Date().toISOString().slice(0, 10);

  const logout = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      await utils.invalidate();
      router.push("/login");
    },
  });

  return (
    <header className="border-b" style={{ borderColor: "var(--border)" }}>
      <nav className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-4">
        <Link href="/" className="font-semibold tracking-tight">
          FlexFit<span style={{ color: "var(--accent)" }}>.</span>
        </Link>

        <Link href="/schedule" className="text-sm muted hover:text-white">
          Schedule
        </Link>

        {user && (
          <>
            <Link href="/dashboard" className="text-sm muted hover:text-white">
              My bookings
            </Link>
            <Link href="/waitlist" className="text-sm muted hover:text-white">
              Waitlist
            </Link>
          </>
        )}

        {user?.role === "trainer" && (
          <Link href="/trainer/schedule" className="text-sm muted hover:text-white">
            My schedule
          </Link>
        )}

        {user?.role === "admin" && (
          <>
            <Link href="/admin" className="text-sm muted hover:text-white">
              Admin
            </Link>
            <Link href="/admin/attendance" className="text-sm muted hover:text-white">
              Attendance
            </Link>
          </>
        )}

        {(user?.role === "admin" || user?.role === "trainer") && (
          <Link href="/kiosk" className="text-sm muted hover:text-white">
            Kiosk
          </Link>
        )}

        <div className="ml-auto flex items-center gap-3">
          {user && (
            <Link href="/notifications" className="relative">
              <span className="text-sm">🔔</span>
              {unreadCount && unreadCount > 0 && (
                <span
                  className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full text-xs font-semibold"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Link>
          )}
          {user ? (
            <>
              {showCredits && (
                <span className="text-sm" data-testid="nav-credits">
                  {ms.creditsRemaining >= 999 ? "Unlimited" : `${ms.creditsRemaining} credit${ms.creditsRemaining === 1 ? "" : "s"}`}
                </span>
              )}
              <span className="text-sm muted">{user.name}</span>
              <button
                className="btn"
                onClick={() => logout.mutate()}
                disabled={logout.isPending}
              >
                Sign out
              </button>
            </>
          ) : (
            <Link href="/login" className="btn">
              Sign in
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
