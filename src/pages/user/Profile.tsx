import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

interface UserInfo {
  id: number;
  name: string;
  username: string;
  role: string;
  avatar_url?: string;
  created_at?: string;
}

interface ProfileStats {
  post_count: number;
  favorite_count: number;
}

interface ItemData {
  id: number;
  title: string;
  type: 'lost' | 'found';
  category: string;
  location: string;
  image_url?: string;
  status: 'pending' | 'published' | 'found' | 'archived' | 'rejected';
  created_at: string;
}

const statusMap: Record<string, { label: string; color: string; icon: string }> = {
  published: { label: '寻找中', color: 'bg-blue-500/10 text-blue-600 border-blue-500/20', icon: 'search' },
  found: { label: '已认领', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20', icon: 'check_circle' },
  pending: { label: '待审核', color: 'bg-amber-500/10 text-amber-600 border-amber-500/20', icon: 'schedule' },
  archived: { label: '已归档', color: 'bg-slate-500/10 text-slate-500 border-slate-500/20', icon: 'archive' },
  rejected: { label: '已拒绝', color: 'bg-red-500/10 text-red-600 border-red-500/20', icon: 'cancel' },
};

const iconMap: Record<string, string> = {
  '电子产品': 'phone_iphone', '钥匙': 'key', '钱包/卡包': 'wallet',
  '证件/校园卡': 'badge', '书包/文具': 'backpack', '雨伞/衣物': 'umbrella', '其他': 'category',
};

const PAGE_SIZE = 12;

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [stats, setStats] = useState<ProfileStats>({ post_count: 0, favorite_count: 0 });
  const [items, setItems] = useState<ItemData[]>([]);
  const [allItems, setAllItems] = useState<ItemData[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'published' | 'closed'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    const raw = localStorage.getItem('campus_user');
    if (!raw) { navigate('/user/login'); return; }
    try { setUser(JSON.parse(raw)); } catch { navigate('/user/login'); }
  }, [navigate]);

  useEffect(() => {
    if (!user) return;
    fetch(`/api/users/${user.id}/profile`)
      .then((r) => r.json())
      .then((d) => setStats({ post_count: d.itemCount ?? d.post_count ?? 0, favorite_count: d.favCount ?? d.favorite_count ?? 0 }))
      .catch(() => {});
    // Fetch all items for activity stats
    fetch(`/api/items?user_id=${user.id}&limit=100`)
      .then(r => r.json())
      .then(d => setAllItems(d.items || []))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) return;
    fetchItems();
  }, [user, activeTab, currentPage]);

  const fetchItems = async () => {
    if (!user) return;
    setLoading(true);
    try {
      let statusParam = '';
      if (activeTab === 'published') statusParam = '&status=published';
      else if (activeTab === 'closed') statusParam = '&status=found,archived';
      const res = await fetch(`/api/items?user_id=${user.id}&page=${currentPage}&page_size=${PAGE_SIZE}${statusParam}`);
      if (!res.ok) throw new Error('fetch failed');
      const data = await res.json();
      setItems(data.items || data.data || []);
      setTotalItems(data.total ?? 0);
    } catch { setItems([]); }
    finally { setLoading(false); }
  };

  const deleteItem = async (id: number) => {
    if (!confirm('确认删除此条记录？')) return;
    await fetch('/api/items/' + id, { method: 'DELETE' });
    fetchItems();
  };

  const formatDate = (t: string) => { try { return new Date(t).toLocaleDateString('zh-CN'); } catch { return t; } };
  const totalPages = Math.ceil(totalItems / PAGE_SIZE) || 1;

  if (!user) return null;
  const roleLabel = user.role === 'teacher' ? '教职工' : '学生';

  const quickLinks = [
    { icon: 'favorite', label: '我的收藏', path: '/user/favorites', color: 'text-pink-500 bg-pink-500/10' },
    { icon: 'chat', label: '我的消息', path: '/user/messages', color: 'text-blue-500 bg-blue-500/10' },
    { icon: 'notifications', label: '通知中心', path: '/user/notifications', color: 'text-amber-500 bg-amber-500/10' },
    { icon: 'edit', label: '编辑资料', path: '/user/profile/edit', color: 'text-emerald-500 bg-emerald-500/10' },
  ];

  // Compute activity stats from allItems
  const lostCount = allItems.filter(i => i.type === 'lost').length;
  const foundCount = allItems.filter(i => i.type === 'found').length;
  const resolvedCount = allItems.filter(i => i.status === 'found' || i.status === 'archived').length;
  const pendingCount = allItems.filter(i => i.status === 'pending').length;
  const publishedCount = allItems.filter(i => i.status === 'published').length;
  const resolveRate = allItems.length > 0 ? Math.round((resolvedCount / allItems.length) * 100) : 0;

  // Category distribution
  const categoryCount: Record<string, number> = {};
  allItems.forEach(i => { categoryCount[i.category] = (categoryCount[i.category] || 0) + 1; });
  const topCategories = Object.entries(categoryCount).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxCatCount = topCategories.length > 0 ? topCategories[0][1] : 1;

  // Recent timeline (last 5 items sorted by date desc)
  const timeline = [...allItems].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 5);

  const timelineIcon = (item: ItemData) => {
    if (item.status === 'found' || item.status === 'archived') return { icon: 'check_circle', color: 'bg-emerald-500 text-white' };
    if (item.status === 'pending') return { icon: 'schedule', color: 'bg-amber-500 text-white' };
    if (item.status === 'rejected') return { icon: 'cancel', color: 'bg-red-500 text-white' };
    if (item.type === 'lost') return { icon: 'search', color: 'bg-blue-500 text-white' };
    return { icon: 'volunteer_activism', color: 'bg-primary text-white' };
  };

  const timelineLabel = (item: ItemData) => {
    if (item.status === 'found' || item.status === 'archived') return '已找回';
    if (item.status === 'pending') return '待审核';
    if (item.status === 'rejected') return '被拒绝';
    return item.type === 'lost' ? '发布寻物' : '发布招领';
  };

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(160deg, #e8eeff 0%, #f0f4ff 25%, #f8f5ff 50%, #f0ecff 75%, #e8eeff 100%)' }}>
      {/* Profile Banner */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-6">
        <div className="relative overflow-hidden rounded-2xl text-white p-8" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 40%, #1a365d 70%, #0f2440 100%)' }}>
          <div className="absolute top-0 right-0 w-72 h-72 rounded-full opacity-10" style={{ background: 'radial-gradient(circle, #60a5fa, transparent 70%)' }} />
          <div className="absolute bottom-0 left-1/4 w-48 h-48 rounded-full opacity-8" style={{ background: 'radial-gradient(circle, #818cf8, transparent 70%)' }} />

          <div className="relative z-10 flex flex-col sm:flex-row items-center gap-6">
            <div className="size-24 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center text-4xl font-bold overflow-hidden shrink-0">
              {user.avatar_url ? <img src={user.avatar_url} alt="avatar" className="w-full h-full object-cover" /> : (user.name?.[0] || 'U')}
            </div>
            <div className="flex-1 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
                <h1 className="text-2xl font-bold">{user.name}</h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/10 backdrop-blur-sm border border-white/20 w-fit mx-auto sm:mx-0">
                  <span className="material-symbols-outlined text-xs">{user.role === 'teacher' ? 'school' : 'person'}</span>
                  {roleLabel}
                </span>
              </div>
              <p className="text-blue-200 text-sm mb-4">{user.username}</p>
              <div className="flex flex-wrap gap-6 justify-center sm:justify-start">
                <div className="flex items-center gap-2">
                  <div className="size-9 rounded-lg bg-white/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-lg">article</span>
                  </div>
                  <div>
                    <p className="text-xl font-bold leading-tight">{stats.post_count}</p>
                    <p className="text-xs text-blue-300">发布</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="size-9 rounded-lg bg-white/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-lg">favorite</span>
                  </div>
                  <div>
                    <p className="text-xl font-bold leading-tight">{stats.favorite_count}</p>
                    <p className="text-xs text-blue-300">收藏</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="size-9 rounded-lg bg-white/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-lg">inventory_2</span>
                  </div>
                  <div>
                    <p className="text-xl font-bold leading-tight">{totalItems}</p>
                    <p className="text-xs text-blue-300">总记录</p>
                  </div>
                </div>
              </div>
            </div>
            <Link to="/user/post" className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/20 rounded-xl font-bold text-sm transition-colors shrink-0">
              <span className="material-symbols-outlined text-lg">add</span>
              发布新信息
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 mt-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickLinks.map(link => (
            <Link key={link.path} to={link.path}
              className="backdrop-blur-xl bg-white/50 border border-white/60 rounded-xl p-4 flex items-center gap-3 hover:bg-white/70 hover:-translate-y-0.5 transition-all shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
              <div className={`size-10 rounded-lg ${link.color} flex items-center justify-center`}>
                <span className="material-symbols-outlined text-lg">{link.icon}</span>
              </div>
              <span className="text-sm font-medium text-slate-700">{link.label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Activity Section */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 mt-6">
        <h2 className="text-xl font-bold text-slate-900 mb-4">最近活动</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* Left: Stats Overview Cards */}
          <div className="space-y-4">
            {/* Resolve Rate Ring */}
            <div className="backdrop-blur-xl bg-white/50 border border-white/60 rounded-xl p-5 shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
              <p className="text-sm font-medium text-slate-500 mb-3">找回率</p>
              <div className="flex items-center gap-5">
                <div className="relative size-20 shrink-0">
                  <svg viewBox="0 0 36 36" className="size-20 -rotate-90">
                    <circle cx="18" cy="18" r="15.5" fill="none" stroke="#e2e8f0" strokeWidth="3" />
                    <circle cx="18" cy="18" r="15.5" fill="none" stroke="#3b82f6" strokeWidth="3"
                      strokeDasharray={`${resolveRate * 0.974} 100`} strokeLinecap="round" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-lg font-bold text-primary">{resolveRate}%</span>
                  </div>
                </div>
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">已找回</span>
                    <span className="font-bold text-emerald-600">{resolvedCount}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">寻找中</span>
                    <span className="font-bold text-blue-600">{publishedCount}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">待审核</span>
                    <span className="font-bold text-amber-600">{pendingCount}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Type Distribution */}
            <div className="backdrop-blur-xl bg-white/50 border border-white/60 rounded-xl p-5 shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
              <p className="text-sm font-medium text-slate-500 mb-3">发布类型</p>
              <div className="flex gap-3">
                <div className="flex-1 rounded-lg bg-blue-500/10 border border-blue-500/20 p-3 text-center">
                  <span className="material-symbols-outlined text-blue-500 text-xl mb-1 block">search</span>
                  <p className="text-lg font-bold text-blue-600">{lostCount}</p>
                  <p className="text-xs text-slate-500">寻物</p>
                </div>
                <div className="flex-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3 text-center">
                  <span className="material-symbols-outlined text-emerald-500 text-xl mb-1 block">volunteer_activism</span>
                  <p className="text-lg font-bold text-emerald-600">{foundCount}</p>
                  <p className="text-xs text-slate-500">招领</p>
                </div>
              </div>
            </div>
          </div>

          {/* Middle: Category Bar Chart */}
          <div className="backdrop-blur-xl bg-white/50 border border-white/60 rounded-xl p-5 shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
            <p className="text-sm font-medium text-slate-500 mb-4">物品分类分布</p>
            {topCategories.length === 0 ? (
              <div className="flex items-center justify-center h-40 text-slate-400 text-sm">暂无数据</div>
            ) : (
              <div className="space-y-3">
                {topCategories.map(([cat, count]) => (
                  <div key={cat}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-sm text-slate-400">{iconMap[cat] || 'category'}</span>
                        <span className="text-sm text-slate-700">{cat}</span>
                      </div>
                      <span className="text-sm font-bold text-slate-900">{count}</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-blue-400 to-primary transition-all duration-500"
                        style={{ width: `${(count / maxCatCount) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Timeline */}
          <div className="backdrop-blur-xl bg-white/50 border border-white/60 rounded-xl p-5 shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
            <p className="text-sm font-medium text-slate-500 mb-4">时间线</p>
            {timeline.length === 0 ? (
              <div className="flex items-center justify-center h-40 text-slate-400 text-sm">暂无活动记录</div>
            ) : (
              <div className="relative">
                <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-slate-200" />
                <div className="space-y-4">
                  {timeline.map((item, idx) => {
                    const ti = timelineIcon(item);
                    return (
                      <div key={item.id} className="flex gap-3 relative">
                        <div className={`size-6 rounded-full ${ti.color} flex items-center justify-center shrink-0 z-10`}>
                          <span className="material-symbols-outlined text-xs">{ti.icon}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-slate-500">{timelineLabel(item)}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${item.type === 'lost' ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'}`}>
                              {item.type === 'lost' ? '寻物' : '招领'}
                            </span>
                          </div>
                          <Link to={'/user/item/' + item.id} className="text-sm font-medium text-slate-800 hover:text-primary truncate block mt-0.5">
                            {item.title}
                          </Link>
                          <p className="text-xs text-slate-400 mt-0.5">{formatDate(item.created_at)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Items Section */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 mt-6 pb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <h2 className="text-xl font-bold text-slate-900">我的发布</h2>
          <div className="flex gap-2">
            {([['all', '全部'], ['published', '寻找中'], ['closed', '已认领/归档']] as const).map(([k, l]) => (
              <button key={k} onClick={() => { setActiveTab(k as any); setCurrentPage(1); }}
                className={'px-4 py-2 rounded-xl text-sm font-medium transition-all ' + (activeTab === k
                  ? 'bg-primary text-white shadow-sm'
                  : 'backdrop-blur-sm bg-white/50 border border-white/60 text-slate-600 hover:bg-white/70')}>{l}</button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <span className="material-symbols-outlined text-4xl text-primary animate-spin">progress_activity</span>
          </div>
        ) : items.length === 0 ? (
          <div className="backdrop-blur-xl bg-white/50 border border-white/60 rounded-2xl p-12 text-center shadow-[0_4px_24px_rgba(0,0,0,0.06)]">
            <div className="size-20 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-4xl text-slate-300">inbox</span>
            </div>
            <p className="text-lg font-medium text-slate-400 mb-2">暂无发布记录</p>
            <p className="text-sm text-slate-400 mb-6">发布一条寻物或招领信息，帮助物品回到主人身边</p>
            <Link to="/user/post" className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl font-bold text-sm hover:bg-primary/90 transition-colors">
              <span className="material-symbols-outlined text-lg">add</span>
              立即发布
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map(item => {
                const st = statusMap[item.status] || { label: item.status, color: 'bg-slate-100 text-slate-500 border-slate-200', icon: 'help' };
                return (
                  <div key={item.id} className="backdrop-blur-xl bg-white/50 border border-white/60 rounded-xl overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.06)] hover:shadow-[0_8px_32px_rgba(0,0,0,0.1)] hover:-translate-y-0.5 transition-all group">
                    {/* Card Image / Placeholder */}
                    <div className="aspect-[16/9] bg-slate-100/50 overflow-hidden relative">
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                          <span className="material-symbols-outlined text-5xl">{iconMap[item.category] || 'category'}</span>
                        </div>
                      )}
                      <div className="absolute top-3 left-3 flex gap-2">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold backdrop-blur-sm ${item.type === 'lost' ? 'bg-red-500/80 text-white' : 'bg-emerald-500/80 text-white'}`}>
                          {item.type === 'lost' ? '寻物' : '招领'}
                        </span>
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold backdrop-blur-sm border ${st.color}`}>
                          <span className="material-symbols-outlined text-xs">{st.icon}</span>
                          {st.label}
                        </span>
                      </div>
                    </div>
                    {/* Card Body */}
                    <div className="p-4">
                      <h3 className="font-bold text-sm mb-2 truncate text-slate-900">{item.title}</h3>
                      <div className="flex flex-wrap gap-2 mb-3">
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500 bg-white/60 px-2 py-1 rounded border border-white/80">
                          <span className="material-symbols-outlined text-xs">{iconMap[item.category] || 'category'}</span>{item.category}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500 bg-white/60 px-2 py-1 rounded border border-white/80">
                          <span className="material-symbols-outlined text-xs">location_on</span>{item.location}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400">{formatDate(item.created_at)}</span>
                        <div className="flex items-center gap-1">
                          <Link to={'/user/item/' + item.id} className="p-1.5 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors">
                            <span className="material-symbols-outlined text-base">visibility</span>
                          </Link>
                          <Link to={'/user/item/' + item.id + '/edit'} className="p-1.5 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors">
                            <span className="material-symbols-outlined text-base">edit</span>
                          </Link>
                          <button onClick={() => deleteItem(item.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                            <span className="material-symbols-outlined text-base">delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-8">
                <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage <= 1}
                  className="p-2 rounded-lg hover:bg-white/50 disabled:opacity-50 transition-colors">
                  <span className="material-symbols-outlined">chevron_left</span>
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  let p: number;
                  if (totalPages <= 5) p = i + 1;
                  else if (currentPage <= 3) p = i + 1;
                  else if (currentPage >= totalPages - 2) p = totalPages - 4 + i;
                  else p = currentPage - 2 + i;
                  return (
                    <button key={p} onClick={() => setCurrentPage(p)}
                      className={`w-10 h-10 rounded-lg text-sm font-medium transition-colors ${currentPage === p ? 'bg-primary text-white' : 'hover:bg-white/50'}`}>{p}</button>
                  );
                })}
                <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage >= totalPages}
                  className="p-2 rounded-lg hover:bg-white/50 disabled:opacity-50 transition-colors">
                  <span className="material-symbols-outlined">chevron_right</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Profile;
