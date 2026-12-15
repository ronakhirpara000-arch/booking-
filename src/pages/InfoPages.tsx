import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export function ContactPage() {
  const { showToast } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSentMessage('');
    setSubmitting(true);
    try {
      const res = await api.sendContact({ name, email, subject, message });
      setSentMessage(res.message);
      showToast('Message received by Movie Love Support.', 'success');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] pt-24 pb-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-10">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#D8B447] uppercase">
          Help Center &amp; Support
        </p>
        <h1 className="mt-1 font-cinema text-4xl font-bold text-white uppercase sm:text-5xl">
          Contact Movie Love
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#AFAFAF]">
          Questions about licensing, content submissions, account security, or platform support?
          Send a note directly to our team below.
        </p>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-xl border border-white/10 bg-[#101010] p-6">
              <h2 className="font-cinema text-xl text-white uppercase">Support Channels</h2>
              <div className="mt-4 space-y-4 text-sm text-[#AFAFAF]">
                <div>
                  <p className="text-xs font-semibold text-[#D8B447] uppercase">General Inquiries</p>
                  <p className="mt-0.5 text-white">support@movielove.example</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#D8B447] uppercase">
                    Licensing &amp; Distribution
                  </p>
                  <p className="mt-0.5 text-white">licensing@movielove.example</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#D8B447] uppercase">Response Window</p>
                  <p className="mt-0.5 text-white">Within 1–2 business days</p>
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-xl border border-white/10 bg-[#101010] p-6 sm:p-8 lg:col-span-7"
          >
            {error && (
              <div className="rounded border border-[#E32636]/50 bg-[#E32636]/10 px-4 py-3 text-xs text-[#FCA5A5]">
                {error}
              </div>
            )}
            {sentMessage && (
              <div className="rounded border border-[#D8B447]/50 bg-[#D8B447]/10 px-4 py-3 text-xs text-[#F3DF98]">
                {sentMessage}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="c-name" className="block text-xs font-medium text-[#D4D4D4]">
                  Name
                </label>
                <input
                  id="c-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="c-email" className="block text-xs font-medium text-[#D4D4D4]">
                  Email
                </label>
                <input
                  id="c-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="c-subject" className="block text-xs font-medium text-[#D4D4D4]">
                Subject
              </label>
              <input
                id="c-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="c-message" className="block text-xs font-medium text-[#D4D4D4]">
                Message
              </label>
              <textarea
                id="c-message"
                rows={5}
                required
                minLength={10}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1.5 w-full rounded border border-white/15 bg-[#171717] p-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="h-11 rounded bg-[#087CF0] px-7 text-sm font-semibold text-white hover:bg-[#198BFF] disabled:opacity-60"
            >
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="min-h-screen bg-[#050505] pt-24 pb-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-10">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#D8B447] uppercase">
          About Movie Love
        </p>
        <h1 className="mt-1 font-cinema text-4xl font-bold text-white uppercase sm:text-5xl">
          Built for Cinema Lovers
        </h1>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#D4D4D4] sm:text-base">
          <p>
            Movie Love is a modern full-stack OTT streaming and cinema discovery platform designed
            around a distraction-free, pure-black theater aesthetic. Every layout—from full-bleed
            widescreen hero premieres to multi-season TV series directories—puts visual storytelling
            first.
          </p>
          <p>
            The platform empowers independent studios, festival curators, and streaming operators to
            manage licensed movies, episodic television, custom genres, hero spotlights, and member
            watchlists through a dedicated role-protected Admin Panel backed by Node.js, Express,
            and MongoDB.
          </p>
          <p>
            Movie Love strictly supports authorized, public-domain, and licensed media playback. Any
            pre-loaded showcase records are clearly identified as sample data and can be updated or
            replaced directly by administrators.
          </p>
        </div>

        <div className="mt-10 grid gap-6 border-t border-white/10 pt-10 sm:grid-cols-3">
          <div>
            <p className="font-cinema text-3xl font-bold text-[#D8B447]">100% Licensed</p>
            <p className="mt-1 text-xs text-[#AFAFAF]">
              Authorized video URLs &amp; transparent demo preview states—never scraped streams.
            </p>
          </div>
          <div>
            <p className="font-cinema text-3xl font-bold text-[#D8B447]">Full-Stack</p>
            <p className="mt-1 text-xs text-[#AFAFAF]">
              React, Vite, Express REST API, MongoDB Mongoose schemas, JWT auth, and Multer uploads.
            </p>
          </div>
          <div>
            <p className="font-cinema text-3xl font-bold text-[#D8B447]">Curator Ready</p>
            <p className="mt-1 text-xs text-[#AFAFAF]">
              Control hero banners, featured spotlights, seasons, episodes, categories, and users.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#050505] pt-24 pb-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-10">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#D8B447] uppercase">Legal</p>
        <h1 className="mt-1 font-cinema text-4xl font-bold text-white uppercase sm:text-5xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-[#AFAFAF]">Last updated: December 2026</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#D4D4D4]">
          <section>
            <h2 className="font-cinema text-xl text-white uppercase">1. Information We Collect</h2>
            <p className="mt-2">
              When you register on Movie Love, we store your display name, email address, securely
              hashed password (using bcrypt), personal Watchlist selections, and Watch History
              progress so your library stays synchronized across sessions.
            </p>
          </section>
          <section>
            <h2 className="font-cinema text-xl text-white uppercase">2. Password &amp; Session Security</h2>
            <p className="mt-2">
              Passwords are never stored in plaintext. Authentication uses signed JSON Web Tokens
              verified on the server for every protected request, and administrators cannot view
              user passwords.
            </p>
          </section>
          <section>
            <h2 className="font-cinema text-xl text-white uppercase">3. Data Usage &amp; Control</h2>
            <p className="mt-2">
              Your Watchlist and Watch History are used exclusively to power your account experience
              on Movie Love. We do not sell personal account records to third-party data brokers.
            </p>
          </section>
          <section>
            <h2 className="font-cinema text-xl text-white uppercase">4. Contact</h2>
            <p className="mt-2">
              For privacy inquiries or data deletion requests, reach out through our{' '}
              <Link to="/contact" className="text-[#D8B447] hover:underline">
                Contact Page
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="min-h-screen bg-[#050505] pt-24 pb-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-10">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#D8B447] uppercase">Legal</p>
        <h1 className="mt-1 font-cinema text-4xl font-bold text-white uppercase sm:text-5xl">
          Terms &amp; Conditions
        </h1>
        <p className="mt-2 text-xs text-[#AFAFAF]">Effective: December 2026</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#D4D4D4]">
          <section>
            <h2 className="font-cinema text-xl text-white uppercase">1. Authorized Content Only</h2>
            <p className="mt-2">
              Movie Love is engineered strictly for legally owned, licensed, public-domain, or
              authorized audiovisual streams. Uploading or linking unauthorized copyrighted media is
              strictly prohibited.
            </p>
          </section>
          <section>
            <h2 className="font-cinema text-xl text-white uppercase">2. Sample Showcase Records</h2>
            <p className="mt-2">
              Pre-seeded movie and TV series records included on initial setup are clearly labeled
              sample entries with platform sample ratings and are not affiliated with IMDb or third-party
              studios.
            </p>
          </section>
          <section>
            <h2 className="font-cinema text-xl text-white uppercase">3. Account Responsibilities</h2>
            <p className="mt-2">
              Members are responsible for safeguarding their credentials and complying with platform
              rules. Administrators reserve the right to suspend accounts that abuse API endpoints
              or violate content licensing policies.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="flex min-h-[78vh] flex-col items-center justify-center bg-[#050505] px-4 pt-24 pb-20 text-center">
      <p className="font-mono text-sm tracking-[0.25em] text-[#D8B447] uppercase">Error 404</p>
      <h1 className="mt-2 font-cinema text-5xl font-bold text-white uppercase sm:text-7xl">
        Reel Not Found
      </h1>
      <p className="mt-4 max-w-md text-sm text-[#AFAFAF]">
        The movie, series, or page you requested is not in our projection booth. Return to the
        lobby to keep exploring.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex h-11 items-center rounded bg-[#087CF0] px-7 text-sm font-semibold text-white hover:bg-[#198BFF]"
        >
          Back to Home
        </Link>
        <Link
          to="/search"
          className="inline-flex h-11 items-center rounded border border-white/20 px-6 text-sm font-medium text-white hover:border-[#D8B447] hover:text-[#D8B447]"
        >
          Search Catalog
        </Link>
      </div>
    </div>
  );
}
