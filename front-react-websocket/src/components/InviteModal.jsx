import { useState, useEffect, useRef } from 'react';
import api from '../api/client';

export default function InviteModal({ roomId, onClose, onLeft }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [members, setMembers] = useState([]);
  const [allowHistory, setAllowHistory] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    api.get(`/rooms/${roomId}/members`)
      .then(({ data }) => setMembers(data))
      .catch(() => {});
  }, [roomId]);

  function handleQueryChange(e) {
    const val = e.target.value;
    setQuery(val);
    setError('');
    setSuccess('');
    clearTimeout(debounceRef.current);
    if (!val.trim()) { setSuggestions([]); return; }
    debounceRef.current = setTimeout(async () => {
      try {
        const { data } = await api.get(`/rooms/${roomId}/users/search?q=${encodeURIComponent(val)}`);
        setSuggestions(data);
      } catch { setSuggestions([]); }
    }, 300);
  }

  async function handleInvite(username) {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await api.post(`/rooms/${roomId}/invite`, { username, allowHistory });
      setSuccess(`Invitation envoyée à ${username}`);
      setQuery('');
      setSuggestions([]);
    } catch (err) {
      const msg = err.message || 'Erreur lors de l\'invitation';
      setError(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-5">Inviter dans le salon</h2>

        <div className="mb-5 relative">
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={handleQueryChange}
              placeholder="Rechercher un utilisateur..."
              autoFocus
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <button
              type="button"
              disabled={loading || !query.trim()}
              onClick={() => handleInvite(query.trim())}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
            >
              Inviter
            </button>
          </div>

          {suggestions.length > 0 && (
            <div className="absolute left-0 right-14 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 overflow-hidden">
              {suggestions.map((u) => (
                <button
                  key={u.id}
                  onClick={() => handleInvite(u.username)}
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

          {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
          {success && <p className="text-sm text-green-600 mt-2">{success}</p>}
        </div>

        <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer mb-4">
          <input
            type="checkbox"
            checked={allowHistory}
            onChange={(e) => setAllowHistory(e.target.checked)}
            className="rounded"
          />
          Voir l'historique dès l'invitation
        </label>

        {members.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Membres ({members.length})
            </p>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {members.map((m) => (
                <div key={m.user.id} className="flex items-center gap-2 px-1 py-1">
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                    style={{ backgroundColor: m.user.displayColor || '#4F46E5' }}
                  >
                    {m.user.username[0].toUpperCase()}
                  </div>
                  <span className="text-sm text-gray-700">{m.user.username}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-between items-center mt-4">
          <button
            onClick={async () => {
              try {
                await api.delete(`/rooms/${roomId}/leave`);
                onLeft();
              } catch (e) {
                setError(e.message || 'Impossible de quitter ce salon');
              }
            }}
            className="text-xs text-red-400 hover:text-red-600 transition"
          >
            Quitter le salon
          </button>
          <button
            onClick={onClose}
            className="text-sm text-gray-500 hover:text-gray-700 px-4 py-2 rounded-lg transition"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
