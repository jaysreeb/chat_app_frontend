import type { User } from '../types';

type SidebarProps = {
  me: User | null;
  users: User[];
  selected: User | null;
  unreadCounts: Record<number, number>;
  status: string;
  onSelectUser: (user: User) => void;
  onLogout: () => void;
};

export function Sidebar({ me, users, selected, unreadCounts, status, onSelectUser, onLogout }: SidebarProps) {
  return (
    <aside className="sidebar">
      <header className="side-head">
        <div className="brand">
          <span className="mark mini">m</span>messages
        </div>
        <button className="logout" onClick={onLogout} title="Sign out">
          ↗
        </button>
      </header>

      <div className="me">
        <div className="avatar">{(me?.username || me?.email || 'Y').slice(0, 1).toUpperCase()}</div>
        <div>
          <b>{me?.username || me?.email || 'Your account'}</b>
          <small>{me?.email || 'Signed in'}</small>
        </div>
      </div>

      <div className="list-title">
        CONVERSATIONS <span>{users.length}</span>
      </div>

      <div className="user-list">
        {users.map(u => {
          const unread = unreadCounts[u.id] || 0;
          return (
            <button
              key={u.id}
              className={`user ${selected?.id === u.id ? 'active' : ''}`}
              onClick={() => onSelectUser(u)}
            >
              <div className="avatar">{u.username.slice(0, 1).toUpperCase()}</div>
              <div>
                <b>{u.username}</b>
                <small>{unread > 0 ? `${unread} new message${unread > 1 ? 's' : ''}` : 'Open conversation'}</small>
              </div>
              <span className="chevron">›</span>
            </button>
          );
        })}
        {!users.length && <p className="empty">No other users yet.</p>}
      </div>

      <footer>
        <i className={`dot ${status}`} />
        {status}
      </footer>
    </aside>
  );
}
