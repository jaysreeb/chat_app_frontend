import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { ChatMessage, User } from '../types';

type ChatWindowProps = {
  selected: User | null;
  messages: ChatMessage[];
  status: string;
  error: string;
  notice: string;
  onSendMessage: (content: string) => void;
};

export function ChatWindow({ selected, messages, status, error, notice, onSendMessage }: ChatWindowProps) {
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, selected?.id]);

  if (!selected) {
    return (
      <section className="chat">
        <div className="empty-chat">
          <div className="spark">✳</div>
          <h2>Your conversations, simplified.</h2>
          <p>Select someone from the sidebar to start chatting.</p>
        </div>
      </section>
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const content = draft.trim();
    if (!content || status !== 'connected') return;
    onSendMessage(content);
    setDraft('');
  }

  return (
    <section className="chat">
      <header className="chat-head">
        <div className="avatar">{selected.username.slice(0, 1).toUpperCase()}</div>
        <div>
          <b>{selected.username}</b>
          <small>Conversation</small>
        </div>
        <span className={`ws-status ${status}`}>{status}</span>
      </header>

      <div className="messages">
        <div className="intro">
          <div className="avatar big">{selected.username.slice(0, 1).toUpperCase()}</div>
          <h2>{selected.username}</h2>
          <p>This is the beginning of your conversation.</p>
        </div>

        {messages.map((m, i) => (
          <div key={`${m.id ?? 'local'}-${i}`} className={`message-row ${m.outgoing ? 'mine' : ''}`}>
            <div className="bubble">
              <p>{m.content}</p>
              <small>
                {m.timeStamp ? new Date(m.timeStamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                {m.outgoing && m.status ? ` · ${m.status}` : ''}
              </small>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form className="composer" onSubmit={handleSubmit}>
        <input
          value={draft}
          onChange={e => setDraft(e.target.value)}
          placeholder={status === 'connected' ? 'Write a message…' : 'Waiting for connection…'}
          disabled={status !== 'connected'}
        />
        <button disabled={!draft.trim() || status !== 'connected'} aria-label="Send">
          ↑
        </button>
      </form>

      {(error || notice) && <p className={`feedback ${error ? 'error' : ''}`}>{error || notice}</p>}
    </section>
  );
}
