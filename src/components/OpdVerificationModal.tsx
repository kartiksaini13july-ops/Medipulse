/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  AlertTriangle,
  Building,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Printer,
  QrCode,
  Radio,
  ShieldCheck,
  Stethoscope,
  User,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { Appointment, Department, Doctor } from '../types/hospital';
import { VerifiedOpdPass } from '../utils/bookingLogic';

interface OpdVerificationModalProps {
  verifiedPass: VerifiedOpdPass | null;
  matchedAppointment: Appointment | null;
  doctors: Doctor[];
  departments: Department[];
  onClose: () => void;
  onCheckIn?: (appointmentId: string) => void;
  onPrintSlip?: (appointment: Appointment) => void;
  onTrackQueue?: () => void;
}

export const OpdVerificationModal: React.FC<OpdVerificationModalProps> = ({
  verifiedPass,
  matchedAppointment,
  doctors,
  departments,
  onClose,
  onCheckIn,
  onPrintSlip,
  onTrackQueue,
}) => {
  if (!verifiedPass) return null;

  const matchedDoc = matchedAppointment
    ? doctors.find((d) => d.id === matchedAppointment.doctorId)
    : undefined;
  const matchedDept = matchedAppointment
    ? departments.find((d) => d.id === matchedAppointment.departmentId)
    : undefined;

  const isCancelled = matchedAppointment?.status === 'cancelled';
  const isCheckedIn = matchedAppointment?.status === 'checked-in' || matchedAppointment?.status === 'in-consultation' || matchedAppointment?.status === 'completed';

  const displayToken = matchedAppointment?.tokenNumber ?? verifiedPass.tokenNumber;
  const displayRef = matchedAppointment?.bookingRef ?? verifiedPass.bookingRef;
  const displayUhid = matchedAppointment?.uhid ?? verifiedPass.uhid;
  const displayPatient = matchedAppointment?.patientName ?? verifiedPass.patientName ?? 'OPD Registered Patient';
  const displayDoctor = matchedDoc?.name ?? verifiedPass.doctorName ?? 'Assigned Specialist';
  const displayDept = matchedDept?.name ?? verifiedPass.departmentName ?? 'Outpatient Department';
  const displayRoom = matchedDoc?.roomNumber ?? verifiedPass.roomNumber ?? 'OPD Reception';
  const displayDate = matchedAppointment?.date ?? verifiedPass.date ?? 'Today';
  const displaySlot = matchedAppointment?.slotTime ?? verifiedPass.slotTime ?? 'Scheduled Slot';
  const displayMode = matchedAppointment?.consultationMode ?? verifiedPass.consultationMode ?? 'in-person';

  return (
    <div className="fixed inset-0 z-[55] overflow-y-auto bg-slate-900/75 backdrop-blur-sm flex items-start justify-center p-4">
      <div className="my-auto bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Top Banner */}
        <div
          className={`p-5 text-white flex items-center justify-between ${
            isCancelled
              ? 'bg-gradient-to-r from-rose-600 to-red-700'
              : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-white/20 backdrop-blur-xs">
              {isCancelled ? (
                <AlertTriangle className="w-6 h-6 text-white" />
              ) : (
                <ShieldCheck className="w-6 h-6 text-white" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black tracking-tight">
                  {isCancelled ? 'OPD Pass Cancelled' : 'Verified MediPulse OPD Pass'}
                </h2>
              </div>
              <p className="text-xs text-white/90">
                {matchedAppointment
                  ? 'Live hospital record matched & verified'
                  : 'Digital QR pass signature decoded'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition cursor-pointer"
            aria-label="Close verification pass"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pass Body */}
        <div className="p-6 space-y-5">
          {/* Token & Status Header */}
          <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Verified Queue Token
              </span>
              <div className="text-4xl font-black font-mono text-slate-900">
                {displayToken > 0 ? `#${displayToken}` : 'OPD PASS'}
              </div>
              <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                Ref: <strong className="text-slate-900">{displayRef}</strong>
              </div>
              {displayUhid && (
                <div className="text-[11px] font-mono text-slate-500">
                  UHID: <strong className="text-slate-800">{displayUhid}</strong>
                </div>
              )}
            </div>

            <div className="text-right space-y-1.5">
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                  isCancelled
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : isCheckedIn
                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {isCancelled
                    ? 'Cancelled'
                    : matchedAppointment?.status === 'checked-in'
                    ? 'Checked In'
                    : matchedAppointment?.status === 'completed'
                    ? 'Completed'
                    : 'Valid Pass'}
                </span>
              </div>
              <div className="flex items-center justify-end gap-1 text-[11px] text-slate-500">
                <QrCode className="w-3.5 h-3.5" />
                <span>QR Verified</span>
              </div>
            </div>
          </div>

          {/* Clinical Details Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs bg-white border border-slate-200 rounded-2xl p-4">
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                <User className="w-3 h-3" /> Patient
              </span>
              <p className="font-bold text-slate-900">{displayPatient}</p>
            </div>

            <div className="space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                <Stethoscope className="w-3 h-3" /> Consultant
              </span>
              <p className="font-bold text-slate-900">Dr. {displayDoctor}</p>
              <p className="text-[11px] text-slate-500">{displayDept}</p>
            </div>

            <div className="space-y-0.5 pt-2 border-t border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Date &amp; Slot
              </span>
              <p className="font-bold text-slate-900">{displayDate}</p>
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                <Clock className="w-3 h-3" /> {displaySlot}
              </p>
            </div>

            <div className="space-y-0.5 pt-2 border-t border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                <MapPin className="w-3 h-3" /> OPD Chamber
              </span>
              <p className="font-bold text-slate-900">Room {displayRoom}</p>
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                {displayMode === 'video' ? (
                  <>
                    <Video className="w-3 h-3" /> Teleconsultation
                  </>
                ) : (
                  <>
                    <Building className="w-3 h-3" /> In-Person Visit
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {matchedAppointment && matchedAppointment.status === 'confirmed' && onCheckIn && (
              <button
                type="button"
                onClick={() => onCheckIn(matchedAppointment.id)}
                className="flex-1 min-w-[160px] flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                <span>Check-In Patient at OPD</span>
              </button>
            )}

            {matchedAppointment && onPrintSlip && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPrintSlip(matchedAppointment);
                }}
                className="flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold transition cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Slip</span>
              </button>
            )}

            {onTrackQueue && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTrackQueue();
                }}
                className="flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold transition cursor-pointer"
              >
                <Radio className="w-4 h-4 text-sky-600" />
                <span>Live Queue</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="ml-auto px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
