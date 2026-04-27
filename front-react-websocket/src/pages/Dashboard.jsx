import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import ChatArea from '../components/ChatArea';
import CreateRoomModal from '../components/CreateRoomModal';
import ProfileModal from '../components/ProfileModal';
import InvitationsBanner from '../components/InvitationsBanner';
import InviteModal from '../components/InviteModal';
import { useSocket } from '../hooks/useSocket';

export default function Dashboard() {
  const { user, logout, setUser } = useAuth();
  const navigate = useNavigate();
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [selectedRoomName, setSelectedRoomName] = useState(null);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [sidebarRefresh, setSidebarRefresh] = useState(0);

  const { socketRef, connected } = useSocket();
  const [unreadCounts, setUnreadCounts] = useState({});
  const selectedRoomIdRef = useRef(selectedRoomId);

  useEffect(() => {
    selectedRoomIdRef.current = selectedRoomId;
    if (selectedRoomId) {
      setUnreadCounts((prev) => ({ ...prev, [selectedRoomId]: 0 }));
    }
  }, [selectedRoomId]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !connected) return;
    const handler = (msg) => {
      if (msg.roomId !== selectedRoomIdRef.current) {
        setUnreadCounts((prev) => ({ ...prev, [msg.roomId]: (prev[msg.roomId] || 0) + 1 }));
      }
    };
    socket.on('newMessage', handler);
    return () => socket.off('newMessage', handler);
  }, [socketRef, connected]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  function handleRoomCreated(room) {
    setSidebarRefresh((n) => n + 1);
    setSelectedRoomId(room.id);
    setSelectedRoomName(room.name);
  }

  function handleInvitationAccepted(roomId, roomName) {
    setSidebarRefresh((n) => n + 1);
    setSelectedRoomId(roomId);
    setSelectedRoomName(roomName ?? null);
  }

  function handleProfileUpdated(updatedUser) {
    setUser((prev) => ({ ...prev, ...updatedUser }));
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {showCreateRoom && (
        <CreateRoomModal
          onClose={() => setShowCreateRoom(false)}
          onCreated={handleRoomCreated}
        />
      )}
      {showProfile && (
        <ProfileModal
          user={user}
          onClose={() => setShowProfile(false)}
          onUpdated={handleProfileUpdated}
        />
      )}
      {showInvite && selectedRoomId && (
        <InviteModal
          roomId={selectedRoomId}
          onClose={() => setShowInvite(false)}
          onLeft={() => {
            setShowInvite(false);
            setSelectedRoomId(null);
            setSelectedRoomName(null);
            setSidebarRefresh((n) => n + 1);
          }}
        />
      )}

      <Sidebar
        selectedRoomId={selectedRoomId}
        onSelectRoom={(id, name) => { setSelectedRoomId(id); setSelectedRoomName(name); }}
        onCreateRoom={() => setShowCreateRoom(true)}
        refresh={sidebarRefresh}
        socketRef={socketRef}
        connected={connected}
        unreadCounts={unreadCounts}
      />

      <div className="relative flex-1 flex flex-col overflow-hidden">
        <div className="flex justify-between items-center px-6 py-3 bg-white border-b shadow-sm shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-gray-700">
              {selectedRoomName ? `# ${selectedRoomName}` : 'Sélectionne un salon'}
            </span>
            {selectedRoomId && (
              <button
                onClick={() => setShowInvite(true)}
                className="text-xs text-indigo-500 hover:text-indigo-700 border border-indigo-300 hover:border-indigo-500 px-2 py-1 rounded-lg transition"
              >
                + Inviter
              </button>
            )}
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowProfile(true)}
              className="flex items-center gap-2 hover:opacity-80 transition"
            >
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                style={{ backgroundColor: user?.displayColor || '#4F46E5' }}
              >
                {user?.username?.[0]?.toUpperCase()}
              </div>
              <span className="text-sm text-gray-600">{user?.username}</span>
            </button>
            <button
              onClick={handleLogout}
              className="text-sm text-red-500 hover:text-red-600 transition"
            >
              Déconnexion
            </button>
          </div>
        </div>

        <InvitationsBanner
          socketRef={socketRef}
          connected={connected}
          onAccepted={handleInvitationAccepted}
        />

        <ChatArea roomId={selectedRoomId} socketRef={socketRef} connected={connected} />
      </div>
    </div>
  );
}
