import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';

interface UserInfo {
  id: number;
  name: string;
  role?: string;
}

interface OtherUser {
  id: number;
  name: string;
  role?: string;
}

interface Conversation {
  id: number;
  other_user: OtherUser;
  last_message: string;
  last_time: string;
  unread_count: number;
}

interface Message {
  id: number;
  sender_id: number;
  receiver_id: number;
  content: string;
  created_at: string;
}

function formatRelativeTime(dateStr: string): string {
  try {
    const now = new Date();
    const target = new Date(dateStr);
    const diff = now.getTime() - target.getTime();
    if (diff < 0) return '刚刚';
    const seconds = Math.floor(diff / 1000);
    if (seconds < 60) return '刚刚';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}分钟前`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}小时前`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}天前`;
    return target.toLocaleDateString('zh-CN');
  } catch {
    return '';
  }
}
function formatMessageTime(dateStr: string): string {
  try {
    const now = new Date();
    const target = new Date(dateStr);
    const isToday =
      now.getFullYear() === target.getFullYear() &&
      now.getMonth() === target.getMonth() &&
      now.getDate() === target.getDate();
    if (isToday) {
      return `${String(target.getHours()).padStart(2, '0')}:${String(target.getMinutes()).padStart(2, '0')}`;
    }
    return formatRelativeTime(dateStr);
  } catch {
    return '';
  }
}

const avatarColors = [
  'bg-blue-500/20 text-blue-600',
  'bg-purple-500/20 text-purple-600',
  'bg-emerald-500/20 text-emerald-600',
  'bg-amber-500/20 text-amber-600',
  'bg-pink-500/20 text-pink-600',
  'bg-indigo-500/20 text-indigo-600',
];
const getAvatarColor = (id: number) => avatarColors[id % avatarColors.length];

const Messages: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [filteredConversations, setFilteredConversations] = useState<Conversation[]>([]);
  const [selectedOther, setSelectedOther] = useState<OtherUser | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(false);
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [banModal, setBanModal] = useState<{ show: boolean; email: string; phone: string } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollingRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const raw = localStorage.getItem('campus_user');
    if (!raw) { navigate('/user/login'); return; }
    try { setUser(JSON.parse(raw)); } catch { navigate('/user/login'); }
  }, [navigate]);

  const fetchConvos = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/messages/conversations?user_id=' + user.id);
      const data = await res.json();
      const list = (data.conversations || []).map((c: any) => ({
        ...c, other_user: c.otherUser || c.other_user || { id: c.other_id, name: '未知', role: '' },
      }));
      setConversations(list);
      setFilteredConversations(list);
    } catch {}
  }, [user]);

  useEffect(() => { fetchConvos(); }, [fetchConvos]);

  useEffect(() => {
    if (!searchText) { setFilteredConversations(conversations); return; }
    setFilteredConversations(conversations.filter(c => c.other_user?.name?.includes(searchText)));
  }, [searchText, conversations]);

  useEffect(() => {
    const toId = searchParams.get('to');
    if (!toId || !user) return;
    const found = conversations.find(c => (c.other_user?.id || c.id) === Number(toId));
    if (found) { setSelectedOther(found.other_user); setMobileShowChat(true); fetchMsgs(found.other_user.id); }
    else {
      fetch('/api/users/' + toId + '/profile').then(r => r.json()).then(u => {
        if (u?.id) { setSelectedOther({ id: u.id, name: u.name, role: u.role }); setMobileShowChat(true); fetchMsgs(u.id); }
      }).catch(() => {});
    }
  }, [conversations, searchParams, user]);

  const fetchMsgs = async (otherId: number) => {
    if (!user) return;
    try {
      const res = await fetch('/api/messages?user_id=' + user.id + '&other_id=' + otherId);
      const data = await res.json();
      setMessages(data.messages || []);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch {}
  };

  useEffect(() => {
    if (pollingRef.current) clearInterval(pollingRef.current);
    if (selectedOther?.id) {
      pollingRef.current = window.setInterval(() => fetchMsgs(selectedOther.id), 5000);
    }
    return () => { if (pollingRef.current) clearInterval(pollingRef.current); };
  }, [selectedOther?.id]);

  const showBanIfNeeded = (res: Response, data: any) => {
    if (res.status === 403 && user) {
      fetch('/api/users/' + user.id + '/check-status').then(r => r.json()).then(info => {
        setBanModal({ show: true, email: info.contact_email || '', phone: info.contact_phone || '' });
      }).catch(() => {
        setBanModal({ show: true, email: '', phone: '' });
      });
      return true;
    }
    return false;
  };

  const sendMsg = async () => {
    if (!inputText.trim() || !user || !selectedOther) return;
    try {
      const res = await fetch('/api/messages', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender_id: user.id, receiver_id: selectedOther.id, content: inputText.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setInputText('');
        fetchMsgs(selectedOther.id);
        fetchConvos();
      } else if (!showBanIfNeeded(res, data)) {
        alert(data.message || '发送失败');
      }
    } catch {}
  };

  const handleKey = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); } };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !selectedOther) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.success && data.url) {
        const msgRes = await fetch('/api/messages', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sender_id: user.id, receiver_id: selectedOther.id, content: `[img]${data.url}[/img]` }),
        });
        const msgData = await msgRes.json();
        if (msgData.success) {
          fetchMsgs(selectedOther.id);
          fetchConvos();
        } else if (!showBanIfNeeded(msgRes, msgData)) {
          alert(msgData.message || '发送失败');
        }
      }
    } catch {} finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const isImageMsg = (content: string) => content.startsWith('[img]') && content.endsWith('[/img]');
  const getImageUrl = (content: string) => content.slice(5, -6);

  const renderMsgContent = (m: Message) => {
    if (isImageMsg(m.content)) {
      return (
        <img
          src={getImageUrl(m.content)}
          alt="图片消息"
          className="max-w-[240px] max-h-[240px] rounded-lg cursor-pointer object-cover"
          onClick={() => setPreviewImg(getImageUrl(m.content))}
        />
      );
    }
    return <p>{m.content}</p>;
  };

  const totalUnread = conversations.reduce((sum, c) => sum + c.unread_count, 0);

  if (!user) return null;

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(160deg, #e8eeff 0%, #f0f4ff 25%, #f8f5ff 50%, #f0ecff 75%, #e8eeff 100%)' }}>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <span className="material-symbols-outlined text-primary text-xl">chat</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">我的消息</h1>
              <p className="text-xs text-slate-500">
                {conversations.length} 个对话
                {totalUnread > 0 && <span className="ml-2 text-primary font-medium">{totalUnread} 条未读</span>}
              </p>
            </div>
          </div>
          <Link to="/user/profile"
            className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-600 hover:text-primary hover:bg-white/50 rounded-xl transition-colors">
            <span className="material-symbols-outlined text-base">arrow_back</span>
            个人中心
          </Link>
        </div>

        {/* Chat Container */}
        <div className="backdrop-blur-xl bg-white/50 border border-white/60 rounded-2xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.08)] flex" style={{ height: '640px' }}>
          {/* Left: conversation list */}
          <div className={'w-full md:w-80 border-r border-white/60 flex flex-col shrink-0 bg-white/30 ' + (mobileShowChat ? 'hidden md:flex' : 'flex')}>
            {/* Search */}
            <div className="p-3 border-b border-white/60">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">search</span>
                <input value={searchText} onChange={e => setSearchText(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white/50 backdrop-blur-sm border border-white/60 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 placeholder:text-slate-400"
                  placeholder="搜索联系人..." />
              </div>
            </div>
            {/* Conversation List */}
            <div className="flex-1 overflow-y-auto">
              {filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                  <div className="size-16 rounded-2xl bg-slate-100/50 flex items-center justify-center mb-3">
                    <span className="material-symbols-outlined text-3xl text-slate-300">chat_bubble</span>
                  </div>
                  <p className="text-sm">暂无对话</p>
                  <p className="text-xs text-slate-400 mt-1">在物品详情页联系发布者开始聊天</p>
                </div>
              ) : filteredConversations.map(c => {
                const isSelected = selectedOther?.id === c.other_user?.id;
                const ac = getAvatarColor(c.other_user?.id || 0);
                const lastMsgPreview = c.last_message
                  ? (c.last_message.startsWith('[img]') ? '📷 图片消息' : c.last_message)
                  : '';
                return (
                  <div key={c.other_user?.id || c.id}
                    onClick={() => { setSelectedOther(c.other_user); setMobileShowChat(true); fetchMsgs(c.other_user.id); }}
                    className={'flex items-center gap-3 px-4 py-3.5 cursor-pointer transition-all relative ' + (isSelected ? 'bg-primary/8' : 'hover:bg-white/40')}>
                    {/* Selected indicator */}
                    {isSelected && <div className="absolute left-0 top-2 bottom-2 w-[3px] bg-primary rounded-r-full" />}
                    {/* Avatar */}
                    <div className={'size-11 rounded-xl ' + ac + ' flex items-center justify-center font-bold text-sm shrink-0'}>
                      {c.other_user?.name?.[0] || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm truncate">{c.other_user?.name || '未知'}</p>
                          {c.other_user?.role && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-medium shrink-0">
                              {c.other_user.role === 'teacher' ? '教职工' : '学生'}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 shrink-0 ml-2">{c.last_time ? formatRelativeTime(c.last_time) : ''}</span>
                      </div>
                      <p className="text-xs text-slate-500 truncate">{lastMsgPreview}</p>
                    </div>
                    {c.unread_count > 0 && (
                      <span className="size-5 bg-primary text-white text-[10px] font-bold rounded-full flex items-center justify-center shrink-0 shadow-sm">
                        {c.unread_count > 9 ? '9+' : c.unread_count}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: chat area */}
          <div className={'flex-1 flex flex-col ' + (!mobileShowChat ? 'hidden md:flex' : 'flex')}>
            {selectedOther ? (
              <>
                {/* Chat Header */}
                <div className="px-5 py-3.5 border-b border-white/60 bg-white/30 backdrop-blur-sm flex items-center gap-3">
                  <button onClick={() => setMobileShowChat(false)} className="md:hidden p-1 text-slate-500 hover:bg-white/50 rounded-lg">
                    <span className="material-symbols-outlined">arrow_back</span>
                  </button>
                  <div className={'size-9 rounded-xl ' + getAvatarColor(selectedOther.id) + ' flex items-center justify-center font-bold text-xs'}>
                    {selectedOther.name?.[0] || '?'}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{selectedOther.name}</p>
                    <p className="text-xs text-slate-500">{selectedOther.role === 'teacher' ? '教职工' : '学生'}</p>
                  </div>
                </div>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-5 space-y-3"
                  style={{ background: 'linear-gradient(180deg, rgba(241,245,255,0.3) 0%, rgba(248,245,255,0.2) 100%)' }}>
                  {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                      <span className="material-symbols-outlined text-4xl mb-2 text-slate-300">waving_hand</span>
                      <p className="text-sm">开始和 {selectedOther.name} 聊天吧</p>
                    </div>
                  )}
                  {messages.map(m => {
                    const isMine = m.sender_id === user.id;
                    return (
                      <div key={m.id} className={'flex ' + (isMine ? 'justify-end' : 'justify-start')}>
                        {!isMine && (
                          <div className={'size-7 rounded-lg ' + getAvatarColor(selectedOther.id) + ' flex items-center justify-center font-bold text-[10px] shrink-0 mr-2 mt-1'}>
                            {selectedOther.name?.[0] || '?'}
                          </div>
                        )}
                        <div className={'max-w-[65%] px-4 py-2.5 text-sm shadow-sm ' + (isMine
                          ? 'bg-primary text-white rounded-2xl rounded-br-md'
                          : 'backdrop-blur-sm bg-white/70 border border-white/80 rounded-2xl rounded-bl-md text-slate-800')}>
                          {renderMsgContent(m)}
                          <p className={'text-[11px] mt-1 ' + (isMine ? 'text-blue-200' : 'text-slate-400')}>{formatMessageTime(m.created_at)}</p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="px-4 py-3 border-t border-white/60 bg-white/30 backdrop-blur-sm flex items-center gap-2">
                  <input type="file" ref={fileInputRef} accept="image/jpeg,image/png,image/gif,image/webp" className="hidden" onChange={handleImageUpload} />
                  <button onClick={() => fileInputRef.current?.click()} disabled={uploading}
                    className="p-2.5 text-slate-400 hover:text-primary hover:bg-white/50 rounded-xl transition-colors disabled:opacity-50" title="发送图片">
                    <span className="material-symbols-outlined text-lg">{uploading ? 'progress_activity' : 'image'}</span>
                  </button>
                  <input value={inputText} onChange={e => setInputText(e.target.value)} onKeyDown={handleKey}
                    className="flex-1 px-4 py-2.5 bg-white/50 backdrop-blur-sm border border-white/60 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 placeholder:text-slate-400"
                    placeholder="输入消息..." />
                  <button onClick={sendMsg} disabled={!inputText.trim()}
                    className="px-4 py-2.5 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-sm">
                    <span className="material-symbols-outlined text-lg">send</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <div className="size-24 rounded-2xl bg-white/40 border border-white/60 flex items-center justify-center mx-auto mb-4">
                    <span className="material-symbols-outlined text-5xl text-slate-300">forum</span>
                  </div>
                  <p className="text-lg font-medium text-slate-400 mb-1">选择一个对话</p>
                  <p className="text-sm text-slate-400">从左侧列表选择联系人开始聊天</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Image preview modal */}
      {previewImg && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setPreviewImg(null)}>
          <img src={previewImg} alt="预览" className="max-w-full max-h-[90vh] rounded-lg shadow-2xl" />
          <button className="absolute top-4 right-4 text-white/80 hover:text-white" onClick={() => setPreviewImg(null)}>
            <span className="material-symbols-outlined text-3xl">close</span>
          </button>
        </div>
      )}

      {/* Ban modal */}
      {banModal?.show && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-center">
            <div className="size-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-3xl text-red-500">gpp_bad</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">账号已被禁用</h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              您的账号已被管理员禁用，当前无法发布内容、发送消息或发表评论。请端正上网言行，如有异议请联系管理员。
            </p>
            <div className="bg-slate-50 rounded-xl p-4 mb-5 text-left space-y-2">
              <p className="text-xs font-medium text-slate-500 mb-2">管理员联系方式</p>
              {banModal.email && (
                <div className="flex items-center gap-2 text-sm text-slate-700">
                  <span className="material-symbols-outlined text-base text-slate-400">mail</span>
                  {banModal.email}
                </div>
              )}
              {banModal.phone && (
                <div className="flex items-center gap-2 text-sm text-slate-700">
                  <span className="material-symbols-outlined text-base text-slate-400">call</span>
                  {banModal.phone}
                </div>
              )}
              {!banModal.email && !banModal.phone && (
                <p className="text-sm text-slate-400">暂无联系方式</p>
              )}
            </div>
            <button onClick={() => setBanModal(null)}
              className="w-full py-2.5 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition-colors">
              我已知晓
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Messages;
