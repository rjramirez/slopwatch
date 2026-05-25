import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { clearToken } from '../lib/auth';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const router = useRouter();

  function handleLogout() {
    clearToken();
    router.push('/auth/login');
  }

  const navItems = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/repositories', label: 'Repositories' },
    { href: '/analytics/trends', label: 'Trends' },
    { href: '/analytics/leaderboard', label: 'Leaderboard' },
    { href: '/analytics/slop-detection', label: 'Slop Detection' },
  ];

  return (
    <div className="min-h-screen bg-slate-900">
      <nav className="bg-slate-800 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <Link href="/dashboard" className="text-white font-bold text-lg">
                SlopWatch
              </Link>
              <div className="flex gap-4">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`text-sm font-medium transition-colors ${
                      router.pathname.startsWith(item.href)
                        ? 'text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-white text-sm transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</main>
    </div>
  );
}
