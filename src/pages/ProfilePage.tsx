import { Bookmark, Clock, Shield } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export function ProfilePage() {
  const { user, refreshUser, showToast } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.updateProfile({
        name,
        avatar,
        ...(newPassword ? { currentPassword, newPassword } : {}),
      });
      await refreshUser();
      setCurrentPassword('');
      setNewPassword('');
      showToast('Profile settings saved.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] pt-24 pb-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-10">
        <div className="border-b border-white/10 pb-8">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#D8B447] uppercase">
            Member Account
          </p>
          <h1 className="mt-1 font-cinema text-4xl font-bold text-white uppercase">My Profile</h1>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Summary Sidebar */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-xl border border-white/10 bg-[#101010] p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#D8B447] font-cinema text-2xl font-bold text-[#050505]">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-white">{user.name}</p>
                  <p className="truncate text-xs text-[#AFAFAF]">{user.email}</p>
                  <p className="mt-1 text-xs font-medium text-[#D8B447] uppercase">{user.role}</p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 text-center tabular-nums">
                <div>
                  <p className="font-mono text-2xl font-semibold text-white">
                    {user.watchlist.length}
                  </p>
                  <p className="text-xs text-[#AFAFAF]">Watchlist</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-semibold text-white">
                    {user.watchHistory.length}
                  </p>
                  <p className="text-xs text-[#AFAFAF]">Watched</p>
                </div>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-white/10 bg-[#101010] p-4">
              <Link
                to="/watchlist"
                className="flex items-center gap-2.5 rounded px-3 py-2.5 text-sm text-white/90 hover:bg-white/5"
              >
                <Bookmark className="h-4 w-4 text-[#D8B447]" />
                <span>Manage Watchlist</span>
              </Link>
              <Link
                to="/watch-history"
                className="flex items-center gap-2.5 rounded px-3 py-2.5 text-sm text-white/90 hover:bg-white/5"
              >
                <Clock className="h-4 w-4 text-[#D8B447]" />
                <span>Watch History</span>
              </Link>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="flex items-center gap-2.5 rounded px-3 py-2.5 text-sm font-medium text-[#D8B447] hover:bg-white/5"
                >
                  <Shield className="h-4 w-4" />
                  <span>Open Admin Panel</span>
                </Link>
              )}
            </div>
          </aside>

          {/* Edit Form */}
          <form
            onSubmit={handleSave}
            className="space-y-5 rounded-xl border border-white/10 bg-[#101010] p-6 sm:p-8 lg:col-span-8"
          >
            <h2 className="font-cinema text-2xl font-semibold text-white uppercase">
              Account Settings
            </h2>

            {error && (
              <div className="rounded border border-[#E32636]/50 bg-[#E32636]/10 px-4 py-3 text-xs text-[#FCA5A5]">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-[#D4D4D4]">
                Display Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-avatar" className="block text-xs font-medium text-[#D4D4D4]">
                Avatar Image URL (Optional)
              </label>
              <input
                id="prof-avatar"
                type="url"
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
                placeholder="https://..."
                className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
              />
            </div>

            <div className="border-t border-white/10 pt-5">
              <h3 className="font-cinema text-lg text-white uppercase">Change Password</h3>
              <p className="mt-1 text-xs text-[#AFAFAF]">
                Leave blank if you do not want to change your password.
              </p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cur-pw" className="block text-xs font-medium text-[#D4D4D4]">
                    Current Password
                  </label>
                  <input
                    id="cur-pw"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="new-pw" className="block text-xs font-medium text-[#D4D4D4]">
                    New Password
                  </label>
                  <input
                    id="new-pw"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded border border-white/15 bg-[#171717] px-3.5 text-sm text-white focus:border-[#D8B447] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="h-11 rounded bg-[#087CF0] px-7 text-sm font-semibold text-white hover:bg-[#198BFF] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
