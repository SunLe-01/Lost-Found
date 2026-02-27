import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, Outlet, useNavigate } from 'react-router-dom';

export default function UserLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const user = JSON.parse(localStorage.getItem('campus_user') || 'null');

  // 设置用户端标题
  useEffect(() => {
    document.title = '校园失物招领';
  }, []);

  useEffect(() => {
    if (user?.id) {
      fetch(`/api/notifications?user_id=${user.id}&limit=1`)
        .then(r => r.json()).then(d => setUnreadCount(d.unread || 0)).catch(() => {});
    }
  }, [location.pathname]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowUserMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('campus_user');
    navigate('/user/login');
  };

  const navLinks = [
    { path: '/user/home', label: '首页' },
    { path: '/user/home?type=lost', label: '寻物启事' },
    { path: '/user/home?type=found', label: '招领启事' },
    { path: '/user/help', label: '帮助' },
  ];

  return (
    <div className="bg-background-light dark:bg-background-dark font-display text-slate-900 dark:text-slate-100 min-h-screen flex flex-col">
      <header className="sticky top-0 z-50 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-6 py-3 shadow-sm">
        <div className="flex items-center gap-8">
          <Link to="/user/home" className="flex items-center gap-3 text-primary">
            <div className="size-8 flex items-center justify-center rounded-lg bg-primary/10">
              <span className="material-symbols-outlined text-primary">school</span>
            </div>
            <h2 className="text-slate-900 dark:text-white text-lg font-bold tracking-tight">校园失物招领</h2>
          </Link>
          <nav className="hidden md:flex items-center gap-1 backdrop-blur-md bg-white/30 border border-white/50 rounded-xl p-1">
            {navLinks.map(link => (
              <Link key={link.label} to={link.path}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  location.pathname + location.search === link.path
                    ? 'text-primary bg-white/70 backdrop-blur-sm shadow-sm' : 'text-slate-500 hover:text-primary hover:bg-white/40'
                }`}>{link.label}</Link>
            ))}
            {user && (
              <Link to="/user/profile"
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  location.pathname.startsWith('/user/profile') ? 'text-primary bg-white/70 backdrop-blur-sm shadow-sm' : 'text-slate-500 hover:text-primary hover:bg-white/40'
                }`}>个人中心</Link>
            )}
          </nav>
        </div>
        <div className="flex items-center gap-4">
          {user ? (
            <>
              <Link to="/user/post" className="hidden sm:flex items-center justify-center rounded-lg h-10 px-5 bg-primary hover:bg-primary/90 text-white text-sm font-bold transition-colors shadow-sm">
                发布信息
              </Link>
              <Link to="/user/notifications" className="relative p-2 text-slate-500 hover:text-primary transition-colors">
                <span className="material-symbols-outlined">notifications</span>
                {unreadCount > 0 && <span className="absolute top-1.5 right-1.5 size-2 bg-red-500 rounded-full"></span>}
              </Link>
              <div className="relative" ref={menuRef}>
                <button onClick={() => setShowUserMenu(!showUserMenu)}
                  className="size-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm overflow-hidden">
                  {user.avatar_url ? <img src={user.avatar_url} alt="avatar" className="w-full h-full object-cover" /> : (user.name?.[0] || 'U')}
                </button>
                {showUserMenu && (
                  <div className="absolute top-full right-0 mt-2 w-56 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg z-50">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800">
                      <p className="text-sm font-medium">{user.name}</p>
                      <p className="text-xs text-slate-500">{user.username}</p>
                    </div>
                    <div className="p-2">
                      <Link to="/user/profile" onClick={() => setShowUserMenu(false)} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm">
                        <span className="material-symbols-outlined text-lg">person</span>个人中心
                      </Link>
                      <Link to="/user/favorites" onClick={() => setShowUserMenu(false)} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm">
                        <span className="material-symbols-outlined text-lg">favorite</span>我的收藏
                      </Link>
                      <Link to="/user/messages" onClick={() => setShowUserMenu(false)} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm">
                        <span className="material-symbols-outlined text-lg">chat</span>我的消息
                      </Link>
                      <Link to="/user/help" onClick={() => setShowUserMenu(false)} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm">
                        <span className="material-symbols-outlined text-lg">help</span>帮助中心
                      </Link>
                      <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 transition-colors text-sm">
                        <span className="material-symbols-outlined text-lg">logout</span>退出登录
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link to="/user/login" className="flex items-center justify-center rounded-lg h-9 px-4 bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-colors shadow-sm">
              登录 / 注册
            </Link>
          )}
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}