import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Search, Send, Trash2, UserPlus, Users, X } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { FriendRecord, FriendRequestRecord } from '../types/game';
import { CharacterAvatar } from '../characters/CharacterAvatar';

export const FriendsPage: React.FC = () => {
  const { user, characters, roomLobby, showToast } = useApp();
  const [friends, setFriends] = useState<FriendRecord[]>([]);
  const [incoming, setIncoming] = useState<FriendRequestRecord[]>([]);
  const [outgoing, setOutgoing] = useState<FriendRequestRecord[]>([]);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FriendRecord[]>([]);

  const loadFriends = async () => {
    if (!user) return;
    try {
      const res = await apiRequest<{
        friends: FriendRecord[];
        incoming: FriendRequestRecord[];
        outgoing: FriendRequestRecord[];
      }>('/friends');
      setFriends(res.friends);
      setIncoming(res.incoming);
      setOutgoing(res.outgoing);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadFriends();
  }, [user]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length < 2) return;
    const res = await apiRequest<{ users: FriendRecord[] }>(`/friends/search?q=${encodeURIComponent(query.trim())}`);
    setSearchResults(res.users);
  };

  const sendRequest = async (username: string) => {
    try {
      await apiRequest('/friends/request', {
        method: 'POST',
        body: JSON.stringify({ username }),
      });
      showToast(`Friend request sent to ${username}!`, 'success');
      await loadFriends();
    } catch (err: any) {
      showToast(err.message || 'Could not send request.', 'error');
    }
  };

  const respondRequest = async (requestId: number, accept: boolean) => {
    await apiRequest('/friends/respond', {
      method: 'POST',
      body: JSON.stringify({ requestId, accept }),
    });
    await loadFriends();
  };

  const removeFriend = async (friendId: number) => {
    await apiRequest(`/friends/${friendId}`, { method: 'DELETE' });
    await loadFriends();
  };

  const copyInvite = (username: string) => {
    if (!roomLobby) return;
    const link = `${window.location.origin}/join/${roomLobby.roomCode}`;
    navigator.clipboard.writeText(link).catch(() => undefined);
    showToast(`Copied invite link for ${username} (Room ${roomLobby.roomCode})!`, 'success');
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#101827] text-white">
        <Navbar />
        <main className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
          <Users className="w-12 h-12 text-[#19D3AE] mx-auto" />
          <h1 className="font-display text-3xl font-black">Friends & Social</h1>
          <p className="text-sm text-slate-400">Sign in to add friends, check online status, and invite players directly.</p>
          <Link to="/login" className="inline-block rounded-xl bg-[#19D3AE] px-6 py-3 text-sm font-black text-[#101827]">
            Log In
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#101827] text-white">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
        <h1 className="font-display text-3xl font-black text-white">Friends & Invites</h1>

        {/* Search Players */}
        <div className="rounded-3xl border border-white/10 bg-[#17223B]/70 p-5 space-y-4">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search players by username or nickname..."
                className="w-full rounded-xl border border-white/15 bg-[#101827] pl-10 pr-4 py-2.5 text-sm text-white outline-none focus:border-[#19D3AE]"
              />
            </div>
            <button type="submit" className="rounded-xl bg-[#19D3AE] px-5 py-2.5 text-sm font-black text-[#101827]">
              Search
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {searchResults.map((u) => (
                <div key={u.userId} className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#101827] p-3">
                  <div className="flex items-center gap-2.5">
                    <CharacterAvatar characterId={u.selectedCharacterId} characters={characters} size={36} />
                    <div>
                      <div className="text-sm font-bold text-white">{u.nickname}</div>
                      <div className="text-[11px] text-slate-400">@{u.username}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => sendRequest(u.username)}
                    className="flex items-center gap-1 rounded-xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 px-3 py-1.5 text-xs font-bold text-purple-200"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Incoming Requests */}
        {incoming.length > 0 && (
          <div className="rounded-3xl border border-[#FFC857]/30 bg-[#FFC857]/10 p-5 space-y-3">
            <h2 className="font-display text-lg font-black text-[#FFC857]">Incoming Requests ({incoming.length})</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {incoming.map((req) => (
                <div key={req.id} className="flex items-center justify-between rounded-2xl bg-[#101827] p-3">
                  <div className="flex items-center gap-2.5">
                    <CharacterAvatar characterId={req.senderCharacterId} characters={characters} size={36} />
                    <div>
                      <div className="text-sm font-bold text-white">{req.senderNickname}</div>
                      <div className="text-[11px] text-slate-400">@{req.senderUsername}</div>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => respondRequest(req.id, true)}
                      className="rounded-lg bg-[#19D3AE] p-2 text-[#101827]"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => respondRequest(req.id, false)}
                      className="rounded-lg bg-rose-500/20 p-2 text-rose-300"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Friends List */}
        <div className="rounded-3xl border border-white/10 bg-[#17223B]/60 p-5 space-y-4">
          <h2 className="font-display text-xl font-black text-white">Your Friends ({friends.length})</h2>
          {friends.length === 0 ? (
            <p className="text-sm text-slate-400">No friends added yet. Search above to send your first request!</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {friends.map((f) => (
                <div key={f.userId} className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#101827] p-3.5">
                  <div className="flex items-center gap-3">
                    <CharacterAvatar characterId={f.selectedCharacterId} characters={characters} size={42} />
                    <div>
                      <div className="text-sm font-bold text-white">{f.nickname}</div>
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <span className={`w-2 h-2 rounded-full ${f.isOnline ? 'bg-[#19D3AE]' : 'bg-slate-500'}`} />
                        <span className="text-slate-400">{f.isOnline ? 'Online' : 'Offline'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {roomLobby && (
                      <button
                        type="button"
                        onClick={() => copyInvite(f.nickname)}
                        className="flex items-center gap-1 rounded-xl bg-[#19D3AE]/15 px-3 py-1.5 text-xs font-bold text-[#19D3AE]"
                      >
                        <Send className="w-3 h-3" /> Invite
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeFriend(f.userId)}
                      className="rounded-lg p-1.5 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {outgoing.length > 0 && (
            <div className="text-xs text-slate-400 pt-2">
              Pending outgoing requests: {outgoing.map((o) => `@${o.receiverUsername}`).join(', ')}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
