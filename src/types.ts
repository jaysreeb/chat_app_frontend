export type User = {
  id: number;
  username: string;
  email?: string;
};

export type ChatMessage = {
  id?: number;
  from?: number;
  content: string;
  timeStamp?: string;
  outgoing?: boolean;
  status?: string;
};

// Maps a contact's user ID to their specific message history
export type MessageThreadMap = Record<number, ChatMessage[]>;

export function parseUsers(data: unknown): User[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && Array.isArray((data as { users?: User[] }).users)) {
    return (data as { users: User[] }).users;
  }
  return [];
}
