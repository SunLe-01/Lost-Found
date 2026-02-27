import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';

interface Notif {
  id: number; title: string; content: string; type: string; is_read: number; created_at: string;
}

const typeConfig: Record<string, { icon: string; label: string; bg: string; text: string; border: string; dot: string }> = {
  system: { icon: 'info', label: '系统', bg: 'bg-blue-500/15', text: 'text-blue-600', border: 'border-blue-200/60', dot: 'bg-blue-500' },
  item: { icon: 'inventory_2', label: '物品', bg: 'bg-amber-500/15', text: 'text-amber-600', border: 'border-amber-200/60', dot: 'bg-amber-500' },
  message: { icon: 'chat', label: '消息', bg: 'bg-emerald-500/15', text: 'text-emerald-600', border: 'border-emerald-200/60', dot: 'bg-emerald-500' },
};
const defaultType = { icon: 'info', label: '其他', bg: 'bg-slate-500/15', text: 'text-slate-600', border: 'border-slate-200/60', dot: 'bg-slate-500' };

function relTime(t: string) {
  const diff = Date.now() - new Date(t).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return '刚刚';
  if (m < 60) return m + '分钟前';
  const h = Math.floor(m / 60);
  if (h < 24) return h + '小时前';
  return Math.floor(h / 24) + '天前';
}

type FilterType = 'all' | 'system' | 'item' | 'message';

