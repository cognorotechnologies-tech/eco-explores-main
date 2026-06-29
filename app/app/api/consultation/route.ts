import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * POST /api/consultation
 *
 * Handles two types of requests:
 * 1. Direct form submissions from the ConsultationForm (fallback when Cal.com is unavailable)
 *    Body: { name, phone, email?, dreamTrip? }
 *
 * 2. Cal.com webhook callbacks (BOOKING_CREATED event)
 *    Body: { triggerEvent, payload: { ... } }
 *
 * Inserts a record into the `consultation_bookings` table and returns the created record.
 * Uses the admin (service role) client to bypass RLS since this is a public-facing endpoint.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Determine if this is a Cal.com webhook or a direct form submission
    const isCalcomWebhook = body.triggerEvent && body.payload;

    let bookingData: {
      full_name: string;
      phone: string;
      email: string | null;
      calcom_booking_id: string | null;
      preferred_time: string | null;
      dream_trip: string | null;
      status: string;
    };

    if (isCalcomWebhook) {
      // Cal.com webhook payload structure
      const { payload } = body;
      const attendee = payload.attendees?.[0] ?? {};

      bookingData = {
        full_name: attendee.name || payload.title || 'Unknown',
        phone: attendee.phone || payload.responses?.phone?.value || '',
        email: attendee.email || null,
        calcom_booking_id: String(payload.bookingId ?? payload.uid ?? ''),
        preferred_time: payload.startTime || null,
        dream_trip: payload.responses?.notes?.value || payload.description || null,
        status: 'confirmed',
      };
    } else {
      // Direct form submission
      bookingData = {
        full_name: body.name || body.fullName || '',
        phone: body.phone || '',
        email: body.email || null,
        calcom_booking_id: body.calcomBookingId || null,
        preferred_time: body.scheduledTime || body.preferredTime || null,
        dream_trip: body.dreamTrip || body.dream || null,
        status: body.calcomBookingId ? 'confirmed' : 'requested',
      };
    }

    // Validate required fields
    if (!bookingData.full_name.trim()) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      );
    }

    if (!bookingData.phone.trim() && !bookingData.email) {
      return NextResponse.json(
        { error: 'Phone or email is required' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('consultation_bookings')
      .insert(bookingData)
      .select()
      .single();

    if (error) {
      console.error('POST /api/consultation insert error:', error.code, error.message);
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    console.error('POST /api/consultation exception:', err);
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400 }
    );
  }
}
