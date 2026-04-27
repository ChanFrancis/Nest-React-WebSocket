import { useEffect, useState, useCallback } from 'react';
import api from '../api/client';

export default function InvitationsBanner({ socketRef, connected, onAccepted }) {
  const [invitations, setInvitations] = useState([]);

  const fetchInvitations = useCallback(async () => {
    try {
      const { data } = await api.get('/rooms/invitations');
      setInvitations(data);
    } catch (e) {
      console.error('Erreur chargement invitations:', e);
    }
  }, []);

  useEffect(() => {
    fetchInvitations();
  }, [fetchInvitations]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !connected) return;

    const handleNewInvitation = (invitation) => {
      setInvitations((prev) => [...prev, invitation]);
    };

    socket.on('newInvitation', handleNewInvitation);
    return () => socket.off('newInvitation', handleNewInvitation);
  }, [socketRef, connected]);

  async function handleAccept(invitationId, roomName) {
    try {
      const { data } = await api.post(`/rooms/invitations/${invitationId}/accept`);
      setInvitations((prev) => prev.filter((inv) => inv.id !== invitationId));
      onAccepted(data.roomId, roomName);
    } catch (e) {
      console.error('Erreur acceptation:', e);
    }
  }

  function handleDismiss(invitationId) {
    setInvitations((prev) => prev.filter((inv) => inv.id !== invitationId));
  }

  if (invitations.length === 0) return null;

  return (
    <div className="absolute top-14 right-4 z-40 space-y-2 w-72">
      {invitations.map((inv) => (
        <div
          key={inv.id}
          className="bg-white border border-indigo-200 rounded-xl shadow-lg px-4 py-3 flex items-center justify-between gap-3"
        >
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-800 truncate">
              Invitation : <span className="text-indigo-600">{inv.room?.name}</span>
            </p>
            <p className="text-xs text-gray-500">de {inv.inviterUser?.username}</p>
          </div>
          <div className="flex gap-1 shrink-0">
            <button
              onClick={() => handleAccept(inv.id, inv.room?.name)}
              className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white px-2 py-1 rounded-lg transition"
            >
              Accepter
            </button>
            <button
              onClick={() => handleDismiss(inv.id)}
              className="text-xs text-gray-400 hover:text-gray-600 px-1"
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
