/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { buildMimeEmailRaw } from './bookingLogic';

export const GMAIL_SCOPES = ['https://www.googleapis.com/auth/gmail.send'];

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
GMAIL_SCOPES.forEach((scope) => provider.addScope(scope));
provider.setCustomParameters({
  prompt: 'consent select_account',
  include_granted_scopes: 'true',
});

let isSigningIn = false;
// Access token is kept strictly in memory (never in localStorage or sessionStorage)
let cachedAccessToken: string | null = null;

function formatFirebaseAuthError(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = String((error as { code?: unknown }).code || '');
    switch (code) {
      case 'auth/popup-blocked':
        return 'Popup was blocked by your browser. Please allow popups for this site and click Sign in with Google again.';
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
        return 'Google sign-in popup was closed before completing authorization. Please try again.';
      case 'auth/unauthorized-domain':
        return `This domain (${typeof window !== 'undefined' ? window.location.hostname : ''}) is not authorized in Firebase Auth.`;
      case 'auth/network-request-failed':
        return 'Network error while connecting to Google sign-in. Please check your internet connection.';
      default:
        break;
    }
  }
  return error instanceof Error
    ? error.message
    : 'Google sign-in failed. Please try again.';
}

export const initGmailAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure(user);
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure(null);
    }
  });
};

export const googleSignInForGmail = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Gmail send permission token. Please make sure you check the Gmail send permission box.');
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err: unknown) {
    throw new Error(formatFirebaseAuthError(err));
  } finally {
    isSigningIn = false;
  }
};

export const getGmailAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const getCurrentGmailUser = (): User | null => {
  return auth.currentUser;
};

export const logoutGmail = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export interface SendGmailResult {
  id: string;
  threadId: string;
  senderEmail: string;
}

export async function sendEmailViaGmailApi(params: {
  to: string;
  subject: string;
  htmlBody: string;
  textBody: string;
  senderEmail?: string;
}): Promise<SendGmailResult> {
  const accessToken = getGmailAccessToken();
  if (!accessToken) {
    throw new Error('AUTH_REQUIRED: Please sign in with Google to authorize sending emails.');
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(params.to.trim())) {
    throw new Error('INVALID_RECIPIENT: The designated recipient email address is not valid.');
  }

  // Omit From header so Gmail automatically sets the exact authenticated sender address
  const raw = buildMimeEmailRaw({
    to: params.to.trim(),
    subject: params.subject,
    htmlBody: params.htmlBody,
    textBody: params.textBody,
  });

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (!response.ok) {
    let errorMessage = `Gmail API error (${response.status})`;
    try {
      const errData = await response.json();
      if (errData?.error?.message) {
        errorMessage = errData.error.message;
      }
    } catch {
      // ignore json parse failure
    }
    if (response.status === 401 || response.status === 403) {
      cachedAccessToken = null;
      throw new Error(`AUTH_EXPIRED: ${errorMessage}`);
    }
    throw new Error(errorMessage);
  }

  const data = await response.json();
  return {
    id: data.id || `gmail-${Date.now()}`,
    threadId: data.threadId || '',
    senderEmail: params.senderEmail || auth.currentUser?.email || 'me',
  };
}
