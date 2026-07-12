"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "@/lib/auth";
import { logoutRequest } from "@/lib/auth-api";

interface Props {
  subtitle?: string | null;
  right?: React.ReactNode;
}

export default function AppHeader({ subtitle, right }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  async function handleSignOut() {
    await logoutRequest().catch(() => {});
    signOut();
    router.replace("/login");
  }

  function linkClass(href: string) {
    const active = pathname === href || pathname === href.replace(/\/$/, "");
    return `text-sm ${
      active
        ? "font-semibold text-brand-navy"
        : "text-gray-600 hover:text-gray-900"
    }`;
  }

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4 no-print">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div>
          <Link href="/" className="text-lg font-bold text-brand-navy">
            Prelegal
          </Link>
          {subtitle && (
            <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
          )}
        </div>

        <nav className="flex items-center gap-6">
          <Link href="/" className={linkClass("/")}>
            Create
          </Link>
          <Link href="/documents/" className={linkClass("/documents/")}>
            My Documents
          </Link>
          {right}
          <button
            type="button"
            onClick={handleSignOut}
            className="text-sm text-gray-600 hover:text-gray-900 underline"
          >
            Sign out
          </button>
        </nav>
      </div>
    </header>
  );
}
