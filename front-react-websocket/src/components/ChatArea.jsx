import { useEffect, useRef, useState, useCallback } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';


const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

function groupReactions(reactions) {
  const map = {};
  for (const r of reactions) {
    if (!map[r.emoji]) map[r.emoji] = [];
    map[r.emoji].push({ id: r.user?.id, username: r.user?.username });
  }
  return map;
}

export default function ChatArea({ roomId, socketRef, connected }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typingUsers, setTypingUsers] = useState([]);
  const [pickerMsgId, setPickerMsgId] = useState(null);
  const bottomRef = useRef(null);
  const typingTimersRef = useRef({});

  const fetchMessages = useCallback(async () => {
    try {
      const { data } = await api.get(`/rooms/${roomId}/messages`);
      setMessages(data);
    } catch (e) {
      console.error('Erreur chargement messages:', e);
    }
  }, [roomId]);

  useEffect(() => {
    if (!roomId) return;
    setMessages([]);
    setPickerMsgId(null);
    setTypingUsers([]);
    fetchMessages();
    socketRef.current?.emit('joinRoom', { roomId });
  }, [roomId, fetchMessages, socketRef]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !connected) return;

    const handleNewMessage = (msg) => setMessages((prev) => [...prev, msg]);

    const handleUserTyping = ({ userId, username }) => {
      if (userId === user?.id) return;
      setTypingUsers((prev) => prev.some((u) => u.id === userId) ? prev : [...prev, { id: userId, username }]);
      clearTimeout(typingTimersRef.current[userId]);
      typingTimersRef.current[userId] = setTimeout(() => {
        setTypingUsers((prev) => prev.filter((u) => u.id !== userId));
      }, 8000);
    };

    const handleUserStoppedTyping = ({ userId }) => {
      clearTimeout(typingTimersRef.current[userId]);
      delete typingTimersRef.current[userId];
      setTypingUsers((prev) => prev.filter((u) => u.id !== userId));
    };

    const handleReactionUpdated = ({ action, emoji, reaction, messageId, userId: removedUserId }) => {
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.id !== messageId) return msg;
          let reactions = [...msg.reactions];
          if (action === 'added') {
            reactions = [...reactions, {
              id: reaction.id,
              emoji: reaction.emoji,
              user: { id: reaction.userId, username: reaction.user?.username },
            }];
          } else if (action === 'removed') {
            reactions = reactions.filter((r) => !(r.emoji === emoji && r.user?.id === removedUserId));
          } else if (action === 'updated') {
            reactions = reactions.map((r) =>
              r.user?.id === reaction.userId
                ? { ...r, emoji: reaction.emoji, user: { id: reaction.userId, username: reaction.user?.username } }
                : r
            );
          }
          return { ...msg, reactions };
        })
      );
    };

    const handleMessageDeleted = ({ messageId }) => {
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    };

    socket.on('newMessage', handleNewMessage);
    socket.on('userTyping', handleUserTyping);
    socket.on('userStoppedTyping', handleUserStoppedTyping);
    socket.on('reactionUpdated', handleReactionUpdated);
    socket.on('messageDeleted', handleMessageDeleted);

    return () => {
      socket.off('newMessage', handleNewMessage);
      socket.off('userTyping', handleUserTyping);
      socket.off('userStoppedTyping', handleUserStoppedTyping);
      socket.off('reactionUpdated', handleReactionUpdated);
      socket.off('messageDeleted', handleMessageDeleted);
    };
  }, [socketRef, connected, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function handleInputChange(e) {
    const val = e.target.value;
    setInput(val);
    if (val.trim()) {
      socketRef.current?.emit('typing', { roomId });
    } else {
      socketRef.current?.emit('stopTyping', { roomId });
    }
  }

  function handleSend(e) {
    e.preventDefault();
    const content = input.trim();
    if (!content) return;
    setInput('');
    socketRef.current?.emit('stopTyping', { roomId });
    socketRef.current?.emit('sendMessage', { roomId, content });
  }

  function toggleReaction(messageId, emoji) {
    socketRef.current?.emit('toggleReaction', { messageId, emoji });
    setPickerMsgId(null);
  }

  async function handleDelete(messageId) {
    try {
      await api.delete(`/rooms/${roomId}/messages/${messageId}`);
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    } catch (e) {
      console.error('Erreur suppression:', e);
    }
  }

  if (!roomId) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400">
        Sélectionne un salon pour commencer
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden" onClick={() => setPickerMsgId(null)}>
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
        {messages.map((msg) => {
          const isMe = msg.author?.id === user?.id;
          const grouped = groupReactions(msg.reactions || []);

          return (
            <div key={msg.id} className={`flex gap-3 group ${isMe ? 'flex-row-reverse' : ''}`}>
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                style={{ backgroundColor: msg.author?.displayColor || '#4F46E5' }}
              >
                {msg.author?.username?.[0]?.toUpperCase()}
              </div>

              <div className={`max-w-xs lg:max-w-md flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                {!isMe && (
                  <span className="text-xs text-gray-500 mb-1">{msg.author?.username}</span>
                )}

                <div className="relative">
                  <div
                    className={`px-4 py-2 rounded-2xl text-sm break-words ${
                      isMe
                        ? 'bg-indigo-600 text-white rounded-tr-sm'
                        : 'bg-white text-gray-800 shadow-sm rounded-tl-sm'
                    }`}
                  >
                    {msg.content}
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setPickerMsgId((id) => (id === msg.id ? null : msg.id));
                    }}
                    className={`absolute top-1 ${isMe ? '-left-7' : '-right-7'} opacity-0 group-hover:opacity-100 transition text-gray-400 hover:text-gray-600 text-sm`}
                  >
                    😊
                  </button>
                  {isMe && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(msg.id); }}
                      className={`absolute -top-2 ${isMe ? '-left-5' : '-right-5'} opacity-0 group-hover:opacity-100 transition text-gray-300 hover:text-red-400 text-xs`}
                      title="Supprimer"
                    >
                      ✕
                    </button>
                  )}

                  {pickerMsgId === msg.id && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute z-10 top-8 ${isMe ? 'right-0' : 'left-0'} bg-white border border-gray-200 rounded-xl shadow-lg px-2 py-1 flex gap-1`}
                    >
                      {EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          onClick={() => toggleReaction(msg.id, emoji)}
                          className="text-lg hover:scale-125 transition-transform"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {Object.keys(grouped).length > 0 && (
                  <div className={`flex flex-wrap gap-1 mt-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                    {Object.entries(grouped).map(([emoji, users]) => {
                      const iReacted = users.some((u) => u.id === user?.id);
                      const names = users.map((u) => u.username).filter(Boolean).join(', ');
                      return (
                        <div key={emoji} className="relative group/rxn">
                          <button
                            onClick={() => toggleReaction(msg.id, emoji)}
                            className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border transition ${
                              iReacted
                                ? 'bg-indigo-100 border-indigo-300 text-indigo-700'
                                : 'bg-gray-100 border-gray-200 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            {emoji} {users.length}
                          </button>
                          {names && (
                            <div className="absolute bottom-full left-0 mb-1 hidden group-hover/rxn:block bg-gray-800 text-white text-xs rounded-lg px-2 py-1 whitespace-nowrap z-20 pointer-events-none">
                              {names}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <span className="text-xs text-gray-400 mt-1">
                  {new Date(msg.createdAt).toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {typingUsers.length > 0 && (
        <div className="px-6 pb-1 text-xs text-gray-400 italic">
          {typingUsers.length === 1
            ? `${typingUsers[0].username} est en train d'écrire...`
            : 'Plusieurs personnes sont en train d\'écrire...'}
        </div>
      )}

      <form onSubmit={handleSend} className="px-6 py-4 bg-white border-t flex gap-3">
        <input
          type="text"
          value={input}
          onChange={handleInputChange}
          placeholder="Envoie un message..."
          className="flex-1 border border-gray-300 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white px-5 py-2 rounded-xl text-sm font-medium transition"
        >
          Envoyer
        </button>
      </form>
    </div>
  );
}
