import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

interface Announcement {
  id: number;
  title: string;
  content: string;
  created_at: string;
  is_read: number;
}

export default function Announcements() {
  const user = JSON.parse(localStorage.getItem('campus_user') || 'null');
  const [list, setList] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchList = () => {
    fetch(`/api/user/announcements?user_id=${user?.id || 0}`)
      .then(r => r.json()).then(setList).catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchList(); }, []);

  const handleAck = async (annId: number) => {
    if (!user) return;
    await fetch(`/api/announcements/${annId}/read`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: user.id }),
    });
    setList(prev => prev.map(a => a.id === annId ? { ...a, is_read: 1 } : a));
  };

  if (loading) return (
    <div className="flex justify-center py-20">
      <span className="material-symbols-outlined text-4xl text-primary animate-spin">progress_activity</span>
    </div>
  );

  return (
    <div className="max-w-[800px] mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center gap-2 mb-6">
        <Link to="/user/home" className="flex items-center gap-1 text-sm text-slate-500 hover:text-primary">
          <span className="material-symbols-outlined text-lg">arrow_back</span>返回首页
        </Link>
      </div>
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold">系统公告</h1>
        <p className="text-sm text-slate-500 mt-2">查看平台最新公告通知</p>
      </div>

      {list.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <span className="material-symbols-outlined text-5xl mb-3 block">campaign</span>
          <p>暂无公告</p>
        </div>
      ) : (
        <div className="space-y-4">
          {list.map(ann => (
            <div key={ann.id} className={`bg-white dark:bg-slate-900 rounded-xl border p-6 transition-colors ${ann.is_read ? 'border-slate-200 dark:border-slate-800 opacity-75' : 'border-primary/30 shadow-sm'}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-primary">campaign</span>
                    <h3 className="font-bold text-base">{ann.title}</h3>
                    {!ann.is_read && <span className="px-2 py-0.5 bg-red-100 text-red-600 text-xs font-bold rounded-full">未读</span>}
                    {ann.is_read === 1 && <span className="px-2 py-0.5 bg-emerald-100 text-emerald-600 text-xs font-bold rounded-full">已了解</span>}
                  </div>
                  {ann.content && <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-3 whitespace-pre-wrap">{ann.content}</p>}
                  <p className="text-xs text-slate-400">{ann.created_at}</p>
                </div>
                <div className="shrink-0">
                  {ann.is_read ? (
                    <span className="flex items-center gap-1 text-emerald-500 text-sm font-medium">
                      <span className="material-symbols-outlined text-lg">check_circle</span>已了解
                    </span>
                  ) : (
                    <button onClick={() => handleAck(ann.id)}
                      className="px-4 py-2 bg-primary text-white text-sm font-bold rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm">done_all</span>了解公告
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