export default function Notifications() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('campus_user') || 'null');
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filter, setFilter] = useState<FilterType>('all');

  useEffect(() => { if (!user) navigate('/user/login'); }, []);

  const fetchNotifs = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch('/api/notifications?user_id=' + user.id + '&page=' + page + '&limit=20');
      const data = await res.json();
      setNotifs(data.notifications || []);
      setUnread(data.unread || 0);
      setTotalPages(data.totalPages || 1);
    } catch { setNotifs([]); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { fetchNotifs(); }, [fetchNotifs]);

  const markRead = async (id: number) => {
    await fetch('/api/notifications/' + id + '/read', { method: 'PUT' });
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, is_read: 1 } : n));
    setUnread(u => Math.max(0, u - 1));
  };

  const markAllRead = async () => {
    await fetch('/api/notifications/read-all', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: user.id }),
    });
    setNotifs(prev => prev.map(n => ({ ...n, is_read: 1 })));
    setUnread(0);
  };

  // Stats
  const stats = useMemo(() => {
    const s = { system: 0, item: 0, message: 0 };
    notifs.forEach(n => { if (s[n.type as keyof typeof s] !== undefined) s[n.type as keyof typeof s]++; });
    return s;
  }, [notifs]);

  // Filtered
  const filtered = useMemo(() => {
    if (filter === 'all') return notifs;
    return notifs.filter(n => n.type === filter);
  }, [notifs, filter]);

  const filterTabs: { key: FilterType; label: string; icon: string }[] = [
    { key: 'all', label: '全部', icon: 'notifications' },
    { key: 'system', label: '系统', icon: 'info' },
    { key: 'item', label: '物品', icon: 'inventory_2' },
    { key: 'message', label: '消息', icon: 'chat' },
  ];

  if (!user) return null;

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(160deg, #e8eeff 0%, #f0f4ff 25%, #f8f5ff 50%, #f0ecff 75%, #e8eeff 100%)' }}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6">

        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <span className="material-symbols-outlined text-primary text-xl">notifications</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">通知中心</h1>
              <p className="text-xs text-slate-500">
                共 {notifs.length} 条通知
                {unread > 0 && <span className="ml-2 text-primary font-medium">{unread} 条未读</span>}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unread > 0 && (
              <button onClick={markAllRead}
                className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-primary hover:bg-primary/10 rounded-xl transition-colors">
                <span className="material-symbols-outlined text-base">done_all</span>
                全部已读
              </button>
            )}
            <Link to="/user/profile"
              className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-600 hover:text-primary hover:bg-white/50 rounded-xl transition-colors">
              <span className="material-symbols-outlined text-base">arrow_back</span>
              个人中心
            </Link>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {([
            { key: 'system', label: '系统通知', icon: 'info', color: 'blue' },
            { key: 'item', label: '物品通知', icon: 'inventory_2', color: 'amber' },
            { key: 'message', label: '消息通知', icon: 'chat', color: 'emerald' },
          ] as const).map(s => (
            <div key={s.key}
              className="backdrop-blur-xl bg-white/50 border border-white/60 rounded-2xl p-4 flex items-center gap-3 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
              <div className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${
                s.color === 'blue' ? 'bg-blue-500/15 text-blue-600' :
                s.color === 'amber' ? 'bg-amber-500/15 text-amber-600' :
                'bg-emerald-500/15 text-emerald-600'
              }`}>
                <span className="material-symbols-outlined text-lg">{s.icon}</span>
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{stats[s.key]}</p>
                <p className="text-xs text-slate-500">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Main Container */}
        <div className="backdrop-blur-xl bg-white/50 border border-white/60 rounded-2xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.08)]">

          {/* Filter Tabs */}
          <div className="px-5 pt-4 pb-0 flex items-center gap-1 border-b border-white/60">
            {filterTabs.map(tab => {
              const active = filter === tab.key;
              return (
                <button key={tab.key} onClick={() => setFilter(tab.key)}
                  className={'flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-t-xl transition-all relative ' +
                    (active
                      ? 'text-primary bg-white/60'
                      : 'text-slate-500 hover:text-slate-700 hover:bg-white/30')
                  }>
                  <span className="material-symbols-outlined text-base">{tab.icon}</span>
                  {tab.label}
                  {tab.key !== 'all' && stats[tab.key as keyof typeof stats] > 0 && (
                    <span className={'text-[10px] px-1.5 py-0.5 rounded-full font-bold ' +
                      (active ? 'bg-primary/10 text-primary' : 'bg-slate-100 text-slate-400')}>
                      {stats[tab.key as keyof typeof stats]}
                    </span>
                  )}
                  {active && <div className="absolute bottom-0 left-2 right-2 h-0.5 bg-primary rounded-t-full" />}
                </button>
              );
            })}
          </div>

          {/* Notification List */}
          <div className="p-5">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <span className="material-symbols-outlined text-4xl text-primary animate-spin">progress_activity</span>
                <p className="text-sm text-slate-400 mt-3">加载中...</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                <div className="size-20 rounded-2xl bg-white/40 border border-white/60 flex items-center justify-center mb-4">
                  <span className="material-symbols-outlined text-5xl text-slate-300">notifications_off</span>
                </div>
                <p className="text-base font-medium text-slate-400 mb-1">
                  {filter === 'all' ? '暂无通知' : `暂无${filterTabs.find(t => t.key === filter)?.label}通知`}
                </p>
                <p className="text-sm text-slate-400">新的通知会在这里显示</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filtered.map(n => {
                  const tc = typeConfig[n.type] || defaultType;
                  const isUnread = !n.is_read;
                  return (
                    <div key={n.id} onClick={() => {
                      if (isUnread) markRead(n.id);
                      if (n.type === 'system' && n.title.startsWith('新公告')) navigate('/user/announcements');
                    }}
                      className={'group relative rounded-xl border p-4 flex items-start gap-4 cursor-pointer transition-all duration-200 ' +
                        (isUnread
                          ? 'bg-white/70 border-primary/20 shadow-[0_2px_12px_rgba(99,102,241,0.08)] hover:shadow-[0_4px_20px_rgba(99,102,241,0.12)] hover:-translate-y-0.5'
                          : 'bg-white/40 border-white/60 hover:bg-white/60 hover:shadow-[0_2px_12px_rgba(0,0,0,0.04)]')
                      }>
                      {/* Unread left indicator */}
                      {isUnread && <div className="absolute left-0 top-3 bottom-3 w-[3px] bg-primary rounded-r-full" />}

                      {/* Type Icon */}
                      <div className={'size-11 rounded-xl flex items-center justify-center shrink-0 ' + tc.bg}>
                        <span className={'material-symbols-outlined text-lg ' + tc.text}>{tc.icon}</span>
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className={'text-sm ' + (isUnread ? 'font-semibold text-slate-900' : 'font-medium text-slate-700')}>{n.title}</h3>
                          <span className={'text-[10px] px-1.5 py-0.5 rounded-md font-medium border ' + tc.bg + ' ' + tc.text + ' ' + tc.border}>
                            {tc.label}
                          </span>
                          {isUnread && <span className="size-2 bg-primary rounded-full shrink-0 animate-pulse" />}
                        </div>
                        <p className="text-sm text-slate-500 leading-relaxed">{n.content}</p>
                      </div>

                      {/* Time */}
                      <span className="text-xs text-slate-400 shrink-0 mt-0.5 whitespace-nowrap">{relTime(n.created_at)}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6 pt-4 border-t border-white/60">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium backdrop-blur-sm bg-white/50 border border-white/60 hover:bg-white/70 transition-colors disabled:opacity-40">
                  <span className="material-symbols-outlined text-base">chevron_left</span>
                  上一页
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                  <button key={p} onClick={() => setPage(p)}
                    className={'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ' +
                      (page === p
                        ? 'bg-primary text-white shadow-sm'
                        : 'backdrop-blur-sm bg-white/50 border border-white/60 hover:bg-white/70 text-slate-600')
                    }>
                    {p}
                  </button>
                ))}
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium backdrop-blur-sm bg-white/50 border border-white/60 hover:bg-white/70 transition-colors disabled:opacity-40">
                  下一页
                  <span className="material-symbols-outlined text-base">chevron_right</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
