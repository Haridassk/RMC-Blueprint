import { useState } from 'react';
import { Copy, Share2, UserPlus, X } from 'lucide-react';
import { DEFAULT_SUPER_ADMINS, PLANTS } from '../data/formats';
import type { PlantFilter, UserAccess } from '../types/quality';

interface TeamAccessModalProps {
  open: boolean;
  roster: UserAccess[];
  activeRoleEmail: string;
  isCloudSignedIn: boolean;
  onClose: () => void;
  onAddUser: (user: Omit<UserAccess, 'id'>) => Promise<void> | void;
  onRevokeUser: (id: string) => void;
  onSwitchRole: (user: UserAccess) => void;
  onCopyLink: () => void;
}

export function TeamAccessModal({
  open,
  roster,
  activeRoleEmail,
  isCloudSignedIn,
  onClose,
  onAddUser,
  onRevokeUser,
  onSwitchRole,
  onCopyLink,
}: TeamAccessModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [plant, setPlant] = useState<PlantFilter>('Hoskote');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    await onAddUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      plant,
      role: plant === 'All' ? 'Super Admin' : 'Plant Engineer',
      active: true,
    });
    setName('');
    setEmail('');
    setPlant('Hoskote');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="team-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 id="team-modal-title" className="text-base font-bold text-slate-900">
              Team Access & Share Dashboard
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage plant engineer access roles and share the live Concrete OEM portal link
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close team access dialog"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Shareable Link */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <Share2 className="w-4 h-4 text-brand-600" aria-hidden="true" />
              <span>Shareable Dashboard Link</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                readOnly
                aria-label="Shareable dashboard URL"
                value={typeof window !== 'undefined' ? window.location.href : ''}
                className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-700 outline-none"
              />
              <button
                type="button"
                onClick={onCopyLink}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Link
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {isCloudSignedIn
                ? 'Firebase Cloud Sync is active. Team members signed in with Google sync entries to Firestore in real time.'
                : 'Sign in with Google from the sidebar to sync roster changes and daily entries to Firebase Cloud across all 5 plants.'}
            </p>
          </div>

          {/* Add Plant User Form */}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <input
              type="text"
              required
              aria-label="Engineer full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-brand-500"
            />
            <input
              type="email"
              required
              aria-label="Engineer email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="engineer@concreteoem.com"
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-brand-500"
            />
            <select
              aria-label="Assigned plant"
              value={plant}
              onChange={(e) => setPlant(e.target.value as PlantFilter)}
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-brand-500"
            >
              {PLANTS.map((p) => (
                <option key={p} value={p}>
                  {p} (Plant Engineer)
                </option>
              ))}
              <option value="All">All Plants (Super Admin)</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Grant Access
            </button>
          </form>

          {/* Authorized Roster Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Name</th>
                  <th className="px-3 py-2.5 font-semibold">Email</th>
                  <th className="px-3 py-2.5 font-semibold">Assigned Plant</th>
                  <th className="px-3 py-2.5 font-semibold">Role</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roster.map((u) => {
                  const isDefaultAdmin = DEFAULT_SUPER_ADMINS.includes(u.email.toLowerCase());
                  const isCurrent = u.email.toLowerCase() === activeRoleEmail.toLowerCase();
                  return (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-semibold text-slate-800">{u.name}</td>
                      <td className="px-3 py-2.5 text-slate-600 font-mono text-[11px]">{u.email}</td>
                      <td className="px-3 py-2.5 text-brand-700 font-medium">{u.plant}</td>
                      <td className="px-3 py-2.5 text-slate-700">{u.role}</td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-2">
                        {!isCurrent && (
                          <button
                            type="button"
                            onClick={() => onSwitchRole(u)}
                            className="text-xs font-semibold text-brand-700 hover:underline"
                          >
                            Preview As
                          </button>
                        )}
                        {isCurrent && (
                          <span className="text-[11px] font-semibold text-emerald-700">Active</span>
                        )}
                        {!isDefaultAdmin && (
                          <button
                            type="button"
                            onClick={() => onRevokeUser(u.id)}
                            className="text-xs font-semibold text-rose-600 hover:underline"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
