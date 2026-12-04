/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AlertCircle, Check, Copy, ExternalLink, X } from 'lucide-react';
import { getGmailAuthDiagnostics } from '../utils/gmailService';

interface GmailAuthErrorAlertProps {
  error: string | null | undefined;
  onDismiss?: () => void;
  className?: string;
}

export const GmailAuthErrorAlert: React.FC<GmailAuthErrorAlertProps> = ({
  error,
  onDismiss,
  className = '',
}) => {
  const [copiedHost, setCopiedHost] = useState(false);

  if (!error) return null;

  const diag = getGmailAuthDiagnostics();
  const isDomainError =
    error.toLowerCase().includes('authorized domains') ||
    error.toLowerCase().includes('not authorized in firebase auth') ||
    error.toLowerCase().includes('unauthorized-domain');

  const isVerificationOrClosed =
    error.toLowerCase().includes('test users') ||
    error.toLowerCase().includes('access blocked') ||
    error.toLowerCase().includes('closed before completing');

  const handleCopyHost = () => {
    if (!diag.currentHost) return;
    navigator.clipboard.writeText(diag.currentHost);
    setCopiedHost(true);
    setTimeout(() => setCopiedHost(false), 2000);
  };

  return (
    <div
      className={`bg-rose-50 border border-rose-200 rounded-xl p-3 text-[11px] text-rose-900 space-y-2 ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span className="font-medium leading-relaxed">{error}</span>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="p-0.5 rounded hover:bg-rose-100 text-rose-700 shrink-0 cursor-pointer"
            aria-label="Dismiss Gmail connection error"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {(isDomainError || isVerificationOrClosed) && (
        <div className="pl-6 flex flex-wrap items-center gap-2 pt-0.5">
          {isDomainError && diag.currentHost && (
            <>
              <button
                type="button"
                onClick={handleCopyHost}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-rose-300 hover:bg-rose-100 text-rose-900 font-semibold transition cursor-pointer"
              >
                {copiedHost ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>Copied {diag.currentHost}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Domain: {diag.currentHost}</span>
                  </>
                )}
              </button>
              <a
                href={diag.firebaseAuthSettingsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-semibold transition"
              >
                <span>Open Firebase Authorized Domains</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </>
          )}

          {isVerificationOrClosed && (
            <a
              href={diag.googleOAuthAudienceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-semibold transition"
            >
              <span>Open OAuth Test Users</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}
    </div>
  );
};
