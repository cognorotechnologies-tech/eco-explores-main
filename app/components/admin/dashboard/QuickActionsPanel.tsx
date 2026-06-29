import Link from 'next/link';
import { MessageCircle, Package, FileText } from 'lucide-react';

export interface QuickActionsPanelProps {
  latestNewQuote: { fullName: string; phone: string } | null;
}

export function QuickActionsPanel({ latestNewQuote }: QuickActionsPanelProps) {
  const whatsappMessage = latestNewQuote
    ? encodeURIComponent(
        `Hi ${latestNewQuote.fullName}, this is EcoExplores. Thank you for your interest in our Himalayan tours! How can we help you plan your trip?`
      )
    : '';

  const whatsappHref = latestNewQuote
    ? `https://wa.me/${latestNewQuote.phone.replace(/\D/g, '')}?text=${whatsappMessage}`
    : undefined;

  return (
    <div className="card p-6">
      <h3 className="font-display text-xl text-forest">Quick Actions</h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {/* WhatsApp Latest Lead */}
        {latestNewQuote ? (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-card bg-green-50 px-4 py-3 text-sm font-medium text-green-800 transition-colors hover:bg-green-100"
          >
            <MessageCircle size={18} className="text-green-600" />
            WhatsApp Latest Lead
          </a>
        ) : (
          <span className="flex items-center gap-3 rounded-card bg-gray-100 px-4 py-3 text-sm font-medium text-gray-400 cursor-not-allowed">
            <MessageCircle size={18} className="text-gray-300" />
            No pending quotes
          </span>
        )}

        {/* New Package */}
        <Link
          href="/admin/packages"
          className="flex items-center gap-3 rounded-card bg-teal/5 px-4 py-3 text-sm font-medium text-deep transition-colors hover:bg-teal/10"
        >
          <Package size={18} className="text-teal" />
          New Package
        </Link>

        {/* New Blog Post */}
        <Link
          href="/admin/blog/new"
          className="flex items-center gap-3 rounded-card bg-teal/5 px-4 py-3 text-sm font-medium text-deep transition-colors hover:bg-teal/10"
        >
          <FileText size={18} className="text-teal" />
          New Blog Post
        </Link>
      </div>
    </div>
  );
}
