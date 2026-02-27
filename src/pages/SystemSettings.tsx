import React, { useEffect, useState } from 'react';

interface Announcement {
  id: number;
  title: string;
  content: string;
  status: 'published' | 'draft';
  created_at: string;
}

interface Comment {
  id: number;
  item_id: number;
  user_id: number;
  content: string;
  user_name: string;
  avatar_url: string;
  item_title: string;
  created_at: string;
}

export default function SystemSettings() {
  // Settings state
  const [settings, setSettings] = useState({ site_name: '', contact_email: '', contact_phone: '' });
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState('');

  // Announcements state
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [showAnnForm, setShowAnnForm] = useState(false);
  const [editAnn, setEditAnn] = useState<Announcement | null>(null);
  const [annForm, setAnnForm] = useState({ title: '', content: '', status: 'draft' as string });
  const [annSaving, setAnnSaving] = useState(false);

  // Read stats state
  const [readStats, setReadStats] = useState<{ totalUsers: number; readCount: number; reads: { name: string; username: string; read_at: string }[] } | null>(null);
  const [readStatsAnn, setReadStatsAnn] = useState<Announcement | null>(null);

  // Comments state
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentPage, setCommentPage] = useState(1);
  const [commentTotal, setCommentTotal] = useState(0);
  const [commentPages, setCommentPages] = useState(1);

  // Fetch data
  const fetchSettings = () => fetch('/api/settings').then(r => r.json()).then(setSettings).catch(() => {});
  const fetchAnnouncements = () => fetch('/api/announcements').then(r => r.json()).then(setAnnouncements).catch(() => {});
  const fetchComments = (p = 1) => fetch(`/api/admin/comments?page=${p}&limit=5`).then(r => r.json()).then(d => {
    setComments(d.comments); setCommentTotal(d.total); setCommentPages(d.totalPages); setCommentPage(d.page);
  }).catch(() => {});

  useEffect(() => { fetchSettings(); fetchAnnouncements(); fetchComments(); }, []);

  // Save settings
  const saveSettings = async () => {
    setSettingsSaving(true); setSettingsMsg('');
    try {
      const res = await fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings) });
      const data = await res.json();
      if (data.success) setSettingsMsg('保存成功');
      else setSettingsMsg('保存失败');
    } catch { setSettingsMsg('服务器连接失败'); }
    finally { setSettingsSaving(false); setTimeout(() => setSettingsMsg(''), 2000); }
  };

  // Announcement CRUD
  const openAnnForm = (ann?: Announcement) => {
    if (ann) { setEditAnn(ann); setAnnForm({ title: ann.title, content: ann.content, status: ann.status }); }
    else { setEditAnn(null); setAnnForm({ title: '', content: '', status: 'draft' }); }
    setShowAnnForm(true);
  };

  const saveAnn = async () => {
    if (!annForm.title.trim()) { alert('请输入公告标题'); return; }
    setAnnSaving(true);
    try {
      const url = editAnn ? `/api/announcements/${editAnn.id}` : '/api/announcements';
      const method = editAnn ? 'PUT' : 'POST';
      await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(annForm) });
      setShowAnnForm(false); fetchAnnouncements();
    } catch { alert('操作失败'); }
    finally { setAnnSaving(false); }
  };

  const deleteAnn = async (id: number) => {
    if (!confirm('确认删除此公告？')) return;
    await fetch(`/api/announcements/${id}`, { method: 'DELETE' });
    fetchAnnouncements();
  };

  const toggleAnnStatus = async (ann: Announcement) => {
    const newStatus = ann.status === 'published' ? 'draft' : 'published';
    await fetch(`/api/announcements/${ann.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: ann.title, content: ann.content, status: newStatus }),
    });
    fetchAnnouncements();
  };

  // Delete comment
  const deleteComment = async (id: number) => {
    if (!confirm('确认删除此留言？')) return;
    await fetch(`/api/admin/comments/${id}`, { method: 'DELETE' });
    fetchComments(commentPage);
  };

  // View read stats
  const viewReadStats = async (ann: Announcement) => {
    setReadStatsAnn(ann);
    const res = await fetch(`/api/announcements/${ann.id}/reads`);
    const data = await res.json();
    setReadStats(data);
  };


  return (
    <div className="max-w-5xl mx-auto space-y-12">
      {/* Section 1: Basic Settings */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">基础设置</h2>
            <p className="text-slate-500 mt-1">管理平台的基本信息和联系方式</p>
          </div>
          <div className="flex items-center gap-3">
            {settingsMsg && <span className="text-sm text-emerald-600 font-medium">{settingsMsg}</span>}
            <button onClick={saveSettings} disabled={settingsSaving} className="bg-primary hover:bg-primary/90 text-white px-6 py-2.5 rounded-lg font-semibold transition-all shadow-sm flex items-center gap-2 disabled:opacity-50">
              {settingsSaving ? <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span> : <span className="material-symbols-outlined text-lg">save</span>}
              {settingsSaving ? '保存中...' : '保存更改'}
            </button>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">站点名称</label>
              <input value={settings.site_name} onChange={e => setSettings(s => ({ ...s, site_name: e.target.value }))}
                className="w-full rounded-lg border-slate-200 dark:border-slate-700 dark:bg-slate-800 focus:ring-2 focus:ring-primary/20 h-12 px-4 outline-none border" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">联系邮箱</label>
              <input value={settings.contact_email} onChange={e => setSettings(s => ({ ...s, contact_email: e.target.value }))}
                className="w-full rounded-lg border-slate-200 dark:border-slate-700 dark:bg-slate-800 focus:ring-2 focus:ring-primary/20 h-12 px-4 outline-none border" type="email" />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">联系电话</label>
              <input value={settings.contact_phone} onChange={e => setSettings(s => ({ ...s, contact_phone: e.target.value }))}
                className="w-full rounded-lg border-slate-200 dark:border-slate-700 dark:bg-slate-800 focus:ring-2 focus:ring-primary/20 h-12 px-4 outline-none border" type="tel" />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Announcements */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">公告管理</h2>
            <p className="text-slate-500 mt-1">管理并向用户推送系统公告</p>
          </div>
          <button onClick={() => openAnnForm()} className="bg-primary/10 hover:bg-primary/20 text-primary px-5 py-2.5 rounded-lg font-semibold transition-all flex items-center gap-2">
            <span className="material-symbols-outlined text-lg">add</span>新增公告
          </button>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">标题</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">日期</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">状态</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {announcements.map(ann => (
                <tr key={ann.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-4">
                    <p className="font-medium text-sm">{ann.title}</p>
                    {ann.content && <p className="text-xs text-slate-500 mt-0.5 truncate max-w-xs">{ann.content}</p>}
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-sm">{ann.created_at}</td>
                  <td className="px-6 py-4">
                    <button onClick={() => toggleAnnStatus(ann)} className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium cursor-pointer ${ann.status === 'published' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
                      {ann.status === 'published' ? '已发布' : '草稿'}
                    </button>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {ann.status === 'published' && (
                      <button onClick={() => viewReadStats(ann)} className="p-2 text-slate-400 hover:text-emerald-500 transition-colors" title="查看已读"><span className="material-symbols-outlined text-lg">visibility</span></button>
                    )}
                    <button onClick={() => openAnnForm(ann)} className="p-2 text-slate-400 hover:text-primary transition-colors"><span className="material-symbols-outlined text-lg">edit</span></button>
                    <button onClick={() => deleteAnn(ann.id)} className="p-2 text-slate-400 hover:text-red-500 transition-colors"><span className="material-symbols-outlined text-lg">delete</span></button>
                  </td>
                </tr>
              ))}
              {announcements.length === 0 && (
                <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-400"><span className="material-symbols-outlined text-3xl mb-2 block">campaign</span>暂无公告</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Comments Management */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">留言管理</h2>
            <p className="text-slate-500 mt-1">审核和管理用户在物品详情页的留言</p>
          </div>
          <span className="text-sm text-slate-500">共 {commentTotal} 条留言</span>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {comments.map(c => (
              <div key={c.id} className="p-5 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0 overflow-hidden">
                    {c.avatar_url ? <img src={c.avatar_url} alt="" className="w-full h-full object-cover" /> : (c.user_name?.[0] || 'U')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">{c.user_name || '匿名'}</span>
                      <span className="text-xs text-slate-400">{c.created_at}</span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">{c.content}</p>
                    {c.item_title && <p className="text-xs text-slate-400 mt-1">物品：{c.item_title}</p>}
                  </div>
                </div>
                <button onClick={() => deleteComment(c.id)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all shrink-0" title="删除">
                  <span className="material-symbols-outlined text-lg">delete</span>
                </button>
              </div>
            ))}
            {comments.length === 0 && (
              <div className="px-6 py-12 text-center text-slate-400">
                <span className="material-symbols-outlined text-3xl mb-2 block">chat_bubble</span>暂无留言
              </div>
            )}
          </div>
          {commentPages > 1 && (
            <div className="bg-slate-50 dark:bg-slate-800/30 px-6 py-4 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-500">第 {commentPage} 页，共 {commentPages} 页</span>
              <div className="flex gap-2">
                <button onClick={() => fetchComments(commentPage - 1)} disabled={commentPage <= 1} className="p-2 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-50 hover:bg-slate-100">
                  <span className="material-symbols-outlined text-sm">chevron_left</span>
                </button>
                <button onClick={() => fetchComments(commentPage + 1)} disabled={commentPage >= commentPages} className="p-2 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-50 hover:bg-slate-100">
                  <span className="material-symbols-outlined text-sm">chevron_right</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Announcement Modal */}
      {showAnnForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setShowAnnForm(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg m-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-lg font-bold">{editAnn ? '编辑公告' : '新增公告'}</h3>
              <button onClick={() => setShowAnnForm(false)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">标题 *</label>
                <input value={annForm.title} onChange={e => setAnnForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">内容</label>
                <textarea value={annForm.content} onChange={e => setAnnForm(f => ({ ...f, content: e.target.value }))} rows={4}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20 resize-none" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">状态</label>
                <select value={annForm.status} onChange={e => setAnnForm(f => ({ ...f, status: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none">
                  <option value="draft">草稿</option><option value="published">发布</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 p-6 border-t border-slate-200 dark:border-slate-800">
              <button onClick={() => setShowAnnForm(false)} className="px-5 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50">取消</button>
              <button onClick={saveAnn} disabled={annSaving} className="px-5 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2">
                {annSaving && <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>}
                {annSaving ? '保存中...' : '保存'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Read Stats Modal */}
      {readStatsAnn && readStats && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => { setReadStatsAnn(null); setReadStats(null); }}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md max-h-[80vh] overflow-hidden m-4 flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-lg font-bold">公告已读统计</h3>
                <p className="text-xs text-slate-500 mt-1 truncate">{readStatsAnn.title}</p>
              </div>
              <button onClick={() => { setReadStatsAnn(null); setReadStats(null); }} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="p-6 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-6">
                <div className="text-center">
                  <p className="text-2xl font-black text-primary">{readStats.readCount}</p>
                  <p className="text-xs text-slate-500">已了解</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-black text-slate-400">{readStats.totalUsers - readStats.readCount}</p>
                  <p className="text-xs text-slate-500">未了解</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-black">{readStats.totalUsers}</p>
                  <p className="text-xs text-slate-500">总用户</p>
                </div>
                <div className="flex-1">
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${readStats.totalUsers > 0 ? Math.round(readStats.readCount / readStats.totalUsers * 100) : 0}%` }}></div>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 text-right">{readStats.totalUsers > 0 ? Math.round(readStats.readCount / readStats.totalUsers * 100) : 0}%</p>
                </div>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {readStats.reads.length > 0 ? (
                <div className="space-y-2">
                  {readStats.reads.map((r, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-emerald-500 text-lg">check_circle</span>
                        <span className="text-sm font-medium">{r.name}</span>
                        <span className="text-xs text-slate-400">({r.username})</span>
                      </div>
                      <span className="text-xs text-slate-400">{r.read_at}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400 text-sm">暂无用户了解此公告</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
