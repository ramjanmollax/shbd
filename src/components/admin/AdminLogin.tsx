import React, { useEffect, useRef, useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { loadPreviewAdminCredential } from '../../utils/adminAuth';
import { BrandLogo } from '../common/BrandLogo';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            options: { theme?: string; size?: string; width?: number }
          ) => void;
        };
      };
    };
  }
}

export const AdminLogin: React.FC = () => {
  const {
    state,
    signInAdminWithGoogle,
    claimPreviewAdmin,
    signInAdminPreview,
  } = useStore();

  const googleClientId = state.settings.googleClientId?.trim() || '';
  const gasApiUrl = state.settings.gasApiUrl?.trim() || '';
  const isBackendAuthMode = Boolean(googleClientId || gasApiUrl);

  const [hasClaimedPreview, setHasClaimedPreview] = useState<boolean>(
    () => Boolean(loadPreviewAdminCredential())
  );
  const [email, setEmail] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const googleBtnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!googleClientId || typeof window === 'undefined') return;

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (!response.credential) {
            setError('Google Sign-In did not return a valid ID token.');
            return;
          }
          setSubmitting(true);
          setError(null);
          const res = await signInAdminWithGoogle(response.credential);
          setSubmitting(false);
          if (!res.ok) {
            setError(res.error || 'Access denied by server.');
          }
        },
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 340,
      });
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existingScript) {
      existingScript.addEventListener('load', initGoogle);
      return () => existingScript.removeEventListener('load', initGoogle);
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    document.head.appendChild(script);
    return () => {
      script.onload = null;
    };
  }, [googleClientId, signInAdminWithGoogle]);

  const handlePreviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!hasClaimedPreview) {
      if (passphrase !== confirmPassphrase) {
        setError('Passphrases do not match.');
        return;
      }
      setSubmitting(true);
      const res = await claimPreviewAdmin(email, passphrase);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || 'Setup failed.');
        return;
      }
      setHasClaimedPreview(true);
      return;
    }

    setSubmitting(true);
    const res = await signInAdminPreview(email, passphrase);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Access denied');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F5] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-3 text-[#1B4D3E] font-bold text-lg mb-4">
          <BrandLogo size="lg" />
          <span>{state.settings.brandNameEn || state.settings.brandNameBn} Admin</span>
        </div>

        <h1 className="text-xl font-bold text-slate-900">
          {!isBackendAuthMode && !hasClaimedPreview
            ? 'Configure Preview Administrator'
            : 'Merchant Console Sign In'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1 mb-5">
          {isBackendAuthMode
            ? 'Sign in with an allowlisted Google account. Authorization is verified server-side against AdminUsers.'
            : !hasClaimedPreview
              ? 'Offline preview setup: register an administrator email and passphrase (8+ characters) for local browser testing.'
              : 'Enter your administrator email and passphrase to access the Merchant Console.'}
        </p>

        {isBackendAuthMode ? (
          <div className="space-y-4">
            {googleClientId ? (
              <div className="flex flex-col items-center py-2">
                <div ref={googleBtnRef} className="min-h-[44px]" />
                {submitting && (
                  <p className="mt-2 text-xs text-slate-500">
                    Verifying credentials with server...
                  </p>
                )}
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong>OAuth Configuration Required:</strong> Set{' '}
                <code className="font-mono-num">VITE_GOOGLE_CLIENT_ID</code> in the Admin Panel environment to enable server-verified Google Sign-In.
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
              >
                {error}
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handlePreviewSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@example.com"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#1B4D3E]"
              />
            </div>

            <div>
              <label htmlFor="admin-passphrase" className="block text-xs font-semibold text-slate-700 mb-1">
                Passphrase
              </label>
              <input
                id="admin-passphrase"
                type="password"
                required
                minLength={8}
                autoComplete={hasClaimedPreview ? 'current-password' : 'new-password'}
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#1B4D3E]"
              />
            </div>

            {!hasClaimedPreview && (
              <div>
                <label
                  htmlFor="admin-passphrase-confirm"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Confirm Passphrase
                </label>
                <input
                  id="admin-passphrase-confirm"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassphrase}
                  onChange={(e) => setConfirmPassphrase(e.target.value)}
                  placeholder="Re-enter passphrase"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 rounded-lg bg-[#1B4D3E] text-white text-sm font-semibold hover:bg-[#153C30] disabled:opacity-60 flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              <span>
                {!hasClaimedPreview ? 'Create Preview Admin & Sign In' : 'Sign In to Admin Panel'}
              </span>
            </button>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1B4D3E]" />
            Isolated Admin Domain (admin.shbdshop.com)
          </span>
        </div>
      </div>
    </div>
  );
};
