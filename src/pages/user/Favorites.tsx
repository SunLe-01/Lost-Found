import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';

interface FavItem {
  id: number; title: string; type: string; category: string; image_url: string;
  location: string; status: string; fav_time: string;
}

const statusMap: Record<string, { label: string; color: string }> = {
  published: { label: '寻找中', color: 'bg-blue-100 text-blue-700' },
  found: { label: '已认领', color: 'bg-green-100 text-green-700' },
  archived: { label: '已归还', color: 'bg-slate-100 text-slate-500' },
};
const iconMap: Record<string, string> = {
  '电子产品': 'phone_iphone', '钥匙': 'key', '钱包/卡包': 'wallet',
  '证件/校园卡': 'badge', '书包/文具': 'backpack', '雨伞/衣物': 'umbrella', '其他': 'category',
};

export default function Favorites() {
  const navigate = useNavigate();
  const getUser = () => JSON.parse(localStorage.getItem('campus_user') || 'null');
  const [items, setItems] = useState<FavItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => { if (!getUser()) navigate('/user/login'); }, []);

  const fetchFavs = useCallback(async () => {
    const user = getUser();
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch('/api/favorites?user_id=' + user.id + '&page=' + page + '&limit=12');
      const data = await res.json();
      setItems(data.items || []);
      setTotalPages(data.totalPages || 1);
    } catch { setItems([]); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { fetchFavs(); }, [fetchFavs]);

  const removeFav = async (e: React.MouseEvent, itemId: number) => {
    e.preventDefault();
    e.stopPropagation();
    const user = getUser();
    if (!user) return;
    try {
      const res = await fetch('/api/favorites/remove', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id, item_id: itemId }),
      });
      const data = await res.json();
      if (data.success) {
        setItems(prev => prev.filter(i => i.id !== itemId));
      } else {
        alert('取消收藏失败：' + (data.message || '未知错误'));
      }
    } catch {
      alert('取消收藏失败，请检查网络');
    }
  };

  const filtered = filter === 'all' ? items : items.filter(i => i.type === filter);
  if (!getUser()) return null;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold mb-1">我的收藏</h1>
          <p className="text-slate-500 text-sm">您收藏的所有失物招领信息</p>
        </div>
        <Link to="/user/profile"
          className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-600 hover:text-primary hover:bg-slate-100 rounded-xl transition-colors">
          <span className="material-symbols-outlined text-base">arrow_back</span>
          个人中心
        </Link>
      </div>
      <div className="flex gap-2 mb-6">
        {[{ k: 'all', l: '全部' }, { k: 'lost', l: '寻物启事' }, { k: 'found', l: '招领启事' }].map(f => (
          <button key={f.k} onClick={() => setFilter(f.k)}
            className={'px-4 py-2 rounded-lg text-sm font-medium transition-colors ' + (filter === f.k ? 'bg-primary text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 hover:bg-slate-200')}>{f.l}</button>
        ))}
      </div>
      {loading ? (
        <div className="flex justify-center py-20"><span className="material-symbols-outlined text-4xl text-primary animate-spin">progress_activity</span></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <span className="material-symbols-outlined text-6xl mb-4 block">favorite_border</span>
          <p className="text-lg">暂无收藏</p>
          <Link to="/user/home" className="text-primary hover:underline text-sm mt-2 inline-block">去首页看看</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(item => {
            const st = statusMap[item.status] || { label: item.status, color: 'bg-slate-100 text-slate-500' };
            return (
              <div key={item.id} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm group relative">
                <Link to={'/user/item/' + item.id}>
                  <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    {item.image_url ? <img src={item.image_url} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    : <div className="w-full h-full flex items-center justify-center text-slate-300"><span className="material-symbols-outlined text-5xl">{iconMap[item.category] || 'category'}</span></div>}
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={'px-2 py-0.5 rounded-full text-xs font-bold ' + (item.type === 'lost' ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600')}>{item.type === 'lost' ? '寻物' : '招领'}</span>
                      <span className={'px-2 py-0.5 rounded-full text-xs font-bold ' + st.color}>{st.label}</span>
                    </div>
                    <h3 className="font-bold text-sm mb-1 truncate">{item.title}</h3>
                    <p className="text-xs text-slate-500">{item.category} · {item.location}</p>
                  </div>
                </Link>
                <button type="button" onClick={(e) => removeFav(e, item.id)} className="absolute top-3 right-3 z-10 p-2 bg-white/80 dark:bg-slate-900/80 rounded-full text-red-500 hover:bg-red-50 transition-colors shadow-sm cursor-pointer">
                  <span className="material-symbols-outlined text-lg">favorite</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page <= 1} className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-50"><span className="material-symbols-outlined">chevron_left</span></button>
          <span className="flex items-center text-sm text-slate-500">{page} / {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page >= totalPages} className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-50"><span className="material-symbols-outlined">chevron_right</span></button>
        </div>
      )}
    </div>
  );
}