import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthForm } from './components/AuthForm';
import { ChatWindow } from './components/ChatWindow';
import { Sidebar } from './components/Sidebar';
import { parseUsers } from './types';
import type { MessageThreadMap, User } from './types';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const WS = import.meta.env.VITE_WS_URL || 'ws://localhost:3000';

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [selected, setSelected] = useState<User | null>(null);
  const [threads, setThreads] = useState<MessageThreadMap>({});
  const [unreadCounts, setUnreadCounts] = useState<Record<number, number>>({});
  const [status, setStatus] = useState('disconnected');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const socket = useRef<WebSocket | null>(null);
  // Keep a ref to selected user so WebSocket callbacks always know who is currently open
  const selectedIdRef = useRef<number | null>(null);
  selectedIdRef.current = selected?.id ?? null;

  const disconnect = useCallback(() => {
    socket.current?.close();
    socket.current = null;
    setStatus('disconnected');
  }, []);

  const loadUsers = useCallback(async (accessToken: string) => {
    const res = await fetch(`${API}/api/users`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      credentials: 'include',
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || 'Could not load users');

    const list = parseUsers(body);
    setUsers(list);
    setSelected(current =>
      current && list.some(u => u.id === current.id) ? list.find(u => u.id === current.id)! : list[0] || null
    );
  }, []);

  const connect = useCallback((accessToken: string) => {
    disconnect();
    setStatus('connecting');
    const ws = new WebSocket(`${WS}/?token=${encodeURIComponent(accessToken)}`);
    socket.current = ws;

    ws.onopen = () => setStatus('connected');

    ws.onmessage = event => {
      try {
        const msg = JSON.parse(String(event.data));

        if (msg.type === 'message' && typeof msg.from === 'number') {
          const senderId = msg.from;
          // Route message strictly to the sender's thread
          setThreads(old => ({
            ...old,
            [senderId]: [
              ...(old[senderId] || []),
              { id: msg.id, from: senderId, content: msg.content, timeStamp: msg.timeStamp || msg.timestamp },
            ],
          }));

          // Increment unread badge if user is viewing a different chat
          if (selectedIdRef.current !== senderId) {
            setUnreadCounts(old => ({ ...old, [senderId]: (old[senderId] || 0) + 1 }));
          }
        } else if (msg.type === 'queued' || msg.type === 'delivered') {
          // Update delivery status across threads where the outgoing message lives
          setThreads(old => {
            const updated: MessageThreadMap = {};
            for (const [idStr, list] of Object.entries(old)) {
              const userId = Number(idStr);
              const idx = [...list]
                .map((m, index) => ({ m, index }))
                .reverse()
                .find(x => x.m.outgoing && x.m.content === msg.content)?.index;

              updated[userId] =
                idx === undefined
                  ? list
                  : list.map((m, index) => (index === idx ? { ...m, id: msg.id ?? m.id, status: msg.type } : m));
            }
            return updated;
          });
          setNotice(msg.type === 'queued' ? 'Message queued for delivery.' : 'Message sent.');
        } else if (msg.type === 'info') {
          setNotice(msg.message || '');
        } else if (msg.type === 'error') {
          setError(msg.message || 'WebSocket error');
        }
      } catch {
        setError('Could not read server message.');
      }
    };

    ws.onerror = () => setError('WebSocket connection error.');
    ws.onclose = () => {
      if (socket.current === ws) {
        socket.current = null;
        setStatus('disconnected');
      }
    };
  }, [disconnect]);

  const startSession = useCallback(async (accessToken: string, user?: User) => {
    setToken(accessToken);
    setMe(user || null);
    await loadUsers(accessToken);
    connect(accessToken);
  }, [connect, loadUsers]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API}/api/auth/refresh`, { method: 'POST', credentials: 'include' });
        const body = await res.json().catch(() => ({}));
        if (res.ok && body.accessToken && !cancelled) {
          const user = body.user
            ? { id: body.user.id, email: body.user.email, username: body.user.username || body.user.email }
            : undefined;
          await startSession(body.accessToken, user);
        }
      } catch {
        /* No valid refresh cookie; remain on sign-in screen. */
      }
    })();
    return () => {
      cancelled = true;
      disconnect();
    };
  }, [disconnect, startSession]);

  async function handleLogout() {
    try {
      await fetch(`${API}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch {
      /* Clear local state regardless */
    }
    disconnect();
    setToken(null);
    setMe(null);
    setUsers([]);
    setSelected(null);
    setThreads({});
    setUnreadCounts({});
  }

  function handleSelectUser(user: User) {
    setSelected(user);
    setError('');
    setNotice('');
    setUnreadCounts(old => ({ ...old, [user.id]: 0 }));
  }

  function handleSendMessage(content: string) {
    if (!selected || socket.current?.readyState !== WebSocket.OPEN) return;

    socket.current.send(JSON.stringify({ type: 'message', to: selected.id, content }));
    setThreads(old => ({
      ...old,
      [selected.id]: [
        ...(old[selected.id] || []),
        { content, outgoing: true, status: 'sent', timeStamp: new Date().toISOString() },
      ],
    }));
    setError('');
  }

  if (!token) {
    return <AuthForm apiUrl={API} onSuccess={startSession} />;
  }

  return (
    <main className="layout">
      <Sidebar
        me={me}
        users={users}
        selected={selected}
        unreadCounts={unreadCounts}
        status={status}
        onSelectUser={handleSelectUser}
        onLogout={handleLogout}
      />
      <ChatWindow
        selected={selected}
        messages={selected ? threads[selected.id] || [] : []}
        status={status}
        error={error}
        notice={notice}
        onSendMessage={handleSendMessage}
      />
    </main>
  );
}
