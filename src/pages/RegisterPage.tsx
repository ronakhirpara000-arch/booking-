import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const { register, showToast } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setError('Password must be at least 8 characters and include both letters and numbers.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register(name, email, password);
      showToast(`Account created. Welcome to Movie Love, ${user.name}.`, 'success');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050505] px-4 pt-24 pb-16">
      <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#101010] p-8 shadow-2xl">
        <p className="font-cinema text-sm tracking-[0.2em] text-[#D8B447] uppercase">Movie Love</p>
        <h1 className="mt-1 font-cinema text-3xl font-bold text-white uppercase">
          Create Account
        </h1>
        <p className="mt-2 text-xs text-[#AFAFAF]">
          Join Movie Love to curate your personal Watchlist and sync Watch History.
        </p>

        {error && (
          <div className="mt-5 rounded border border-[#E32636]/50 bg-[#E32636]/10 px-4 py-3 text-xs text-[#FCA5A5]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#D4D4D4]">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
              placeholder="Alex Mercer"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#D4D4D4]">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
              placeholder="alex@example.com"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-medium text-[#D4D4D4]">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
              placeholder="At least 8 chars, letters & numbers"
            />
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#D4D4D4]">
              Confirm Password
            </label>
            <input
              id="reg-confirm"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
              placeholder="Re-enter password"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 h-11 w-full rounded bg-[#087CF0] text-sm font-semibold text-white transition-colors hover:bg-[#198BFF] disabled:opacity-60"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 border-t border-white/10 pt-5 text-center text-xs text-[#AFAFAF]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#D8B447] hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
