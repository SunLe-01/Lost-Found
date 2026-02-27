import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';

interface ItemData {
  id: number; title: string; description: string; type: string; category: string;
  image_url: string; location: string; detail_location: string; lost_time: string;
  views: number; status: string; user_id: number; publisher_name: string;
  contact_name: string; contact_info: string; created_at: string;
}

interface Comment {
  id: number; content: string; created_at: string; user_id: number;
  user_name: string; avatar_url?: string;
}

interface MatchItem {
  id: number; title: string; category: string; location: string;
  image_url: string; type: string; score: number; publisher_name: string;
  created_at: string;
}

const statusMap: Record<string, { label: string; color: string }> = {
  pending: { label: '待审核', color: 'bg-amber-100 text-amber-700' },
  published: { label: '寻找中', color: 'bg-blue-100 text-blue-700' },
  found: { label: '已认领', color: 'bg-green-100 text-green-700' },
  archived: { label: '已归还', color: 'bg-slate-100 text-slate-500' },
};
const iconMap: Record<string, string> = {
  '电子产品': 'phone_iphone', '钥匙': 'key', '钱包/卡包': 'wallet',
  '证件/校园卡': 'badge', '书包/文具': 'backpack', '雨伞/衣物': 'umbrella', '其他': 'category',
};

function fmtTime(t: string) {
  try {
    const d = new Date(t);
    return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0') + ' ' + String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0');
  } catch { return t; }
}

