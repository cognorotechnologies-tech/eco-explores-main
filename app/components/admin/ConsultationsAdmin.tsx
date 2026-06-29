'use client';

import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useToast } from './Toast';

type ConsultationStatus = 'requested' | 'confirmed' | 'completed' | 'cancelled';

type ConsultationBooking = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  dream_trip: string | null;
  status: ConsultationStatus;
  calcom_booking_id: string | null;
  preferred_time: string | null;
  created_at: string;
};

const statuses: ConsultationStatus[] = ['requested', 'confirmed', 'completed', 'cancelled'];

const statusColors: Record<ConsultationStatus, string> = {
  requested: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-teal-100 text-teal-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
};

export function ConsultationsAdmin() {
  const [bookings, setBookings] = useState<ConsultationBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    fetch('/api/admin/consultations')
      .then((res) => res.json())
      .then(({ data }) => setBookings(data ?? []))
      .catch(() => toast.error('Failed to load consultations'))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function updateStatus(id: string, status: ConsultationStatus) {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status } : b))
    );

    try {
      const res = await fetch('/api/admin/consultations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });

      if (!res.ok) throw new Error();
      toast.success('Status updated');
    } catch {
      toast.error('Failed to update status');
    }
  }

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="eyebrow">Consultations</span>
          <h1 className="mt-2 font-display text-display-sm text-forest">
            Consultation Bookings
          </h1>
          <p className="mt-2 text-sm text-trail">
            {loading ? 'Loading...' : `${bookings.length} total booking${bookings.length !== 1 ? 's' : ''}`}
          </p>
        </div>
      </div>

      <div className="mt-8 overflow-hidden rounded-card border border-forest/10 bg-white">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-cream font-mono text-[10px] uppercase tracking-[0.14em] text-trail">
            <tr>
              <th className="p-4">Name</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Dream Trip</th>
              <th>Status</th>
              <th>Requested At</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.id} className="border-t border-forest/10">
                <td className="p-4 font-bold text-forest">{booking.full_name}</td>
                <td>{booking.phone}</td>
                <td className="text-trail">{booking.email ?? '—'}</td>
                <td className="max-w-48 truncate" title={booking.dream_trip ?? undefined}>
                  {booking.dream_trip ?? '—'}
                </td>
                <td>
                  <select
                    className="field min-w-32"
                    value={booking.status}
                    onChange={(e) => updateStatus(booking.id, e.target.value as ConsultationStatus)}
                  >
                    {statuses.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="whitespace-nowrap text-trail">
                  {new Date(booking.created_at).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </td>
                <td>
                  {booking.phone && (
                    <a
                      className="inline-flex items-center gap-2 text-teal"
                      href={`https://wa.me/${booking.phone.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle size={16} /> WhatsApp
                    </a>
                  )}
                </td>
              </tr>
            ))}
            {!loading && bookings.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-trail">
                  No consultation bookings yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
