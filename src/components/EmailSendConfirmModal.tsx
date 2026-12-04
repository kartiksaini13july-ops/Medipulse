/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AlertCircle, ExternalLink, HelpCircle, Mail, Send, ShieldCheck, X } from 'lucide-react';
import { EmailNotification } from '../types/hospital';
import { GoogleSignInButton } from './GoogleSignInButton';
import { getGmailAuthDiagnostics } from '../utils/gmailService';

interface EmailSendConfirmModalProps {
  email: EmailNotification | null;
  senderEmail: string | null;
  hasAccessToken: boolean;
  isSending: boolean;
  isSigningIn: boolean;
  sendError: string | null;
  onConfirmSend: () => void;
  onConnectGoogle: () => void;
  onCancel: () => void;
}

export const EmailSendConfirmModal: React.FC<EmailSendConfirmModalProps> = ({
  email,
  senderEmail,
  hasAccessToken,
  isSending,
  isSigningIn,
  sendError,
  onConfirmSend,
  onConnectGoogle,
  onCancel,
}) => {
  const [showSetupHelp, setShowSetupHelp] = useState(false);

  if (!email) return null;

  const diag = getGmailAuthDiagnostics();
  const mailtoHref = `mailto:${encodeURIComponent(email.recipientEmail)}?subject=${encodeURIComponent(
    email.subject
  )}&body=${encodeURIComponent(email.textBody)}`;

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-slate-900/75 backdrop-blur-xs flex items-start justify-center p-4">
      <div className="my-auto bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-600 flex items-center justify-center">
              <Mail className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Confirm Sending Real Email</h3>
              <p className="text-[11px] text-slate-400">Gmail API Dispatch Authorization</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isSending}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-300 transition"
            aria-label="Cancel sending email"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs">
          <p className="text-slate-600 leading-relaxed">
            You are about to send an official MediPulse OPD confirmation email through your connected{' '}
            <strong>Gmail</strong> account to the designated patient address below:
          </p>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">From (Your Gmail):</span>
              <span className="font-semibold text-slate-900 truncate max-w-[230px]">
                {senderEmail || 'Not connected'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">To (Recipient):</span>
              <span className="font-bold text-sky-700 truncate max-w-[230px]">
                {email.recipientEmail}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-200">
              <span className="text-slate-500 block mb-0.5">Subject:</span>
              <span className="font-semibold text-slate-800 block">{email.subject}</span>
            </div>
          </div>

          {!hasAccessToken && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-start gap-2 text-amber-900">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Sign in with your Google account to grant permission to send this email to{' '}
                  <strong>{email.recipientEmail}</strong>.
                </span>
              </div>
              <GoogleSignInButton
                onClick={onConnectGoogle}
                isLoading={isSigningIn}
                label="Sign in with Google to Send"
                compact
                className="w-full"
              />
              <button
                type="button"
                onClick={() => setShowSetupHelp((v) => !v)}
                className="flex items-center gap-1 text-[11px] font-semibold text-amber-800 hover:text-amber-950 transition cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>
                  {showSetupHelp
                    ? 'Hide Google / Firebase authorization help'
                    : 'Blocked by Google or unauthorized domain?'}
                </span>
              </button>
            </div>
          )}

          {(showSetupHelp || sendError) && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-700 space-y-1.5">
              <div className="font-bold text-slate-900">
                Google / Firebase OAuth Checklist ({diag.projectId}):
              </div>
              <ul className="list-disc pl-4 space-y-1">
                {diag.currentHost && (
                  <li>
                    <strong>Authorized Domain:</strong> Current host{' '}
                    <code className="bg-slate-200/70 px-1 rounded">{diag.currentHost}</code> must be
                    listed in Firebase Console → Authentication → Settings → Authorized domains.
                  </li>
                )}
                <li>
                  <strong>OAuth Test Users:</strong> Because Gmail send is a restricted scope, keep
                  Google Auth Platform → Audience in <strong>Testing</strong> and add your sender Gmail
                  under <strong>Test users</strong>.
                </li>
                <li>
                  <strong>Unverified App Screen:</strong> Click <strong>Advanced → Continue</strong>{' '}
                  and tick the Gmail send permission box.
                </li>
              </ul>
            </div>
          )}

          {sendError && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Unable to send email</p>
                <p className="text-[11px]">{sendError}</p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <a
              href={mailtoHref}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition flex items-center gap-1.5"
              title={`Compose in your default email app for ${email.recipientEmail}`}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Mail App</span>
            </a>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCancel}
                disabled={isSending}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold transition cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={onConfirmSend}
                disabled={!hasAccessToken || isSending}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                {isSending ? (
                  <>
                    <span className="h-3.5 w-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    <span>Sending via Gmail...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Confirm &amp; Send Email</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
