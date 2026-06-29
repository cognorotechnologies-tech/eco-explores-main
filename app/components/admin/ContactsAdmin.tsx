'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import type { Contact } from '@/lib/types';
import { ContactImporter } from './ContactImporter';

export function ContactsAdmin() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [source, setSource] = useState('Loading...');

  useEffect(() => {
    apiClient.contacts().then((items) => {
      setContacts(items);
      setSource('Supabase when configured, local fallback otherwise');
    });
  }, []);

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="eyebrow">Contact database</span>
          <h1 className="mt-2 font-display text-display-sm text-forest">Campaign audience</h1>
          <p className="mt-2 text-sm text-trail">{source}</p>
        </div>
        <ContactImporter />
      </div>
      <div className="card mt-8 overflow-hidden">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-cream font-mono text-[10px] uppercase tracking-[0.14em] text-trail"><tr><th className="p-4">Name</th><th>Phone</th><th>Profession</th><th>City</th><th>Tags</th><th>Booked</th></tr></thead>
          <tbody>
            {contacts.map((contact) => (
              <tr key={contact.id} className="border-t border-forest/10">
                <td className="p-4 font-bold">{contact.name}</td>
                <td>{contact.phone}</td>
                <td>{contact.profession}</td>
                <td>{contact.city}</td>
                <td>{contact.tags.join(', ')}</td>
                <td>{contact.hasBooked ? 'Yes' : 'No'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