export default function ItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState<ItemData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [isFav, setIsFav] = useState(false);
  const [favLoading, setFavLoading] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [banModal, setBanModal] = useState<{ show: boolean; message: string; email: string; phone: string } | null>(null);

  const getUser = () => JSON.parse(localStorage.getItem('campus_user') || 'null');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    const user = getUser();
    fetch('/api/items/' + id).then(r => {
      if (!r.ok) throw new Error();
      return r.json();
    }).then(async (data) => {
      setItem(data);
      fetch('/api/items/' + id + '/view', { method: 'PUT' }).catch(() => {});
      if (user?.id) {
        try {
          const r = await fetch('/api/favorites/check?user_id=' + user.id + '&item_id=' + id);
          const d = await r.json();
          setIsFav(!!d.favorited);
        } catch {}
      }
    }).catch(() => setError(true)).finally(() => setLoading(false));
  }, [id]);

  const fetchComments = async () => {
    if (!id) return;
    try {
      const r = await fetch('/api/items/' + id + '/comments');
      const d = await r.json();
      if (d.success) setComments(d.comments || []);
    } catch {}
  };

  useEffect(() => { if (id) fetchComments(); }, [id]);

  const fetchMatches = async () => {
    if (!id) return;
    try {
      const r = await fetch('/api/items/' + id + '/matches');
      const d = await r.json();
      if (d.success) setMatches(d.matches || []);
    } catch {}
  };

  useEffect(() => { if (id && item) fetchMatches(); }, [id, item]);

  const submitComment = async () => {
    const user = getUser();
    if (!user) { navigate('/user/login'); return; }
    if (!commentText.trim()) return;
    setCommentLoading(true);
    try {
      const res = await fetch('/api/items/' + id + '/comments', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id, content: commentText.trim() }),
      });
      const data = await res.json();
      if (data.success) { setCommentText(''); fetchComments(); }
      else if (res.status === 403) {
        // Fetch admin contact info for ban modal
        fetch('/api/users/' + user.id + '/check-status').then(r => r.json()).then(info => {
          setBanModal({ show: true, message: data.message, email: info.contact_email || '', phone: info.contact_phone || '' });
        }).catch(() => {
          setBanModal({ show: true, message: data.message, email: '', phone: '' });
        });
      }
      else alert(data.message || '评论失败');
    } catch { alert('网络错误'); }
    finally { setCommentLoading(false); }
  };

  const toggleFav = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const user = getUser();
    if (!user) { navigate('/user/login'); return; }
    if (favLoading) return;
    setFavLoading(true);
    try {
      const payload = { user_id: user.id, item_id: Number(id) };
      let res: Response;
      if (isFav) {
        // Use POST with _method to avoid DELETE body issues
        res = await fetch('/api/favorites/remove', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch('/api/favorites', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }
      const data = await res.json();
      if (res.status === 401) {
        localStorage.removeItem('campus_user');
        alert('登录已过期，请重新登录');
        navigate('/user/login');
        return;
      }
      if (data.success) {
        setIsFav(!isFav);
      } else {
        alert('操作失败：' + (data.message || '未知错误'));
      }
    } catch (err: any) {
      alert('网络错误：' + (err?.message || '请检查服务器是否运行'));
    } finally {
      setFavLoading(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><span className="material-symbols-outlined text-4xl text-primary animate-spin">progress_activity</span></div>;
  if (error || !item) return (
    <div className="text-center py-20">
      <span className="material-symbols-outlined text-6xl text-slate-300 mb-4 block">error</span>
      <p className="text-lg text-slate-500 mb-4">物品不存在或已被删除</p>
      <Link to="/user/home" className="text-primary hover:underline">返回首页</Link>
    </div>
  );
  const st = statusMap[item.status] || { label: item.status, color: 'bg-slate-100 text-slate-500' };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8">
      <nav className="flex items-center gap-2 text-sm text-slate-500 mb-6">
        <Link to="/user/home" className="hover:text-primary">首页</Link>
        <span className="material-symbols-outlined text-xs">chevron_right</span>
        <span className="text-slate-900 dark:text-white">{item.title}</span>
      </nav>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        <div className="lg:col-span-3">
          <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
            {item.image_url ? <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
            : <div className="w-full h-full flex items-center justify-center text-slate-300"><span className="material-symbols-outlined text-8xl">{iconMap[item.category] || 'category'}</span></div>}
          </div>
        </div>
        <div className="lg:col-span-2 space-y-6">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <span className={'px-3 py-1 rounded-full text-xs font-bold ' + (item.type === 'lost' ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600')}>{item.type === 'lost' ? '寻物启事' : '招领启事'}</span>
              <span className={'px-3 py-1 rounded-full text-xs font-bold ' + st.color}>{st.label}</span>
            </div>
            <h1 className="text-2xl font-bold mb-2">{item.title}</h1>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { l: '分类', v: <span className="flex items-center gap-1"><span className="material-symbols-outlined text-sm">{iconMap[item.category] || 'category'}</span>{item.category}</span> },
              { l: '地点', v: item.location + (item.detail_location ? ' · ' + item.detail_location : '') },
              { l: '时间', v: fmtTime(item.lost_time || item.created_at) },
              { l: '浏览', v: item.views + ' 次' },
            ].map((c, i) => (
              <div key={i} className="bg-slate-50 dark:bg-slate-800 p-3 rounded-lg">
                <p className="text-xs text-slate-500 mb-1">{c.l}</p>
                <p className="text-sm font-medium">{c.v}</p>
              </div>
            ))}
          </div>
          {item.description && <div><h3 className="text-sm font-bold text-slate-500 mb-2">详细描述</h3><p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{item.description}</p></div>}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <h3 className="text-sm font-bold text-slate-500 mb-3">发布者信息</h3>
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">{(item.publisher_name || item.contact_name || '?')[0]}</div>
              <div><p className="font-medium text-sm">{item.publisher_name || item.contact_name}</p><p className="text-xs text-slate-500">{item.contact_info || '未提供联系方式'}</p></div>
            </div>
          </div>
          <div className="flex gap-3 relative z-10">
            <button type="button" onClick={toggleFav} disabled={favLoading} className={'flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-medium transition-colors border cursor-pointer ' + (isFav ? 'bg-red-50 border-red-200 text-red-500' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 hover:bg-slate-50') + (favLoading ? ' opacity-60' : '')}>
              {favLoading ? <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span> : <span className="material-symbols-outlined">{isFav ? 'favorite' : 'favorite_border'}</span>}{isFav ? '已收藏' : '收藏'}
            </button>
            {item.user_id && getUser() && item.user_id !== getUser()?.id && (
              <button type="button" onClick={() => navigate('/user/messages?to=' + item.user_id)} className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-medium bg-primary text-white hover:bg-primary/90 transition-colors cursor-pointer">
                <span className="material-symbols-outlined">chat</span>联系{item.type === 'lost' ? '失主' : '拾获者'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Match Recommendations */}
      {matches.length > 0 && (
        <div className="mt-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">auto_awesome</span>
            智能匹配推荐
            <span className="text-xs font-normal text-slate-400 ml-1">基于分类、地点、时间和描述特征</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {matches.map(m => (
              <Link key={m.id} to={'/user/item/' + m.id}
                className="group block bg-slate-50 dark:bg-slate-800 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 hover:border-primary/50 hover:shadow-md transition-all">
                <div className="aspect-[4/3] bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  {m.image_url ? <img src={m.image_url} alt={m.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  : <div className="w-full h-full flex items-center justify-center text-slate-300"><span className="material-symbols-outlined text-4xl">{iconMap[m.category] || 'category'}</span></div>}
                </div>
                <div className="p-3">
                  <p className="text-sm font-semibold truncate mb-1">{m.title}</p>
                  <div className="flex items-center justify-between">
                    <span className={'px-2 py-0.5 rounded-full text-[10px] font-bold ' + (m.type === 'lost' ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600')}>
                      {m.type === 'lost' ? '寻物' : '招领'}
                    </span>
                    <span className={'px-2 py-0.5 rounded-full text-[10px] font-bold ' + (m.score >= 60 ? 'bg-red-100 text-red-600' : m.score >= 40 ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-600')}>
                      匹配 {m.score}分
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-slate-500 space-y-0.5">
                    <p className="flex items-center gap-1"><span className="material-symbols-outlined text-xs">location_on</span>{m.location || '未知'}</p>
                    <p className="flex items-center gap-1"><span className="material-symbols-outlined text-xs">person</span>{m.publisher_name || '匿名'}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Comments Section */}
      <div className="mt-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">forum</span>
          留言板 <span className="text-sm font-normal text-slate-400">({comments.length})</span>
        </h3>
        {/* Input */}
        <div className="flex gap-3 mb-6">
          <div className="size-9 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm shrink-0">
            {getUser()?.name?.[0] || '?'}
          </div>
          <div className="flex-1 flex gap-2">
            <input type="text" value={commentText} onChange={e => setCommentText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !commentLoading) submitComment(); }}
              className="flex-1 px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20"
              placeholder={getUser() ? '写下你的留言...' : '请先登录后留言'} disabled={!getUser()} />
            <button type="button" onClick={submitComment} disabled={commentLoading || !getUser() || !commentText.trim()}
              className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1">
              {commentLoading ? <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span> : <span className="material-symbols-outlined text-sm">send</span>}
              发送
            </button>
          </div>
        </div>
        {/* List */}
        {comments.length === 0 ? (
          <p className="text-center text-slate-400 text-sm py-6">暂无留言，来说点什么吧</p>
        ) : (
          <div className="space-y-4">
            {comments.map(c => (
              <div key={c.id} className="flex gap-3">
                <div className="size-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-500 shrink-0 overflow-hidden">
                  {c.avatar_url ? <img src={c.avatar_url} alt="" className="w-full h-full object-cover" /> : (c.user_name?.[0] || '?')}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-semibold">{c.user_name}</span>
                    <span className="text-xs text-slate-400">{fmtTime(c.created_at)}</span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 mt-1 break-words">{c.content}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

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
}