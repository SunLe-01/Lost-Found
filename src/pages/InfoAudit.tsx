import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

interface Item {
  id: number;
  title: string;
  description: string;
  category: string;
  type: string;
  location: string;
  detail_location: string;
  image_url: string;
  contact_name: string;
  contact_info: string;
  lost_time: string;
  status: string;
  publisher_name: string;
  created_at: string;
}

const categories = ['电子产品', '钥匙', '钱包/卡包', '证件/校园卡', '书包/文具', '雨伞/衣物', '其他'];
const locationList = ['图书馆', '食堂', '操场', '教学楼', '宿舍区', '实验室', '其他'];

type TabFilter = '全部' | '待审核' | '已发布' | '成功/归档';

export default function InfoAudit() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<Item[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<TabFilter>('全部');
  const [stats, setStats] = useState({ pending: 0, today: 0, archived: 0, rejected: 0 });
  const [editItem, setEditItem] = useState<Item | null>(null);
  const [editForm, setEditForm] = useState({ title: '', description: '', category: '', type: 'lost', location: '', detail_location: '', lost_time: '', image_url: '', contact_name: '', contact_info: '' });
  const [editSaving, setEditSaving] = useState(false);

  // Sync search from sidebar URL param
  useEffect(() => {
    const q = searchParams.get('q') || '';
    setSearch(q);
    setPage(1);
  }, [searchParams]);

  const tabToStatus: Record<TabFilter, string | undefined> = {
    '全部': undefined,
    '待审核': 'pending',
    '已发布': 'published',
    '成功/归档': 'archived',
  };

  const fetchItems = useCallback(async () => {
    const params = new URLSearchParams({ page: String(page), limit: '10' });
    if (search) params.set('search', search);
    const statusVal = tabToStatus[activeTab];
    if (statusVal) params.set('status', statusVal);

    const res = await fetch(`/api/items?${params}`);
    const data = await res.json();
    setItems(data.items);
    setTotal(data.total);
    setTotalPages(data.totalPages);
  }, [page, search, activeTab]);

  const fetchStats = async () => {
    const res = await fetch('/api/stats');
    const data = await res.json();
    setStats({
      pending: data.pendingItems,
      today: data.todayItems,
      archived: data.foundItems,
      rejected: data.rejectedItems,
    });
  };

  useEffect(() => { fetchItems(); }, [fetchItems]);
  useEffect(() => { fetchStats(); }, []);

  const updateStatus = async (id: number, status: string) => {
    await fetch(`/api/items/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    fetchItems();
    fetchStats();
  };

  const deleteItem = async (id: number) => {
    if (!confirm('确认删除此条记录？')) return;
    await fetch(`/api/items/${id}`, { method: 'DELETE' });
    fetchItems();
    fetchStats();
  };

  const openEdit = (item: Item) => {
    setEditItem(item);
    setEditForm({
      title: item.title || '', description: item.description || '', category: item.category || '',
      type: item.type || 'lost', location: item.location || '', detail_location: item.detail_location || '',
      lost_time: item.lost_time || '', image_url: item.image_url || '',
      contact_name: item.contact_name || '', contact_info: item.contact_info || '',
    });
  };

  const saveEdit = async () => {
    if (!editItem) return;
    if (!editForm.title.trim() || !editForm.category || !editForm.location) { alert('请填写必填字段'); return; }
    setEditSaving(true);
    try {
      const res = await fetch(`/api/items/${editItem.id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (data.success) { setEditItem(null); fetchItems(); }
      else alert(data.message || '保存失败');
    } catch { alert('服务器连接失败'); }
    finally { setEditSaving(false); }
  };

  const statusConfig: Record<string, { label: string; className: string; icon?: string }> = {
    pending: { label: '待审核', className: 'text-amber-600', icon: 'w-2 h-2 rounded-full bg-amber-500 animate-pulse' },
    published: { label: '已发布', className: 'text-blue-600', icon: 'w-2 h-2 rounded-full bg-blue-500' },
    found: { label: '已认领', className: 'text-emerald-600', icon: 'w-2 h-2 rounded-full bg-emerald-500' },
    archived: { label: '成功/归档', className: 'text-slate-500' },
    rejected: { label: '已拒绝', className: 'text-red-500', icon: 'w-2 h-2 rounded-full bg-red-500' },
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-xl font-bold">信息审核与管理</h2>
        <span className="text-sm font-medium text-slate-500">{new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-slate-500 text-sm font-medium mb-1">待审核</p>
          <h3 className="text-3xl font-bold">{stats.pending}</h3>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-slate-500 text-sm font-medium mb-1">今日新增</p>
          <h3 className="text-3xl font-bold">{stats.today}</h3>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-slate-500 text-sm font-medium mb-1">已结案</p>
          <h3 className="text-3xl font-bold">{stats.archived}</h3>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-slate-500 text-sm font-medium mb-1">已拒绝</p>
          <h3 className="text-3xl font-bold">{stats.rejected}</h3>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
        {/* Filters */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex border-b lg:border-none border-slate-100 dark:border-slate-800">
            {(['全部', '待审核', '已发布', '成功/归档'] as TabFilter[]).map((tab) => (
              <button
                key={tab}
                onClick={() => { setActiveTab(tab); setPage(1); }}
                className={`px-4 py-2 text-sm font-medium ${activeTab === tab ? 'font-bold border-b-2 border-primary text-primary' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <div className="relative group">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors">search</span>
              <input
                className="pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-lg text-sm focus:ring-2 focus:ring-primary w-64 lg:w-80 outline-none"
                placeholder="搜索物品名称或关键词..."
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4">物品信息</th>
                <th className="px-6 py-4">发布人</th>
                <th className="px-6 py-4">类型</th>
                <th className="px-6 py-4">状态</th>
                <th className="px-6 py-4">发布时间</th>
                <th className="px-6 py-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((item) => {
                const sc = statusConfig[item.status] || { label: item.status, className: 'text-slate-500' };
                return (
                  <tr key={item.id} className={`hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors ${item.status === 'archived' ? 'opacity-75' : ''}`}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-lg bg-slate-200 shrink-0 overflow-hidden ${item.status === 'archived' ? 'grayscale' : ''}`}>
                          {item.image_url ? (
                            <img alt={item.title} className="w-full h-full object-cover" src={item.image_url} />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                              <span className="material-symbols-outlined">inventory_2</span>
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{item.title}</p>
                          <p className="text-xs text-slate-500 truncate">{item.description || `${item.location} ${item.detail_location}`}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm">{item.publisher_name || item.contact_name || '匿名'}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${item.type === 'lost' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'}`}>
                        {item.type === 'lost' ? '失物 (Lost)' : '招领 (Found)'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`flex items-center gap-1.5 text-xs font-semibold ${sc.className}`}>
                        {sc.icon ? <span className={sc.icon}></span> : <span className="material-symbols-outlined text-sm">archive</span>}
                        {sc.label}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">{item.created_at}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {item.status === 'pending' && (
                          <>
                            <button
                              onClick={() => updateStatus(item.id, 'published')}
                              className="px-3 py-1.5 bg-primary text-white text-xs font-bold rounded-lg hover:bg-blue-600 transition-colors"
                            >
                              审核通过
                            </button>
                            <button
                              onClick={() => updateStatus(item.id, 'rejected')}
                              className="px-3 py-1.5 bg-red-50 text-red-600 text-xs font-bold rounded-lg hover:bg-red-100 transition-colors"
                            >
                              拒绝
                            </button>
                            <button onClick={() => openEdit(item)} className="p-1.5 text-slate-400 hover:text-primary hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg" title="编辑">
                              <span className="material-symbols-outlined text-lg">edit</span>
                            </button>
                          </>
                        )}
                        {item.status === 'published' && (
                          <>
                            <button onClick={() => openEdit(item)} className="p-1.5 text-slate-400 hover:text-primary hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg" title="编辑">
                              <span className="material-symbols-outlined text-lg">edit</span>
                            </button>
                            <button
                              onClick={() => updateStatus(item.id, 'archived')}
                              className="p-1.5 text-slate-400 hover:text-primary hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg"
                              title="标记成功"
                            >
                              <span className="material-symbols-outlined text-lg">check_circle</span>
                            </button>
                            <button
                              onClick={() => deleteItem(item.id)}
                              className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                              title="删除"
                            >
                              <span className="material-symbols-outlined text-lg">delete</span>
                            </button>
                          </>
                        )}
                        {item.status === 'rejected' && (
                          <>
                            <button
                              onClick={() => updateStatus(item.id, 'pending')}
                              className="p-1.5 text-slate-400 hover:text-primary hover:bg-blue-50 rounded-lg"
                              title="恢复"
                            >
                              <span className="material-symbols-outlined text-lg">settings_backup_restore</span>
                            </button>
                            <button
                              onClick={() => deleteItem(item.id)}
                              className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                              title="删除"
                            >
                              <span className="material-symbols-outlined text-lg">delete</span>
                            </button>
                          </>
                        )}
                        {item.status === 'archived' && (
                          <span className="text-slate-400 text-xs font-bold border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5">已归档</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    <span className="material-symbols-outlined text-3xl mb-2 block">inbox</span>
                    暂无数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {/* Pagination */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <p className="text-xs font-medium text-slate-500">显示第 {(page - 1) * 10 + 1} 到 {Math.min(page * 10, total)} 条，共 {total} 条记录</p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-2 text-slate-400 hover:text-slate-600 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-lg">chevron_left</span>
            </button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`w-8 h-8 rounded-lg text-xs font-medium ${page === p ? 'bg-primary text-white font-bold' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-2 text-slate-400 hover:text-slate-600 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-lg">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setEditItem(null)}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-lg font-bold">编辑物品信息</h3>
              <button onClick={() => setEditItem(null)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">物品名称 *</label>
                  <input value={editForm.title} onChange={e => setEditForm(f => ({...f, title: e.target.value}))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">类型</label>
                  <select value={editForm.type} onChange={e => setEditForm(f => ({...f, type: e.target.value}))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none">
                    <option value="lost">寻物</option><option value="found">招领</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">分类 *</label>
                  <select value={editForm.category} onChange={e => setEditForm(f => ({...f, category: e.target.value}))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none">
                    <option value="">请选择</option>{categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">地点 *</label>
                  <select value={editForm.location} onChange={e => setEditForm(f => ({...f, location: e.target.value}))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none">
                    <option value="">请选择</option>{locationList.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">详细描述</label>
                <textarea value={editForm.description} onChange={e => setEditForm(f => ({...f, description: e.target.value}))} rows={3}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none resize-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">详细位置</label>
                  <input value={editForm.detail_location} onChange={e => setEditForm(f => ({...f, detail_location: e.target.value}))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">时间</label>
                  <input type="datetime-local" value={editForm.lost_time} onChange={e => setEditForm(f => ({...f, lost_time: e.target.value}))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">联系人</label>
                  <input value={editForm.contact_name} onChange={e => setEditForm(f => ({...f, contact_name: e.target.value}))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">联系方式</label>
                  <input value={editForm.contact_info} onChange={e => setEditForm(f => ({...f, contact_info: e.target.value}))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">图片链接</label>
                <input value={editForm.image_url} onChange={e => setEditForm(f => ({...f, image_url: e.target.value}))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none" placeholder="https://..." />
                {editForm.image_url && <img src={editForm.image_url} alt="" className="w-20 h-20 object-cover rounded-lg mt-2" />}
              </div>
            </div>
            <div className="flex justify-end gap-3 p-6 border-t border-slate-200 dark:border-slate-800">
              <button onClick={() => setEditItem(null)} className="px-5 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50">取消</button>
              <button onClick={saveEdit} disabled={editSaving} className="px-5 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2">
                {editSaving && <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>}
                {editSaving ? '保存中...' : '保存修改'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
