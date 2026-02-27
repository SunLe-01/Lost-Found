import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';

interface Stats {
  totalUsers: number;
  totalItems: number;
  pendingItems: number;
  publishedItems: number;
  foundItems: number;
  todayItems: number;
  successRate: number;
  areaStats: { location: string; count: number }[];
}

interface Item {
  id: number;
  title: string;
  location: string;
  publisher_name: string;
  status: string;
  type: string;
  created_at: string;
}

interface ChartData {
  dailyTrend: { date: string; lost: number; found: number }[];
  categoryStats: { category: string; count: number }[];
  areaStats: { location: string; lost: number; found: number }[];
  statusStats: { status: string; count: number }[];
}

const statusMap: Record<string, { label: string; className: string }> = {
  pending: { label: '待审核', className: 'bg-amber-100 text-amber-600' },
  published: { label: '寻找中', className: 'bg-amber-100 text-amber-600' },
  found: { label: '已认领', className: 'bg-emerald-100 text-emerald-600' },
  archived: { label: '已归还', className: 'bg-indigo-100 text-indigo-600' },
  rejected: { label: '已拒绝', className: 'bg-red-100 text-red-600' },
};

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentItems, setRecentItems] = useState<Item[]>([]);
  const [charts, setCharts] = useState<ChartData | null>(null);

  useEffect(() => {
    fetch('/api/stats').then(r => r.json()).then(setStats).catch(console.error);
    fetch('/api/items?limit=5').then(r => r.json()).then(d => setRecentItems(d.items)).catch(console.error);
    fetch('/api/stats/charts').then(r => r.json()).then(setCharts).catch(console.error);
  }, []);

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}分钟前`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}小时前`;
    const days = Math.floor(hours / 24);
    return `${days}天前`;
  };

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <span className="material-symbols-outlined text-4xl text-primary animate-spin">progress_activity</span>
          <p className="mt-2 text-slate-500">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white leading-tight">系统概览</h2>
          <p className="text-slate-500 mt-1">欢迎回来，这是最新的校园失物招领数据监控。</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex justify-between items-start">
            <p className="text-slate-500 text-sm font-medium">今日发布</p>
            <span className="bg-emerald-100 text-emerald-600 text-xs font-bold px-2 py-1 rounded-full">
              <span className="material-symbols-outlined text-[12px]">trending_up</span>
            </span>
          </div>
          <p className="text-3xl font-black mt-2">{stats.todayItems}</p>
          <div className="mt-4 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div className="bg-primary h-full rounded-full" style={{ width: `${Math.min((stats.todayItems / Math.max(stats.totalItems, 1)) * 100 * 5, 100)}%` }}></div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex justify-between items-start">
            <p className="text-slate-500 text-sm font-medium">成功寻回</p>
            <span className="bg-emerald-100 text-emerald-600 text-xs font-bold px-2 py-1 rounded-full">{stats.successRate}%</span>
          </div>
          <p className="text-3xl font-black mt-2">{stats.foundItems}</p>
          <div className="mt-4 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${stats.successRate}%` }}></div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex justify-between items-start">
            <p className="text-slate-500 text-sm font-medium">待处理</p>
            <span className="bg-amber-100 text-amber-600 text-xs font-bold px-2 py-1 rounded-full">{stats.pendingItems}</span>
          </div>
          <p className="text-3xl font-black mt-2">{stats.pendingItems + stats.publishedItems}</p>
          <div className="mt-4 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div className="bg-amber-500 h-full rounded-full" style={{ width: `${Math.min(((stats.pendingItems + stats.publishedItems) / Math.max(stats.totalItems, 1)) * 100, 100)}%` }}></div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex justify-between items-start">
            <p className="text-slate-500 text-sm font-medium">用户总数</p>
          </div>
          <p className="text-3xl font-black mt-2">{stats.totalUsers.toLocaleString()}</p>
          <div className="mt-4 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div className="bg-indigo-500 h-full rounded-full" style={{ width: '85%' }}></div>
          </div>
        </div>
      </div>

      {/* Charts Row 1: Line Chart + Pie Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Trend Line Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="font-bold text-lg mb-1">每日趋势</h3>
          <p className="text-xs text-slate-500 mb-4">近14天失物与招领发布数量</p>
          {charts ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={charts.dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="lost" name="失物" stroke="#f97316" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="found" name="招领" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : <div className="h-[280px] flex items-center justify-center text-slate-400">加载中...</div>}
        </div>

        {/* Category Pie Chart */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
          <h3 className="font-bold text-lg mb-1">分类占比</h3>
          <p className="text-xs text-slate-500 mb-4">各类物品发布数量分布</p>
          {charts && charts.categoryStats.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={charts.categoryStats} dataKey="count" nameKey="category" cx="50%" cy="50%" outerRadius={75} innerRadius={40} paddingAngle={2} label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`} labelLine={{ stroke: '#94a3b8' }} style={{ fontSize: 11 }}>
                    {charts.categoryStats.map((_, i) => <Cell key={i} fill={['#3b82f6','#f97316','#10b981','#8b5cf6','#ec4899','#f59e0b','#6366f1'][i % 7]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-2 mt-2">
                {charts.categoryStats.map((c, i) => (
                  <span key={c.category} className="flex items-center gap-1 text-xs text-slate-500">
                    <span className="w-2 h-2 rounded-full" style={{ background: ['#3b82f6','#f97316','#10b981','#8b5cf6','#ec4899','#f59e0b','#6366f1'][i % 7] }}></span>
                    {c.category} ({c.count})
                  </span>
                ))}
              </div>
            </>
          ) : <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">暂无数据</div>}
        </div>
      </div>

      {/* Charts Row 2: Bar Chart + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Area Bar Chart */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="font-bold text-lg mb-1">区域统计</h3>
          <p className="text-xs text-slate-500 mb-4">各地点失物与招领数量对比</p>
          {charts && charts.areaStats.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={charts.areaStats} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis type="category" dataKey="location" tick={{ fontSize: 11 }} stroke="#94a3b8" width={60} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="lost" name="失物" fill="#f97316" radius={[0, 4, 4, 0]} barSize={14} />
                <Bar dataKey="found" name="招领" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="h-[280px] flex items-center justify-center text-slate-400 text-sm">暂无数据</div>}
        </div>
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-bold text-lg">最近动态</h3>
          </div>
          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">物品名称</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">地点</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">发布者</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">状态</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 flex items-center gap-3">
                      <div className="size-8 bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center justify-center">
                        <span className="material-symbols-outlined text-sm">inventory_2</span>
                      </div>
                      <span className="text-sm font-medium">{item.title}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">{item.location}</td>
                    <td className="px-6 py-4 text-sm">{item.publisher_name || '匿名'}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-[10px] font-black uppercase rounded ${statusMap[item.status]?.className || 'bg-slate-100 text-slate-600'}`}>
                        {statusMap[item.status]?.label || item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-400 text-right font-medium">{formatTime(item.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Row 3: Status Pie + Quick Info Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center">
          <div className="w-full">
            <h3 className="font-bold text-lg mb-1">状态分布</h3>
            <p className="text-xs text-slate-500 mb-4">所有物品当前状态占比</p>
          </div>
          {charts && charts.statusStats.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={charts.statusStats.map(s => ({ ...s, label: statusMap[s.status]?.label || s.status }))} dataKey="count" nameKey="label" cx="50%" cy="50%" outerRadius={75} innerRadius={40} paddingAngle={2}>
                    {charts.statusStats.map((s, i) => <Cell key={i} fill={{ pending: '#f59e0b', published: '#3b82f6', found: '#10b981', archived: '#6366f1', rejected: '#ef4444' }[s.status] || '#94a3b8'} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-3 mt-2">
                {charts.statusStats.map(s => (
                  <span key={s.status} className="flex items-center gap-1 text-xs text-slate-500">
                    <span className="w-2 h-2 rounded-full" style={{ background: { pending: '#f59e0b', published: '#3b82f6', found: '#10b981', archived: '#6366f1', rejected: '#ef4444' }[s.status] || '#94a3b8' }}></span>
                    {statusMap[s.status]?.label || s.status} ({s.count})
                  </span>
                ))}
              </div>
            </>
          ) : <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">暂无数据</div>}
        </div>

        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-primary/5 border border-primary/10 p-4 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                <span className="material-symbols-outlined">inventory_2</span>
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">总发布数</p>
                <p className="text-xl font-black text-primary">{stats.totalItems}</p>
              </div>
            </div>
          </div>
          <div className="bg-emerald-500/5 border border-emerald-500/10 p-4 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-600">
                <span className="material-symbols-outlined">check_circle</span>
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">寻回率</p>
                <p className="text-xl font-black text-emerald-600">{stats.successRate}%</p>
              </div>
            </div>
          </div>
          <div className="bg-amber-500/5 border border-amber-500/10 p-4 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-600">
                <span className="material-symbols-outlined">pending</span>
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">待审核</p>
                <p className="text-xl font-black text-amber-600">{stats.pendingItems}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="p-8 border-t border-slate-200 dark:border-slate-800 text-center text-slate-400 text-xs font-medium">
        © 2024 校园失物招领管理系统后台. Powered by Admin Dashboard Hub.
      </footer>
    </div>
  );
}
