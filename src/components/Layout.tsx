import React, { useEffect, useState } from 'react';
import { Link, useLocation, Outlet, useNavigate, useSearchParams } from 'react-router-dom';

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [sidebarSearch, setSidebarSearch] = useState('');

  // 设置管理端标题
  useEffect(() => {
    document.title = '校园失物招领管理系统';
  }, []);

  useEffect(() => {
    const user = localStorage.getItem('admin_user');
    if (!user) {
      navigate('/login');
    }
  }, [navigate]);

  // Sync sidebar search input with URL param
  useEffect(() => {
    setSidebarSearch(searchParams.get('q') || '');
  }, [location.pathname]);

  const adminUser = JSON.parse(localStorage.getItem('admin_user') || '{"name":"Admin","role":"admin"}');

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const menuItems = [
    { path: '/dashboard', icon: 'dashboard', label: '数据统计' },
    { path: '/users', icon: 'group', label: '用户管理' },
    { path: '/audit', icon: 'description', label: '内容管理' },
    { path: '/settings', icon: 'settings', label: '系统设置' },
  ];

  const handleLogout = () => {
    localStorage.removeItem('admin_user');
    navigate('/login');
  };

  // Sidebar search config per route
  const searchConfig: Record<string, { placeholder: string; icon: string }> = {
    '/users': { placeholder: '搜索用户...', icon: 'person_search' },
    '/audit': { placeholder: '搜索物品...', icon: 'search' },
  };
  const currentSearch = searchConfig[location.pathname];

  const handleSidebarSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = sidebarSearch.trim();
    navigate(q ? `${location.pathname}?q=${encodeURIComponent(q)}` : location.pathname);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background-light dark:bg-background-dark font-display text-slate-900 dark:text-slate-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 transition-all duration-300">
        <div className="p-6 flex items-center gap-3">
          <div className="bg-primary text-white p-2 rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined">dataset</span>
          </div>
          <h1 className="font-bold text-lg tracking-tight">校园失物招领</h1>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors cursor-pointer ${isActive(item.path)
                  ? 'bg-primary/10 text-primary'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              <span className="font-medium text-sm">{item.label}</span>
            </Link>
          ))}

        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 p-2 rounded-xl">
            <div className="size-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
              {adminUser.name?.[0] || 'A'}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold truncate">{adminUser.name || 'Admin User'}</p>
              <p className="text-xs text-slate-500 truncate">超级管理员</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-8 sticky top-0 z-10 shrink-0">
          {/* Header Search */}
          <div className="flex-1 max-w-md">
            {currentSearch ? (
              <form onSubmit={handleSidebarSearch}>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">{currentSearch.icon}</span>
                  <input
                    type="text"
                    value={sidebarSearch}
                    onChange={(e) => setSidebarSearch(e.target.value)}
                    placeholder={currentSearch.placeholder}
                    className="w-full pl-10 pr-8 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 placeholder:text-slate-400 transition-all"
                  />
                  {sidebarSearch && (
                    <button
                      type="button"
                      onClick={() => { setSidebarSearch(''); navigate(location.pathname); }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      <span className="material-symbols-outlined text-sm">close</span>
                    </button>
                  )}
                </div>
              </form>
            ) : <div />}
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 font-medium text-sm px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-700"
            >
              <span>退出登录</span>
              <span className="material-symbols-outlined text-sm">logout</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
