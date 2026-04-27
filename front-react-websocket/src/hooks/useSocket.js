import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_API_URL || 'http://localhost:3005';

export function useSocket() {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('WebSocket connecté');
      setConnected(true);
    });
    socket.on('disconnect', () => {
      console.log('WebSocket déconnecté');
      setConnected(false);
    });
    socket.on('error', (err) => console.error('WebSocket erreur:', err));

    return () => {
      socket.disconnect();
      setConnected(false);
    };
  }, []);

  return { socketRef, connected };
}
