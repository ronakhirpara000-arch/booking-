import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export function LoginPage() {
  const { login, adminSetupRequired, showToast } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/';

  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.name}.`, 'success');
      navigate(user.role === 'admin' && redirectTo === '/' ? '/admin' : redirectTo, {
        replace: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setSubmitting(true);
    try {
      const res = await api.forgotPassword(email);
      setInfoMessage(res.message);
      if (res.previewResetCode) {
        setResetCode(res.previewResetCode);
      }
      setMode('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start password reset.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.resetPassword(resetCode, newPassword);
      showToast(res.message, 'success');
      setMode('login');
      setPassword('');
      setNewPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050505] px-4 pt-24 pb-16">
      <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#101010] p-8 shadow-2xl">
        <p className="font-cinema text-sm tracking-[0.2em] text-[#D8B447] uppercase">Movie Love</p>
        <h1 className="mt-1 font-cinema text-3xl font-bold text-white uppercase">
          {mode === 'login'
            ? 'Sign In'
            : mode === 'forgot'
              ? 'Forgot Password'
              : 'Set New Password'}
        </h1>
        <p className="mt-2 text-xs text-[#AFAFAF]">
          {mode === 'login'
            ? 'Access your Watchlist, Watch History, and personalized profile.'
            : mode === 'forgot'
              ? 'Enter your account email to generate a time-limited reset code.'
              : 'Enter your reset code and choose a new password (8+ chars with letters & numbers).'}
        </p>

        {error && (
          <div className="mt-5 rounded border border-[#E32636]/50 bg-[#E32636]/10 px-4 py-3 text-xs text-[#FCA5A5]">
            {error}
          </div>
        )}

        {infoMessage && (
          <div className="mt-5 rounded border border-[#D8B447]/40 bg-[#D8B447]/10 px-4 py-3 text-xs text-[#F3DF98]">
            {infoMessage}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-[#D4D4D4]">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="block text-xs font-medium text-[#D4D4D4]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('forgot');
                  }}
                  className="text-xs text-[#D8B447] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 h-11 w-full rounded bg-[#087CF0] text-sm font-semibold text-white transition-colors hover:bg-[#198BFF] disabled:opacity-60"
            >
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgot} className="mt-6 space-y-4">
            <div>
              <label htmlFor="forgot-email" className="block text-xs font-medium text-[#D4D4D4]">
                Account Email
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
                placeholder="you@example.com"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="h-11 w-full rounded bg-[#D8B447] text-sm font-semibold text-[#050505] hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? 'Generating Code...' : 'Request Reset Code'}
            </button>
            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-center text-xs text-[#AFAFAF] hover:text-white"
            >
              Back to Sign In
            </button>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleReset} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-code" className="block text-xs font-medium text-[#D4D4D4]">
                Reset Code
              </label>
              <input
                id="reset-code"
                type="text"
                required
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 font-mono text-xs text-white focus:border-[#D8B447] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="new-password" className="block text-xs font-medium text-[#D4D4D4]">
                New Password
              </label>
              <input
                id="new-password"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
                placeholder="Min 8 characters with letters & numbers"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="h-11 w-full rounded bg-[#087CF0] text-sm font-semibold text-white hover:bg-[#198BFF] disabled:opacity-60"
            >
              {submitting ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-white/10 pt-5 text-center text-xs text-[#AFAFAF]">
          New to Movie Love?{' '}
          <Link to="/register" className="font-semibold text-[#D8B447] hover:underline">
            Create an account
          </Link>
        </div>

        {adminSetupRequired && (
          <div className="mt-4 rounded-lg border border-[#D8B447]/35 bg-[#D8B447]/10 p-3.5 text-center text-xs text-[#F3DF98]">
            First-time setup: No administrator has been claimed yet.{' '}
            <Link to="/admin" className="font-semibold underline">
              Claim Admin Access
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
