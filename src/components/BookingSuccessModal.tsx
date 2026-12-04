/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Mail,
  Printer,
  QrCode,
  Radio,
  Send,
  X,
} from 'lucide-react';
import { Appointment, Department, Doctor } from '../types/hospital';
import { QRCodeSVG } from 'qrcode.react';
import { buildOpdVerificationUrl } from '../utils/bookingLogic';

interface BookingSuccessModalProps {
  appointment: Appointment;
  doctor: Doctor;
  department: Department;
  isGmailConnected: boolean;
  onClose: () => void;
  onOpenEmailInbox: (emailId?: string) => void;
  onOpenLiveQueue: () => void;
  onPrintSlip: (appointment: Appointment) => void;
  onSendRealEmail: (appointmentId: string) => void;
  onVerifyQr: (verificationUrl: string) => void;
}

export const BookingSuccessModal: React.FC<BookingSuccessModalProps> = ({
  appointment,
  doctor,
  department,
  isGmailConnected,
  onClose,
  onOpenEmailInbox,
  onOpenLiveQueue,
  onPrintSlip,
  onSendRealEmail,
  onVerifyQr,
}) => {
  const verificationUrl = buildOpdVerificationUrl(appointment, doctor, department);
  const emailStatus = appointment.emailDelivery.status;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-start justify-center p-4">
      <div className="my-auto relative bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Top Celebration Ribbon */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 text-white p-6 text-center relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="inline-flex p-3 rounded-2xl bg-white/20 backdrop-blur-md mb-2 shadow-inner">
            <CheckCircle className="w-8 h-8 text-white" />
          </div>

          <h2 className="text-2xl font-black tracking-tight">
            OPD Appointment Confirmed!
          </h2>
          <p className="text-xs text-emerald-100 mt-1">
            Slot locked in real time &amp; digital OPD QR pass generated
          </p>
        </div>

        {/* Real Email Delivery Tracker */}
        <div className="bg-slate-900 text-slate-200 p-4 border-b border-slate-800 text-xs">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2 font-mono">
            <span className="flex items-center gap-1.5 text-sky-400">
              <Send className="w-3.5 h-3.5" />
              Gmail Confirmation Dispatcher
            </span>
            <span>
              {emailStatus === 'delivered' && appointment.emailDelivery.deliveryMode === 'gmail-api'
                ? 'Sent via Gmail API'
                : emailStatus === 'failed'
                ? 'Delivery Failed'
                : 'Awaiting Gmail Dispatch'}
            </span>
          </div>

          <div className="space-y-1.5 font-mono text-[11px]">
            <div className="flex items-center gap-2 text-emerald-400">
              <CheckCircle className="w-3.5 h-3.5 shrink-0" />
              <span>[1/3] Slot reserved &amp; OPD Token #{appointment.tokenNumber} allocated</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-400">
              <CheckCircle className="w-3.5 h-3.5 shrink-0" />
              <span>[2/3] Scannable QR pass generated ({appointment.bookingRef})</span>
            </div>

            {emailStatus === 'delivered' && appointment.emailDelivery.deliveryMode === 'gmail-api' ? (
              <div className="flex items-center gap-2 text-emerald-300 font-bold">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>
                  [3/3] Real email sent to{' '}
                  <strong className="text-white underline">{appointment.patientEmail}</strong>
                  {appointment.emailDelivery.gmailMessageId
                    ? ` (Gmail ID: ${appointment.emailDelivery.gmailMessageId})`
                    : ''}
                </span>
              </div>
            ) : emailStatus === 'failed' ? (
              <div className="flex items-start gap-2 text-rose-300 font-semibold">
                <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  [3/3] Failed to send to {appointment.patientEmail}:{' '}
                  {appointment.emailDelivery.errorMessage || 'Check Gmail connection and retry.'}
                </span>
              </div>
            ) : (
              <div className="flex items-start gap-2 text-amber-300 font-semibold">
                <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  [3/3] Ready to send confirmation to{' '}
                  <strong className="text-white underline">{appointment.patientEmail}</strong>
                  {!isGmailConnected && ' (Connect Gmail below to deliver)'}
                </span>
              </div>
            )}
          </div>

          {emailStatus !== 'delivered' && (
            <button
              type="button"
              onClick={() => onSendRealEmail(appointment.id)}
              className="mt-3 w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {isGmailConnected
                  ? `Send Real Email to ${appointment.patientEmail}`
                  : `Sign in with Google & Send to ${appointment.patientEmail}`}
              </span>
            </button>
          )}
        </div>

        {/* Digital OPD Pass Card */}
        <div className="p-6 space-y-5">
          <div className="bg-slate-50 border-2 border-dashed border-emerald-500/80 rounded-2xl p-5 relative overflow-hidden">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                  Clinical OPD Token
                </span>
                <div className="text-5xl font-black text-slate-900 mt-1 font-mono tracking-tight">
                  #{appointment.tokenNumber}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Ref: <strong className="text-slate-700">{appointment.bookingRef}</strong>
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  UHID: <strong className="text-slate-700">{appointment.uhid}</strong>
                </div>
              </div>

              {/* Dynamically Generated QR Code embedding live OPD pass verification URL */}
              <div className="text-center shrink-0">
                <div
                  className="bg-white p-1 rounded-xl border border-slate-300 shadow-xs flex items-center justify-center"
                  title={`Scan to verify OPD Pass: ${appointment.bookingRef}`}
                >
                  <QRCodeSVG
                    value={verificationUrl}
                    size={92}
                    level="M"
                    bgColor="#ffffff"
                    fgColor="#0f172a"
                    includeMargin={true}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onVerifyQr(verificationUrl)}
                  className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-100 hover:bg-sky-200 text-sky-800 text-[10px] font-bold transition cursor-pointer"
                >
                  <QrCode className="w-3 h-3" />
                  <span>Verify QR Pass</span>
                </button>
              </div>
            </div>

            {/* Appointment Details Grid */}
            <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-200 text-xs">
              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400">Consultant</span>
                <p className="font-bold text-slate-800 truncate">Dr. {doctor.name}</p>
                <p className="text-[11px] text-slate-500">{department.name}</p>
              </div>

              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400">Date &amp; Slot</span>
                <p className="font-bold text-slate-800">{appointment.date}</p>
                <p className="text-[11px] text-slate-500">{appointment.slotTime}</p>
              </div>

              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400">Location</span>
                <p className="font-bold text-slate-800">Room {doctor.roomNumber}</p>
                <p className="text-[11px] text-slate-500">{department.floorWing}</p>
              </div>

              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400">Patient</span>
                <p className="font-bold text-slate-800 truncate">{appointment.patientName}</p>
                <p className="text-[11px] text-slate-500">
                  {appointment.patientAge}y • {appointment.bloodGroup}
                </p>
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => onOpenEmailInbox()}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-300 text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <Mail className="w-4 h-4 text-sky-600" />
              <span>View Email In Mailbox</span>
            </button>

            <button
              onClick={() => onPrintSlip(appointment)}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-700" />
              <span>Print Official OPD Slip</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={onOpenLiveQueue}
              className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
            >
              <Radio className="w-4 h-4" />
              <span>Track Live Queue Position (#Token {appointment.tokenNumber})</span>
            </button>

            <button
              onClick={onClose}
              className="px-5 py-3 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
