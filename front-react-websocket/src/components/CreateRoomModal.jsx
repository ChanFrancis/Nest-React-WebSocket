import { useState, useRef } from 'react';
import api from '../api/client';

export default function CreateRoomModal({ onClose, onCreated }) {
  const [name, setName] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [allowHistory, setAllowHistory] = useState(true);
  const [inviteInput, setInviteInput] = useState('');
  const [inviteUsernames, setInviteUsernames] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef(null);

  function handleInviteInputChange(e) {
    const val = e.target.value;
    setInviteInput(val);
    clearTimeout(debounceRef.current);
    if (!val.trim()) { setSuggestions([]); return; }
    debounceRef.current = setTimeout(async () => {
      try {
        const { data } = await api.get(`/rooms/users/search?q=${encodeURIComponent(val)}`);
        setSuggestions(data.filter((u) => !inviteUsernames.includes(u.username)));
      } catch { setSuggestions([]); }
    }, 300);
  }

  function addInvite(username) {
    const u = username || inviteInput.trim();
    if (!u || inviteUsernames.includes(u)) return;
    setInviteUsernames((prev) => [...prev, u]);
    setInviteInput('');
    setSuggestions([]);
  }

  function removeInvite(username) {
    setInviteUsernames((prev) => prev.filter((u) => u !== username));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/rooms', {
        name: name.trim(),
        isPublic,
        allowHistory,
        inviteUsernames: inviteUsernames.length ? inviteUsernames : undefined,
      });
      onCreated(data);
      onClose();
    } catch (err) {
      setError(err.message || 'Erreur lors de la création');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-5">Créer un salon</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom du salon</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ex: général"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              autoFocus
            />
          </div>

          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="rounded"
              />
              Salon public
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={allowHistory}
                onChange={(e) => setAllowHistory(e.target.checked)}
                className="rounded"
              />
              Historique visible dès le début
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Inviter des utilisateurs
            </label>
            <div className="relative">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inviteInput}
                  onChange={handleInviteInputChange}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addInvite())}
                  placeholder="Rechercher un utilisateur..."
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
                <button
                  type="button"
                  onClick={() => addInvite()}
                  disabled={!inviteInput.trim()}
                  className="bg-gray-100 hover:bg-gray-200 disabled:opacity-40 text-gray-700 px-3 py-2 rounded-lg text-sm transition"
                >
                  Ajouter
                </button>
              </div>

              {suggestions.length > 0 && (
                <div className="absolute left-0 right-20 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 overflow-hidden">
                  {suggestions.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => addInvite(u.username)}
                      className="w-full flex items-center gap-2 px-3 py-2 hover:bg-indigo-50 text-left transition"
                    >
                      <div
                        className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{ backgroundColor: u.displayColor || '#4F46E5' }}
                      >
                        {u.username[0].toUpperCase()}
                      </div>
                      <span className="text-sm text-gray-700">{u.username}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {inviteUsernames.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {inviteUsernames.map((u) => (
                  <span
                    key={u}
                    className="flex items-center gap-1 bg-indigo-100 text-indigo-700 text-xs px-2 py-1 rounded-full"
                  >
                    {u}
                    <button
                      type="button"
                      onClick={() => removeInvite(u)}
                      className="hover:text-indigo-900 font-bold"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="text-sm text-gray-500 hover:text-gray-700 px-4 py-2 rounded-lg transition"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-sm font-medium px-5 py-2 rounded-lg transition"
            >
              {loading ? 'Création...' : 'Créer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
