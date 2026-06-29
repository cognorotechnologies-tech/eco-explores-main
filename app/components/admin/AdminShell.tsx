'use client';
import Link from 'next/link';
import { BarChart3, BookOpen, Calendar, FileText, ImageIcon, MessageSquare, Settings, Users, WalletCards } from 'lucide-react';
import { LogoutButton } from './LogoutButton';
import { ToastProvider } from './Toast';
import { ConfirmProvider } from './ConfirmDialog';
import type { AdminRole } from '@/lib/types';
import { RESTRICTED_ROUTES } from '@/lib/auth/role-guard';

const links: [string, string, typeof BarChart3][] = [
  ['Dashboard', '/admin', BarChart3],
  ['Quotes', '/admin/quotes', MessageSquare],
  ['Packages', '/admin/packages', WalletCards],
  ['Media', '/admin/media', ImageIcon],
  ['Settings', '/admin/settings', Settings],
  ['Team', '/admin/team', Users],
  ['Contacts', '/admin/contacts', BookOpen],
  ['Consultations', '/admin/consultations', Calendar],
  ['Blog', '/admin/blog', FileText]
];

interface AdminShellProps {
  children: React.ReactNode;
  role?: AdminRole;
}

export function AdminShell({ children, role }: AdminShellProps) {
  const visibleLinks = role === 'employee'
    ? links.filter(([, href]) => !RESTRICTED_ROUTES.includes(href))
    : links;
  return (
    <ToastProvider>
      <ConfirmProvider>
        <div className="min-h-screen bg-mist text-deep">
          <aside className="fixed bottom-0 left-0 top-0 hidden w-72 border-r border-forest/10 bg-deep p-6 text-white lg:flex lg:flex-col">
            <Link href="/" className="font-display text-3xl">Eco <span className="text-teal-light">Explores</span></Link>
            <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-white/38">Admin MVP</div>
            <nav className="mt-10 grid gap-2">
              {visibleLinks.map(([label, href, Icon]) => (
                <Link key={href} href={href} className="flex items-center gap-3 rounded-card px-4 py-3 text-sm text-white/68 hover:bg-white/8 hover:text-white">
                  <Icon size={18} />
                  {label}
                </Link>
              ))}
            </nav>
            {/* Session expiry is configured to 7 days of inactivity via Supabase project dashboard (Auth > Settings > JWT expiry) */}
            <div className="mt-auto border-t border-white/10 pt-4">
              <LogoutButton />
            </div>
          </aside>
          <main className="lg:pl-72">
            <div className="border-b border-forest/10 bg-white px-6 py-4 lg:hidden">
              <div className="flex items-center justify-between">
                <div className="font-display text-2xl text-forest">EcoExplores Admin</div>
                <LogoutButton />
              </div>
              <nav className="mt-3 flex gap-3 overflow-x-auto whitespace-nowrap text-sm scrollbar-thin" aria-label="Admin navigation">
                {visibleLinks.map(([label, href]) => (
                  <Link key={href} href={href} className="shrink-0 rounded-btn px-3 py-1.5 text-deep/70 hover:bg-forest/5 hover:text-deep transition-colors">
                    {label}
                  </Link>
                ))}
              </nav>
            </div>
            <div className="p-6 lg:p-10">{children}</div>
          </main>
        </div>
      </ConfirmProvider>
    </ToastProvider>
  );
}
