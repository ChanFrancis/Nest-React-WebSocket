import { useEffect, useState } from 'react';
import api from '../api/client';

export default function Sidebar({ selectedRoomId, onSelectRoom, onCreateRoom, refresh, socketRef, connected, unreadCounts = {} }) {
  const [publicRooms, setPublicRooms] = useState([]);
  const [myRooms, setMyRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRooms();
  }, [refresh]);

  useEffect(() => {
    const socket = socketRef?.current;
    if (!socket || !connected) return;
    const handler = (room) => {
      setPublicRooms((prev) => prev.some((r) => r.id === room.id) ? prev : [...prev, room]);
    };
    socket.on('publicRoomCreated', handler);
    return () => socket.off('publicRoomCreated', handler);
  }, [socketRef, connected]);

  async function fetchRooms() {
    setLoading(true);
    try {
      const [pub, mine] = await Promise.all([
        api.get('/rooms/public'),
        api.get('/rooms/mine'),
      ]);
      setPublicRooms(pub.data);
      setMyRooms(mine.data);
    } catch (e) {
      console.error('Erreur chargement salons:', e);
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin(roomId, roomName) {
    try {
      await api.post(`/rooms/${roomId}/join`);
      await fetchRooms();
      onSelectRoom(roomId, roomName);
    } catch (e) {
      if (e.response?.data?.statusCode === 409) {
        onSelectRoom(roomId, roomName);
      } else {
        console.error('Erreur join:', e);
      }
    }
  }

  const myRoomIds = new Set(myRooms.map((r) => r.id));

  return (
    <div className="w-64 bg-gray-900 text-white flex flex-col h-screen">
      <div className="p-4 border-b border-gray-700">
        <h2 className="text-lg font-bold">Chat</h2>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-3">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            Mes salons
          </p>
          {loading ? (
            <p className="text-gray-500 text-sm">Chargement...</p>
          ) : myRooms.length === 0 ? (
            <p className="text-gray-500 text-sm italic">Aucun salon</p>
          ) : (
            myRooms.map((room) => (
              <button
                key={room.id}
                onClick={() => onSelectRoom(room.id, room.name)}
                className={`w-full text-left px-3 py-2 rounded-lg mb-1 text-sm transition flex items-center gap-2 ${
                  selectedRoomId === room.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-300 hover:bg-gray-700'
                }`}
              >
                <span>{room.isPublic ? '#' : '🔒'}</span>
                <span className="truncate flex-1">{room.name}</span>
                {unreadCounts[room.id] > 0 && (
                  <span className="bg-indigo-400 text-white text-xs font-bold px-1.5 py-0.5 rounded-full shrink-0">
                    {unreadCounts[room.id]}
                  </span>
                )}
              </button>
            ))
          )}
        </div>

        <div className="p-3">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            Salons publics
          </p>
          {loading ? (
            <p className="text-gray-500 text-sm">Chargement...</p>
          ) : publicRooms.length === 0 ? (
            <p className="text-gray-500 text-sm italic">Aucun salon public</p>
          ) : (
            publicRooms.map((room) => {
              const isMember = myRoomIds.has(room.id);
              return (
                <div
                  key={room.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg mb-1 text-sm ${
                    selectedRoomId === room.id ? 'bg-indigo-600' : 'hover:bg-gray-700'
                  }`}
                >
                  <button
                    onClick={() => isMember ? onSelectRoom(room.id, room.name) : handleJoin(room.id, room.name)}
                    className="flex-1 text-left text-gray-300 truncate"
                  >
                    # {room.name}
                  </button>
                  {!isMember && (
                    <button
                      onClick={() => handleJoin(room.id, room.name)}
                      className="text-xs text-indigo-400 hover:text-indigo-300 ml-2 shrink-0"
                    >
                      Rejoindre
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="p-4 border-t border-gray-700">
        <button
          onClick={onCreateRoom}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium py-2 px-4 rounded-lg transition"
        >
          + Nouveau salon
        </button>
      </div>
    </div>
  );
}
