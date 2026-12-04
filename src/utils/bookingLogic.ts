/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  Appointment,
  Department,
  Doctor,
  DoctorStatus,
  EmailNotification,
  SlotStatus,
  TimeSlot,
} from '../types/hospital.ts';

/**
 * Computes slot status based on capacity, current bookings, and doctor availability.
 */
export function calculateSlotStatus(
  maxCapacity: number,
  bookedCount: number,
  doctorStatus: DoctorStatus
): SlotStatus {
  if (doctorStatus === 'off-duty' || doctorStatus === 'in-surgery') {
    return 'blocked';
  }
  if (bookedCount >= maxCapacity) {
    return 'full';
  }
  const remaining = maxCapacity - bookedCount;
  if (remaining <= 1) {
    return 'filling-fast';
  }
  return 'available';
}

/**
 * Generates an official OPD Booking Reference (e.g., PULSE-CARD-1048-A)
 */
export function generateBookingReference(deptCode: string, tokenNumber: number): string {
  const cleanCode = (deptCode || 'GEN').toUpperCase().slice(0, 4);
  const tokenPadded = String(tokenNumber).padStart(3, '0');
  const randomSuffix = Math.floor(100 + Math.random() * 900);
  return `PULSE-${cleanCode}-${tokenPadded}-${randomSuffix}`;
}

/**
 * Generates a Unique Health Identifier (UHID) for medical record persistence.
 */
export function generateUHID(seed: number = 1000): string {
  const currentYear = new Date().getFullYear();
  const sequence = String(Math.floor(seed + Math.random() * 8999));
  return `UHID-${currentYear}-${sequence}`;
}

/**
 * Calculates real-time estimated wait time based on the active queue and doctor rate.
 */
export function calculateEstimatedWaitTime(
  currentlyServingToken: number,
  patientToken: number,
  avgMinsPerPatient: number = 10
): { waitMins: number; tokensAhead: number } {
  if (patientToken <= currentlyServingToken) {
    return { waitMins: 0, tokensAhead: 0 };
  }
  const tokensAhead = patientToken - currentlyServingToken;
  const waitMins = tokensAhead * avgMinsPerPatient;
  return { waitMins, tokensAhead };
}

/**
 * Advances the hospital queue to the next waiting patient token.
 */
export function advanceQueue(
  currentlyServing: number,
  waitingTokens: number[]
): { newServingToken: number; remainingWaitingTokens: number[] } {
  if (!waitingTokens || waitingTokens.length === 0) {
    return {
      newServingToken: currentlyServing,
      remainingWaitingTokens: [],
    };
  }

  // Next token is the smallest waiting token that is strictly greater than currentlyServing
  const sorted = [...waitingTokens].sort((a, b) => a - b);
  const nextToken = sorted.find((t) => t > currentlyServing);

  if (nextToken === undefined) {
    // If all existing tokens are <= currentlyServing, increment or take head
    const nextVal = currentlyServing + 1;
    return {
      newServingToken: nextVal,
      remainingWaitingTokens: [],
    };
  }

  const remaining = sorted.filter((t) => t !== nextToken);
  return {
    newServingToken: nextToken,
    remainingWaitingTokens: remaining,
  };
}

/**
 * Validates appointment booking inputs with descriptive error messages.
 */
export function validateBookingInput(input: {
  patientName: string;
  patientAge: number | string;
  patientEmail: string;
  patientPhone: string;
  symptoms: string;
  slotId: string;
}): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  if (!input.patientName || input.patientName.trim().length < 2) {
    errors.patientName = 'Patient full name must be at least 2 characters.';
  }

  const ageNum = Number(input.patientAge);
  if (!input.patientAge || isNaN(ageNum) || ageNum <= 0 || ageNum > 125) {
    errors.patientAge = 'Please enter a valid age between 1 and 125.';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!input.patientEmail || !emailRegex.test(input.patientEmail.trim())) {
    errors.patientEmail = 'A valid email address is required for automated confirmation dispatch.';
  }

  const phoneClean = (input.patientPhone || '').replace(/\D/g, '');
  if (phoneClean.length < 10) {
    errors.patientPhone = 'Phone number must be at least 10 digits.';
  }

  if (!input.symptoms || input.symptoms.trim().length < 4) {
    errors.symptoms = 'Please describe the symptoms or reason for visit (minimum 4 characters).';
  }

  if (!input.slotId) {
    errors.slotId = 'Please select a valid consultation time slot.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface ConfirmationEmailOptions {
  verificationUrl?: string;
  senderEmail?: string;
  status?: 'delivered' | 'queued' | 'failed';
  deliveryMode?: 'gmail-api' | 'local-preview';
}

