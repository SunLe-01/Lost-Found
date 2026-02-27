import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

export default function Login() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'login' | 'register' | 'reset'>('login');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.title = '管理员登录 - 校园失物招领';
  }, []);

  // Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register state
  const [regForm, setRegForm] = useState({
    username: '', name: '', email: '', password: '',
    security_question: '', security_answer: '',
  });

  // Reset state
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [resetUsername, setResetUsername] = useState('');
  const [resetQuestion, setResetQuestion] = useState('');
  const [resetAnswer, setResetAnswer] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');

  const securityQuestions = [
    '你的小学班主任叫什么名字？',
    '你最喜欢的电影是什么？',
    '你的出生地是哪里？',
    '你养的第一只宠物叫什么？',
    '你最好的朋友叫什么名字？',
  ];

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('admin_user', JSON.stringify(data.user));
        navigate('/dashboard');
      } else {
        setError(data.message || '登录失败');
      }
    } catch {
      setError('服务器连接失败，请确保后端已启动');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setLoading(true);
    if (regForm.password.length < 6) { setError('密码至少6位'); setLoading(false); return; }
    if (!regForm.security_question || !regForm.security_answer) { setError('请设置密保问题和答案'); setLoading(false); return; }
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...regForm, role: 'admin' }),
      });
      const data = await res.json();
      if (data.success) {
        setTab('login');
        setUsername(regForm.username);
        setPassword(regForm.password);
        setRegForm({ username: '', name: '', email: '', password: '', security_question: '', security_answer: '' });
        setError('');
        alert('注册成功，请登录');
      } else { setError(data.message || '注册失败'); }
    } catch { setError('服务器连接失败'); } finally { setLoading(false); }
  };

  const handleFetchQuestion = async () => {
    setError(''); setLoading(true);
    if (!resetUsername.trim()) { setError('请输入用户名'); setLoading(false); return; }
    try {
      const res = await fetch('/api/auth/get-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: resetUsername }),
      });
      const data = await res.json();
      if (data.success) {
        setResetQuestion(data.question);
        setResetStep(2);
      } else { setError(data.message || '未找到该用户'); }
    } catch { setError('服务器连接失败'); } finally { setLoading(false); }
  };

  const handleResetPassword = async () => {
    setError(''); setLoading(true);
    if (!resetAnswer.trim()) { setError('请输入密保答案'); setLoading(false); return; }
    if (resetPassword.length < 6) { setError('新密码至少6位'); setLoading(false); return; }
    if (resetPassword !== resetConfirm) { setError('两次密码不一致'); setLoading(false); return; }
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: resetUsername, security_answer: resetAnswer, new_password: resetPassword }),
      });
      const data = await res.json();
      if (data.success) {
        alert('密码重置成功，请使用新密码登录');
        setTab('login');
        setResetStep(1); setResetUsername(''); setResetQuestion(''); setResetAnswer(''); setResetPassword(''); setResetConfirm('');
      } else { setError(data.message || '重置失败'); }
    } catch { setError('服务器连接失败'); } finally { setLoading(false); }
  };

  const inputClass = "w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 transition-all outline-none";
  const inputClassNoPl = "w-full px-4 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 transition-all outline-none";
  const btnPrimary = "w-full py-4 bg-primary text-white font-bold rounded-lg shadow-lg shadow-primary/30 hover:bg-primary/90 hover:-translate-y-0.5 transition-all focus:ring-4 focus:ring-primary/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2";

  return (
    <div className="bg-background-light dark:bg-background-dark font-display min-h-screen flex flex-col">
      <header className="flex items-center justify-between whitespace-nowrap border-b border-solid border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-6 md:px-10 py-3 sticky top-0 z-50">
        <div className="flex items-center gap-4 text-slate-900 dark:text-slate-100">
          <div className="size-8 text-primary">
            <svg fill="none" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
              <path d="M13.8261 17.4264C16.7203 18.1174 20.2244 18.5217 24 18.5217C27.7756 18.5217 31.2797 18.1174 34.1739 17.4264C36.9144 16.7722 39.9967 15.2331 41.3563 14.1648L24.8486 40.6391C24.4571 41.267 23.5429 41.267 23.1514 40.6391L6.64374 14.1648C8.00331 15.2331 11.0856 16.7722 13.8261 17.4264Z" fill="currentColor"></path>
              <path clipRule="evenodd" d="M39.998 12.236C39.9944 12.2537 39.9875 12.2845 39.9748 12.3294C39.9436 12.4399 39.8949 12.5741 39.8346 12.7175C39.8168 12.7597 39.7989 12.8007 39.7813 12.8398C38.5103 13.7113 35.9788 14.9393 33.7095 15.4811C30.9875 16.131 27.6413 16.5217 24 16.5217C20.3587 16.5217 17.0125 16.131 14.2905 15.4811C12.0012 14.9346 9.44505 13.6897 8.18538 12.8168C8.17384 12.7925 8.16216 12.767 8.15052 12.7408C8.09919 12.6249 8.05721 12.5114 8.02977 12.411C8.00356 12.3152 8.00039 12.2667 8.00004 12.2612C8.00004 12.261 8 12.2607 8.00004 12.2612C8.00004 12.2359 8.0104 11.9233 8.68485 11.3686C9.34546 10.8254 10.4222 10.2469 11.9291 9.72276C14.9242 8.68098 19.1919 8 24 8C28.8081 8 33.0758 8.68098 36.0709 9.72276C37.5778 10.2469 38.6545 10.8254 39.3151 11.3686C39.9006 11.8501 39.9857 12.1489 39.998 12.236ZM4.95178 15.2312L21.4543 41.6973C22.6288 43.5809 25.3712 43.5809 26.5457 41.6973L43.0534 15.223C43.0709 15.1948 43.0878 15.1662 43.104 15.1371L41.3563 14.1648C43.104 15.1371 43.1038 15.1374 43.104 15.1371L43.1051 15.135L43.1065 15.1325L43.1101 15.1261L43.1199 15.1082C43.1276 15.094 43.1377 15.0754 43.1497 15.0527C43.1738 15.0075 43.2062 14.9455 43.244 14.8701C43.319 14.7208 43.4196 14.511 43.5217 14.2683C43.6901 13.8679 44 13.0689 44 12.2609C44 10.5573 43.003 9.22254 41.8558 8.2791C40.6947 7.32427 39.1354 6.55361 37.385 5.94477C33.8654 4.72057 29.133 4 24 4C18.867 4 14.1346 4.72057 10.615 5.94478C8.86463 6.55361 7.30529 7.32428 6.14419 8.27911C4.99695 9.22255 3.99999 10.5573 3.99999 12.2609C3.99999 13.1275 4.29264 13.9078 4.49321 14.3607C4.60375 14.6102 4.71348 14.8196 4.79687 14.9689C4.83898 15.0444 4.87547 15.1065 4.9035 15.1529C4.91754 15.1762 4.92954 15.1957 4.93916 15.2111L4.94662 15.223L4.95178 15.2312ZM35.9868 18.996L24 38.22L12.0131 18.996C12.4661 19.1391 12.9179 19.2658 13.3617 19.3718C16.4281 20.1039 20.0901 20.5217 24 20.5217C27.9099 20.5217 31.5719 20.1039 34.6383 19.3718C35.082 19.2658 35.5339 19.1391 35.9868 18.996Z" fill="currentColor" fillRule="evenodd"></path>
            </svg>
          </div>
          <h2 className="text-slate-900 dark:text-slate-100 text-lg font-bold leading-tight tracking-tight">校园失物招领</h2>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">帮助中心</span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute inset-0 z-0">
          <div className="absolute top-[-10%] left-[-5%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-[-10%] right-[-5%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-3xl"></div>
        </div>

        <div className="relative z-10 w-full max-w-[480px] bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 p-8 md:p-10">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center size-16 bg-primary/10 rounded-full text-primary mb-4">
              <span className="material-symbols-outlined text-4xl">admin_panel_settings</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100 mb-2">校园失物招领管理系统</h1>
            <p className="text-slate-500 dark:text-slate-400 font-medium">管理员安全登录</p>
          </div>

          {/* Tabs */}
          <div className="flex bg-slate-100 dark:bg-slate-800 rounded-lg p-1 mb-6 relative">
            {(['login', 'register', 'reset'] as const).map((t) => (
              <button
                key={t}
                onClick={() => { setTab(t); setError(''); if (t === 'reset') setResetStep(1); }}
                className={`flex-1 py-2.5 text-sm font-bold rounded-md transition-colors relative z-10 ${tab === t ? 'text-primary' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
              >
                {t === 'login' ? '登录' : t === 'register' ? '注册' : '找回密码'}
                {tab === t && (
                  <motion.div
                    layoutId="admin-tab-indicator"
                    className="absolute inset-0 bg-white dark:bg-slate-700 rounded-md shadow-sm -z-10"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-6 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm font-medium flex items-center gap-2">
              <span className="material-symbols-outlined text-lg">error</span>
              {error}
            </div>
          )}

          <AnimatePresence mode="popLayout">
            {tab === 'login' ? (
              <motion.div key="login" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <form className="space-y-6" onSubmit={handleLogin}>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">用户名</label>
                    <div className="relative flex items-center">
                      <span className="material-symbols-outlined absolute left-4 text-slate-400 dark:text-slate-500">person</span>
                      <input className={inputClass} placeholder="请输入管理员账号" required type="text" value={username} onChange={(e) => setUsername(e.target.value)} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">密码</label>
                    <div className="relative flex items-center">
                      <span className="material-symbols-outlined absolute left-4 text-slate-400 dark:text-slate-500">lock</span>
                      <input className="w-full pl-12 pr-12 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 transition-all outline-none" placeholder="请输入您的登录密码" required type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} />
                      <button className="absolute right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200" type="button" onClick={() => setShowPassword(!showPassword)}>
                        <span className="material-symbols-outlined">{showPassword ? 'visibility' : 'visibility_off'}</span>
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center px-1">
                    <input className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary dark:bg-slate-800 dark:border-slate-700" id="remember" type="checkbox" />
                    <label className="ml-2 text-sm text-slate-500 dark:text-slate-400 cursor-pointer" htmlFor="remember">记住登录状态</label>
                  </div>
                  <button className={btnPrimary} type="submit" disabled={loading}>
                    {loading && <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>}
                    {loading ? '登录中...' : '立即登录'}
                  </button>
                  <p className="text-center">
                    <button type="button" onClick={() => { setTab('reset'); setError(''); setResetStep(1); }} className="text-xs text-primary hover:underline cursor-pointer">忘记密码？</button>
                  </p>
                </form>
              </motion.div>

            ) : tab === 'register' ? (
              <motion.div key="register" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <form className="space-y-4" onSubmit={handleRegister}>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">用户名 <span className="text-red-500">*</span></label>
                    <input className={inputClassNoPl} type="text" required placeholder="请输入管理员账号" value={regForm.username} onChange={e => setRegForm({ ...regForm, username: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">姓名 <span className="text-red-500">*</span></label>
                    <input className={inputClassNoPl} type="text" required placeholder="请输入真实姓名" value={regForm.name} onChange={e => setRegForm({ ...regForm, name: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">邮箱</label>
                    <input className={inputClassNoPl} type="email" placeholder="请输入邮箱（选填）" value={regForm.email} onChange={e => setRegForm({ ...regForm, email: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">密码 <span className="text-red-500">*</span></label>
                    <input className={inputClassNoPl} type="password" required placeholder="请设置密码（至少6位）" value={regForm.password} onChange={e => setRegForm({ ...regForm, password: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">密保问题 <span className="text-red-500">*</span></label>
                    <select className={inputClassNoPl} value={regForm.security_question} onChange={e => setRegForm({ ...regForm, security_question: e.target.value })}>
                      <option value="">请选择密保问题</option>
                      {securityQuestions.map(q => <option key={q} value={q}>{q}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">密保答案 <span className="text-red-500">*</span></label>
                    <input className={inputClassNoPl} type="text" required placeholder="请输入密保答案" value={regForm.security_answer} onChange={e => setRegForm({ ...regForm, security_answer: e.target.value })} />
                  </div>
                  <button className={btnPrimary} type="submit" disabled={loading}>
                    {loading && <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>}
                    {loading ? '注册中...' : '立即注册'}
                  </button>
                </form>
              </motion.div>

            ) : (
              <motion.div key="reset" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <div className="space-y-5">
                  {/* Step indicator */}
                  <div className="flex items-center gap-2 mb-2">
                    {[1, 2].map(s => (
                      <React.Fragment key={s}>
                        <div className={`size-7 rounded-full flex items-center justify-center text-xs font-bold ${resetStep >= s ? 'bg-primary text-white' : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400'}`}>{s}</div>
                        {s < 2 && <div className={`flex-1 h-0.5 ${resetStep > s ? 'bg-primary' : 'bg-slate-200 dark:bg-slate-700'}`} />}
                      </React.Fragment>
                    ))}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                    {resetStep === 1 && '第一步：输入您的管理员账号'}
                    {resetStep === 2 && '第二步：回答密保问题并设置新密码'}
                  </p>

                  {resetStep === 1 && (
                    <>
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">用户名</label>
                        <div className="relative flex items-center">
                          <span className="material-symbols-outlined absolute left-4 text-slate-400 dark:text-slate-500">person</span>
                          <input className={inputClass} type="text" placeholder="请输入管理员账号" value={resetUsername} onChange={e => setResetUsername(e.target.value)} />
                        </div>
                      </div>
                      <button type="button" onClick={handleFetchQuestion} disabled={loading} className={btnPrimary}>
                        {loading && <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>}
                        下一步
                      </button>
                    </>
                  )}

                  {resetStep === 2 && (
                    <>
                      <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">密保问题</p>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{resetQuestion}</p>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">您的答案</label>
                        <input className={inputClassNoPl} type="text" placeholder="请输入密保答案" value={resetAnswer} onChange={e => setResetAnswer(e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">新密码</label>
                        <input className={inputClassNoPl} type="password" placeholder="请设置新密码（至少6位）" value={resetPassword} onChange={e => setResetPassword(e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">确认新密码</label>
                        <input className={inputClassNoPl} type="password" placeholder="请再次输入新密码" value={resetConfirm} onChange={e => setResetConfirm(e.target.value)} />
                      </div>
                      <div className="flex gap-3">
                        <button type="button" onClick={() => { setResetStep(1); setError(''); }}
                          className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">
                          上一步
                        </button>
                        <button type="button" onClick={handleResetPassword} disabled={loading}
                          className="flex-1 py-4 bg-primary text-white font-bold rounded-lg shadow-lg shadow-primary/30 hover:bg-primary/90 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                          {loading && <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>}
                          重置密码
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-4 pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-400 dark:text-slate-500">
            <span className="material-symbols-outlined text-sm">verified_user</span>
            <span>加密连接，保护您的账户安全</span>
          </div>
        </div>
      </main>

    </div>
  );
}