export function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Builds the automated transactional email object for patient confirmation.
 */
export function generateAutomatedConfirmationEmail(
  appointment: Appointment,
  doctor: Doctor,
  department: Department,
  options?: ConfirmationEmailOptions
): EmailNotification {
  const messageId = `<opd-${appointment.bookingRef.toLowerCase()}-${Date.now()}@mail.medipulse-hospital.org>`;
  const subject = `Confirmed: OPD Token #${appointment.tokenNumber} with Dr. ${doctor.name} [Ref: ${appointment.bookingRef}]`;
  const preview = `Your consultation is booked for ${appointment.date} at ${appointment.slotTime}. Room: ${doctor.roomNumber}, Wing: ${department.floorWing}. Token #${appointment.tokenNumber}.`;
  const safePatientName = escapeHtml(appointment.patientName);
  const safeSymptoms = escapeHtml(appointment.symptoms);
  const verificationUrl = options?.verificationUrl;
  const senderDisplay = options?.senderEmail
    ? `"MediPulse OPD via ${options.senderEmail}" <${options.senderEmail}>`
    : '"MediPulse OPD Automated Mailer" <appointments@medipulse-hospital.org>';
  const deliveryStatus = options?.status || 'delivered';
  const deliveryMode = options?.deliveryMode || 'local-preview';

  const verificationSectionHtml = verificationUrl
    ? `
      <div style="text-align: center; margin: 18px 0;">
        <a href="${escapeHtml(verificationUrl)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: #0284c7; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 13px; padding: 11px 20px; border-radius: 8px;">
          Verify Digital OPD Pass Online
        </a>
        <p style="font-size: 11px; color: #64748b; margin: 8px 0 0 0;">
          Present Booking Ref <strong>${escapeHtml(appointment.bookingRef)}</strong> or scan your slip QR at OPD Reception.
        </p>
      </div>
    `
    : '';

  const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(subject)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background-color: #f1f5f9; color: #1e293b; }
    .email-container { max-width: 600px; margin: 24px auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
    .header { background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color: #ffffff; padding: 28px 24px; text-align: center; }
    .header h1 { margin: 0 0 6px 0; font-size: 22px; font-weight: 700; letter-spacing: -0.5px; }
    .header p { margin: 0; font-size: 13px; opacity: 0.9; }
    .token-card { background: #f0fdf4; border: 2px dashed #22c55e; border-radius: 8px; padding: 18px; margin: 24px; text-align: center; }
    .token-label { font-size: 11px; text-transform: uppercase; font-weight: 700; color: #15803d; letter-spacing: 1px; }
    .token-val { font-size: 44px; font-weight: 900; color: #15803d; margin: 4px 0; line-height: 1; }
    .token-ref { font-size: 12px; color: #475569; font-family: monospace; }
    .content { padding: 0 24px 24px 24px; }
    .details-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    .details-table td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
    .details-table td.label { color: #64748b; font-weight: 500; width: 38%; }
    .details-table td.val { color: #0f172a; font-weight: 600; }
    .guidelines { background: #f8fafc; border-left: 4px solid #0284c7; padding: 14px; border-radius: 4px; font-size: 13px; color: #334155; margin-bottom: 20px; line-height: 1.5; }
    .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 24px; text-align: center; font-size: 12px; color: #64748b; }
    .badge { display: inline-block; padding: 4px 8px; background: #e0f2fe; color: #0369a1; border-radius: 4px; font-weight: 600; font-size: 11px; }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="header">
      <h1>MediPulse Multi-Speciality Hospital</h1>
      <p>Clinical OPD Scheduling & Digital Pass Confirmation</p>
    </div>

    <div class="token-card">
      <div class="token-label">Clinical OPD Token Number</div>
      <div class="token-val">#${appointment.tokenNumber}</div>
      <div class="token-ref">Reference ID: ${escapeHtml(appointment.bookingRef)} | UHID: ${escapeHtml(appointment.uhid)}</div>
    </div>

    <div class="content">
      <p style="font-size: 15px; margin-bottom: 18px;">
        Dear <strong>${safePatientName}</strong>,<br>
        Your consultation request has been successfully registered and confirmed in our hospital management system.
      </p>

      <table class="details-table">
        <tr>
          <td class="label">Consultant Doctor</td>
          <td class="val">Dr. ${escapeHtml(doctor.name)} (${escapeHtml(doctor.qualification)})</td>
        </tr>
        <tr>
          <td class="label">Specialty & Department</td>
          <td class="val">${escapeHtml(department.name)}</td>
        </tr>
        <tr>
          <td class="label">Appointment Date</td>
          <td class="val">${escapeHtml(appointment.date)}</td>
        </tr>
        <tr>
          <td class="label">Scheduled Time Slot</td>
          <td class="val">${escapeHtml(appointment.slotTime)}</td>
        </tr>
        <tr>
          <td class="label">Consultation Mode</td>
          <td class="val"><span class="badge">${appointment.consultationMode === 'video' ? 'Teleconsultation / Video' : 'In-Person OPD Visit'}</span></td>
        </tr>
        <tr>
          <td class="label">Room & Wing Location</td>
          <td class="val">Room ${escapeHtml(doctor.roomNumber)}, ${escapeHtml(department.floorWing)}</td>
        </tr>
        <tr>
          <td class="label">Reported Symptoms</td>
          <td class="val">${safeSymptoms}</td>
        </tr>
        <tr>
          <td class="label">Consultation Fee</td>
          <td class="val">Rs. ${doctor.consultationFee} (To be settled at Reception counter)</td>
        </tr>
      </table>

      ${verificationSectionHtml}

      <div class="guidelines">
        <strong>Important Patient Instructions:</strong><br>
        • Please arrive 15 minutes before your scheduled slot (${escapeHtml(appointment.slotTime)}) for vitals check (BP, SpO2, Pulse).<br>
        • Present this token email or your UHID (${escapeHtml(appointment.uhid)}) at Central OPD Counter 04.<br>
        • Keep any previous medical prescriptions and diagnostic reports handy.<br>
        • Live token queue status can be tracked anytime on the MediPulse Live OPD Board.
      </div>
    </div>

    <div class="footer">
      <p style="margin: 0 0 6px 0;">MediPulse Institute of Medical Sciences & Research | 24/7 Helpline: 1800-PULSE-CARE</p>
      <p style="margin: 0; font-size: 11px; color: #94a3b8;">Dispatched via MediPulse OPD Mailer.</p>
    </div>
  </div>
</body>
</html>
  `.trim();

  const textBody = `
MediPulse Hospital - OPD Confirmation
--------------------------------------------------
Token Number: #${appointment.tokenNumber}
Booking Reference: ${appointment.bookingRef}
UHID: ${appointment.uhid}

Patient: ${appointment.patientName}
Doctor: Dr. ${doctor.name} (${doctor.qualification})
Department: ${department.name}
Date: ${appointment.date}
Slot Time: ${appointment.slotTime}
Room: ${doctor.roomNumber}, ${department.floorWing}
Mode: ${appointment.consultationMode}
Fee: Rs. ${doctor.consultationFee}
${verificationUrl ? `\nVerify OPD Pass Online: ${verificationUrl}\n` : ''}
Please report 15 minutes before your slot time at OPD Reception.
Helpline: 1800-PULSE-CARE
  `.trim();

  return {
    id: `EMAIL-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    appointmentId: appointment.id,
    recipientEmail: appointment.patientEmail,
    recipientName: appointment.patientName,
    subject,
    previewSnippet: preview,
    htmlBody,
    textBody,
    sentAt: new Date().toISOString(),
    status: deliveryStatus,
    deliveryMode,
    senderEmail: options?.senderEmail,
    headers: {
      from: senderDisplay,
      to: `${appointment.patientName} <${appointment.patientEmail}>`,
      subject,
      messageId,
      contentType: 'text/html; charset=UTF-8',
      smtpStatus:
        deliveryStatus === 'delivered'
          ? '250 2.0.0 OK: accepted for delivery'
          : deliveryStatus === 'queued'
          ? 'Pending Gmail Authorization'
          : 'Delivery Failed',
      tlsVersion: 'TLSv1.3 (ECDHE-RSA-AES256-GCM-SHA384)',
    },
  };
}

export interface PeakHourSlotMetric {
  time: string;
  booked: number;
  capacity: number;
  occupancyRate: number;
  isPeak: boolean;
  doctorBreakdown: Record<string, number>;
}

/**
 * Aggregates appointment density across standard time slots for specific doctors or the entire OPD.
 */
export function calculatePeakHourDensity(
  slots: TimeSlot[],
  filterDoctorId: string = 'all',
  filterDate?: string
): PeakHourSlotMetric[] {
  const filtered = slots.filter((s) => {
    const matchesDoc = filterDoctorId === 'all' || s.doctorId === filterDoctorId;
    const matchesDate = !filterDate || s.date === filterDate;
    return matchesDoc && matchesDate;
  });

  const ORDERED_SLOTS = [
    '09:00 AM',
    '09:30 AM',
    '10:00 AM',
    '10:30 AM',
    '11:00 AM',
    '11:30 AM',
    '12:00 PM',
    '12:30 PM',
    '04:00 PM',
    '04:30 PM',
    '05:00 PM',
    '05:30 PM',
    '06:00 PM',
    '06:30 PM',
  ];

  const timeBuckets: Record<
    string,
    { booked: number; capacity: number; doctorBreakdown: Record<string, number> }
  > = {};

  ORDERED_SLOTS.forEach((t) => {
    timeBuckets[t] = { booked: 0, capacity: 0, doctorBreakdown: {} };
  });

  filtered.forEach((slot) => {
    if (!timeBuckets[slot.startTime]) {
      timeBuckets[slot.startTime] = { booked: 0, capacity: 0, doctorBreakdown: {} };
    }
    timeBuckets[slot.startTime].booked += slot.bookedCount;
    timeBuckets[slot.startTime].capacity += slot.maxCapacity;
    timeBuckets[slot.startTime].doctorBreakdown[slot.doctorId] =
      (timeBuckets[slot.startTime].doctorBreakdown[slot.doctorId] || 0) + slot.bookedCount;
  });

  return ORDERED_SLOTS.map((time) => {
    const bucket = timeBuckets[time] || { booked: 0, capacity: 0, doctorBreakdown: {} };
    const occupancyRate =
      bucket.capacity > 0 ? Math.round((bucket.booked / bucket.capacity) * 100) : 0;
    const isPeak = occupancyRate >= 70;
    return {
      time,
      booked: bucket.booked,
      capacity: bucket.capacity,
      occupancyRate,
      isPeak,
      doctorBreakdown: bucket.doctorBreakdown,
    };
  });
}

/**
 * Identifies the highest-load peak window and optimal off-peak consultation hours.
 */
export function identifyPeakWindows(metrics: PeakHourSlotMetric[]): {
  busiestSlot: string;
  highestOccupancy: number;
  highestBooked: number;
  peakHourLabel: string;
  recommendedOffPeak: string;
} {
  if (!metrics || metrics.length === 0) {
    return {
      busiestSlot: 'N/A',
      highestOccupancy: 0,
      highestBooked: 0,
      peakHourLabel: 'Normal Distribution',
      recommendedOffPeak: '04:00 PM - 05:30 PM',
    };
  }

  let busiest = metrics[0];
  let quietest = metrics[0];

  metrics.forEach((m) => {
    if (
      m.booked > busiest.booked ||
      (m.booked === busiest.booked && m.occupancyRate > busiest.occupancyRate)
    ) {
      busiest = m;
    }
    if (m.capacity > 0 && (quietest.capacity === 0 || m.occupancyRate < quietest.occupancyRate)) {
      quietest = m;
    }
  });

  return {
    busiestSlot: busiest.time,
    highestOccupancy: busiest.occupancyRate,
    highestBooked: busiest.booked,
    peakHourLabel:
      busiest.occupancyRate >= 70
        ? 'High Surge / Overcrowding Risk'
        : 'Moderate Clinical Flow',
    recommendedOffPeak: quietest ? quietest.time : '04:30 PM',
  };
}

export interface VerifiedOpdPass {
  bookingRef: string;
  tokenNumber: number;
  uhid: string;
  patientName?: string;
  doctorName?: string;
  departmentName?: string;
  roomNumber?: string;
  date?: string;
  slotTime?: string;
  consultationMode?: 'in-person' | 'video';
}

/**
 * Builds a live, scannable OPD verification URL anchored at the current application origin.
 */
export function buildOpdVerificationUrl(
  appointment: Appointment,
  doctor?: Doctor,
  department?: Department,
  origin: string = typeof window !== 'undefined' ? window.location.origin : ''
): string {
  const params = new URLSearchParams();
  params.set('v', '1');
  params.set('ref', appointment.bookingRef);
  params.set('t', String(appointment.tokenNumber));
  params.set('u', appointment.uhid);
  params.set('p', appointment.patientName);
  if (doctor?.name) params.set('d', doctor.name);
  if (department?.name) params.set('dp', department.name);
  if (doctor?.roomNumber) params.set('rm', doctor.roomNumber);
  params.set('dt', appointment.date);
  params.set('s', appointment.slotTime);
  params.set('m', appointment.consultationMode);

  const cleanOrigin = (origin || '').replace(/\/+$/, '');
  return `${cleanOrigin}/?${params.toString()}`;
}

/**
 * Parses a QR verification URL, query string, or raw booking reference into structured verification parameters.
 */
export function parseOpdVerificationInput(rawInput: string): VerifiedOpdPass | null {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) return null;

  let searchString = '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      searchString = parsed.search;
    } catch {
      return null;
    }
  } else if (trimmed.startsWith('?')) {
    searchString = trimmed;
  } else if (trimmed.includes('ref=')) {
    searchString = trimmed.includes('?') ? trimmed.slice(trimmed.indexOf('?')) : `?${trimmed}`;
  } else {
    // Treat as direct booking reference lookup (e.g. PULSE-CARD-015-423)
    return {
      bookingRef: trimmed.toUpperCase(),
      tokenNumber: 0,
      uhid: '',
    };
  }

  const params = new URLSearchParams(searchString);
  const ref = params.get('ref')?.trim();
  if (!ref) return null;

  const tokenRaw = Number(params.get('t') || params.get('token') || '0');
  const modeRaw = params.get('m');

  return {
    bookingRef: ref,
    tokenNumber: Number.isFinite(tokenRaw) && tokenRaw > 0 ? tokenRaw : 0,
    uhid: params.get('u')?.trim() || params.get('uhid')?.trim() || '',
    patientName: params.get('p')?.trim() || undefined,
    doctorName: params.get('d')?.trim() || undefined,
    departmentName: params.get('dp')?.trim() || undefined,
    roomNumber: params.get('rm')?.trim() || undefined,
    date: params.get('dt')?.trim() || undefined,
    slotTime: params.get('s')?.trim() || undefined,
    consultationMode: modeRaw === 'video' ? 'video' : modeRaw === 'in-person' ? 'in-person' : undefined,
  };
}

/**
 * Strips CR/LF characters from MIME header values to prevent header injection.
 */
export function sanitizeMimeHeaderValue(value: string): string {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
}

/**
 * Encodes a UTF-8 string into URL-safe Base64 (RFC 4648 §5) required by Gmail API `messages/send`.
 */
export function encodeBase64UrlUtf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Encodes non-ASCII header text as UTF-8 Base64 RFC 2047 encoded-word when needed.
 */
function encodeMimeSubject(subject: string): string {
  const clean = sanitizeMimeHeaderValue(subject);
  if (/^[\x20-\x7E]*$/.test(clean)) {
    return clean;
  }
  return `=?UTF-8?B?${encodeBase64UrlUtf8(clean).replace(/-/g, '+').replace(/_/g, '/')}?=`;
}

function wrapBase6476(b64: string): string {
  return b64.replace(/(.{1,76})/g, '$1\r\n').trimEnd();
}

function encodeBase64StandardUtf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/**
 * Builds an RFC 2822 multipart/alternative MIME message encoded in base64url for Gmail API.
 */
export function buildMimeEmailRaw(params: {
  to: string;
  from?: string;
  subject: string;
  htmlBody: string;
  textBody: string;
}): string {
  const cleanTo = sanitizeMimeHeaderValue(params.to);
  const cleanFrom = params.from ? sanitizeMimeHeaderValue(params.from) : '';
  const cleanSubject = encodeMimeSubject(params.subject);
  const boundary = `medipulse_opd_${Date.now().toString(36)}`;

  const textPartB64 = wrapBase6476(encodeBase64StandardUtf8(params.textBody || ''));
  const htmlPartB64 = wrapBase6476(encodeBase64StandardUtf8(params.htmlBody || ''));

  const lines: string[] = [];
  if (cleanFrom) {
    lines.push(`From: ${cleanFrom}`);
  }
  lines.push(`To: ${cleanTo}`);
  lines.push(`Subject: ${cleanSubject}`);
  lines.push('MIME-Version: 1.0');
  lines.push(`Content-Type: multipart/alternative; boundary="${boundary}"`);
  lines.push('');
  lines.push(`--${boundary}`);
  lines.push('Content-Type: text/plain; charset="UTF-8"');
  lines.push('Content-Transfer-Encoding: base64');
  lines.push('');
  lines.push(textPartB64);
  lines.push('');
  lines.push(`--${boundary}`);
  lines.push('Content-Type: text/html; charset="UTF-8"');
  lines.push('Content-Transfer-Encoding: base64');
  lines.push('');
  lines.push(htmlPartB64);
  lines.push('');
  lines.push(`--${boundary}--`);

  return encodeBase64UrlUtf8(lines.join('\r\n'));
}

