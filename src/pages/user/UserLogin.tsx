import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../../lib/api';
import { GlassInput, GlassSelect, Btn, Label } from '../../components/ui';

type Tab = 'login' | 'register' | 'reset';

const SECURITY_QS = [
  '你的小学班主任叫什么名字？',
  '你最喜欢的电影是什么？',
  '你的出生地是哪里？',
  '你养的第一只宠物叫什么？',
  '你最好的朋友叫什么名字？',
];

export default function UserLogin() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('login');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  // 设置标题
  useEffect(() => {
    document.title = '登录 - 校园失物招领';
  }, []);

  // 鼠标跟随
  const [mousePos, setMousePos] = useState({ x: -1000, y: -1000 });
  const panelRef = useRef<HTMLDivElement>(null);
  const trackMouse = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setMousePos({ x: e.clientX - r.left, y: e.clientY - r.top });
  }, []);

  // 打字机
  const heroText = '连接每一份失落与归还';
  const chars = heroText.split('');
  const [typed, setTyped] = useState(0);
  const [phase, setPhase] = useState<'typing' | 'hold' | 'erasing'>('typing');

  useEffect(() => {
    let t: number;
    if (phase === 'typing') {
      t = typed < chars.length
        ? window.setTimeout(() => setTyped(n => n + 1), 150)
        : window.setTimeout(() => setPhase('hold'), 200);
    } else if (phase === 'hold') {
      t = window.setTimeout(() => setPhase('erasing'), 10000);
    } else {
      t = typed > 0
        ? window.setTimeout(() => setTyped(n => n - 1), 100)
        : window.setTimeout(() => setPhase('typing'), 500);
    }
    return () => clearTimeout(t);
  }, [typed, phase, chars.length]);

  // --- 登录 ---
  const [loginData, setLoginData] = useState({ username: '', password: '' });

  const doLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const res = await api.login(loginData.username, loginData.password);
      if (res.success) {
        localStorage.setItem('campus_user', JSON.stringify(res.user));
        navigate('/user/home');
      } else {
        setErr(res.message || '账号或密码错误');
      }
    } catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  };

  // --- 注册 ---
  const [regData, setRegData] = useState({
    username: '', name: '', email: '', password: '',
    role: 'student', security_question: '', security_answer: '',
  });
  const updateReg = (k: string, v: string) => setRegData(d => ({ ...d, [k]: v }));

  const doRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (regData.password.length < 6) { setErr('密码至少6位'); return; }
    if (!regData.security_question || !regData.security_answer) { setErr('请设置密保问题和答案'); return; }
    setBusy(true);
    try {
      const res = await api.register(regData);
      if (res.success) {
        setTab('login');
        setLoginData({ username: regData.username, password: regData.password });
        setRegData({ username: '', name: '', email: '', password: '', role: 'student', security_question: '', security_answer: '' });
        alert('注册成功，请登录');
      } else {
        setErr(res.message || '注册失败，请检查信息');
      }
    } catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  };

  // --- 找回密码 ---
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [resetUser, setResetUser] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');

  const fetchQuestion = async () => {
    if (!resetUser.trim()) { setErr('请输入学号/教工号'); return; }
    setErr(''); setBusy(true);
    try {
      const res = await api.getSecurityQuestion(resetUser);
      if (res.success) { setQuestion(res.question); setResetStep(2); }
      else setErr(res.message || '未找到该用户');
    } catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const doReset = async () => {
    if (!answer.trim()) { setErr('请输入密保答案'); return; }
    if (newPwd.length < 6) { setErr('新密码至少6位'); return; }
    if (newPwd !== confirmPwd) { setErr('两次密码不一致'); return; }
    setErr(''); setBusy(true);
    try {
      const res = await api.resetPassword(resetUser, answer, newPwd);
      if (res.success) {
        alert('密码重置成功');
        switchTab('login');
        setResetStep(1); setResetUser(''); setQuestion(''); setAnswer(''); setNewPwd(''); setConfirmPwd('');
      } else setErr(res.message || '密保答案不正确');
    } catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const switchTab = (t: Tab) => { setTab(t); setErr(''); if (t === 'reset') setResetStep(1); };

  return (
    <div className="bg-background-light dark:bg-background-dark font-display min-h-screen flex">
      {/* 左侧品牌区 */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 items-center justify-center overflow-hidden">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
        <div className="orb orb-4" />
        <div className="orb orb-5" />
        <div className="relative z-10 p-12 flex flex-col h-full justify-center items-center text-center text-white max-w-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-white/10 backdrop-blur-sm rounded-lg">
              <span className="material-symbols-outlined text-3xl">school</span>
            </div>
            <h2 className="text-xl font-bold">校园失物招领</h2>
          </div>
          <div className="mb-12">
            <h1 className="text-5xl font-black leading-tight mb-6 h-[4rem]">
              {chars.slice(0, typed).map((c, i) => (
                <motion.span key={i} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
                  {c}
                </motion.span>
              ))}
            </h1>
            <p className="text-lg text-slate-200 leading-relaxed max-w-md">不仅仅是物品的找回，更是温暖的传递。加入我们，共同维护诚信友爱的校园环境。</p>
          </div>
        </div>
      </div>

      {/* 右侧表单区 */}
      <div ref={panelRef} className="flex-1 flex items-center justify-center p-6 relative overflow-hidden bg-white"
        onMouseMove={trackMouse} onMouseLeave={() => setMousePos({ x: -1000, y: -1000 })}>
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full opacity-30" style={{ background: 'radial-gradient(circle, #a8b5c4, transparent 70%)' }} />
        <div className="absolute -bottom-16 -left-16 w-60 h-60 rounded-full opacity-25" style={{ background: 'radial-gradient(circle, #b8a9b4, transparent 70%)' }} />
        <div className="absolute top-1/3 right-1/4 w-40 h-40 rounded-full opacity-20" style={{ background: 'radial-gradient(circle, #9aacb8, transparent 70%)' }} />
        <div className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
          style={{ background: `radial-gradient(600px circle at ${mousePos.x}px ${mousePos.y}px, rgba(56,130,246,0.1), transparent 60%)`, opacity: mousePos.x > -500 ? 1 : 0 }} />

        <div className="w-full max-w-md relative z-10">
          <div className="text-center mb-8 lg:hidden">
            <div className="inline-flex items-center justify-center size-14 bg-primary/10 rounded-full text-primary mb-3">
              <span className="material-symbols-outlined text-3xl">school</span>
            </div>
            <h1 className="text-2xl font-bold">校园失物招领</h1>
          </div>

          <motion.div layout transition={{ layout: { type: 'spring', stiffness: 300, damping: 30 } }}
            className="backdrop-blur-xl bg-white/40 border border-white/60 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.12),0_2px_8px_rgba(0,0,0,0.08)] p-8 overflow-hidden">

            {/* tab 切换 */}
            <div className="flex backdrop-blur-md bg-white/30 border border-white/50 rounded-xl p-1 mb-8 relative">
              {(['login', 'register', 'reset'] as const).map(t => (
                <button key={t} onClick={() => switchTab(t)}
                  className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-colors relative z-10 ${tab === t ? 'text-primary' : 'text-slate-600 hover:text-slate-800'}`}>
                  {t === 'login' ? '登录' : t === 'register' ? '注册' : '找回密码'}
                  {tab === t && (
                    <motion.div layoutId="tab-indicator" className="absolute inset-0 bg-white/70 backdrop-blur-sm rounded-lg shadow-sm -z-10"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }} />
                  )}
                </button>
              ))}
            </div>

            {err && (
              <div className="mb-4 p-3 backdrop-blur-md bg-red-50/60 border border-red-200/50 rounded-xl text-red-600 text-sm flex items-center gap-2">
                <span className="material-symbols-outlined text-lg">error</span>{err}
              </div>
            )}

            <AnimatePresence mode="popLayout">
              {tab === 'login' && (
                <motion.div key="login" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <form onSubmit={doLogin} className="space-y-5">
                    <div>
                      <Label>学号 / 教工号</Label>
                      <GlassInput icon="person" required value={loginData.username}
                        onChange={e => setLoginData(d => ({ ...d, username: e.target.value }))} placeholder="请输入学号或教工号" />
                    </div>
                    <div>
                      <Label>密码</Label>
                      <GlassInput icon="lock" type="password" required value={loginData.password}
                        onChange={e => setLoginData(d => ({ ...d, password: e.target.value }))} placeholder="请输入密码" />
                    </div>
                    <Btn type="submit" loading={busy}>{busy ? '登录中...' : '立即登录'}</Btn>
                    <p className="text-center">
                      <button type="button" onClick={() => switchTab('reset')} className="text-xs text-primary hover:underline cursor-pointer">忘记密码？</button>
                    </p>
                  </form>
                </motion.div>
              )}

              {tab === 'register' && (
                <motion.div key="register" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <form onSubmit={doRegister} className="space-y-4">
                    <div><Label required>学号 / 教工号</Label>
                      <GlassInput required value={regData.username} onChange={e => updateReg('username', e.target.value)} placeholder="请输入学号或教工号" /></div>
                    <div><Label required>姓名</Label>
                      <GlassInput required value={regData.name} onChange={e => updateReg('name', e.target.value)} placeholder="请输入真实姓名" /></div>
                    <div><Label>邮箱</Label>
                      <GlassInput type="email" value={regData.email} onChange={e => updateReg('email', e.target.value)} placeholder="请输入邮箱（选填）" /></div>
                    <div><Label required>密码</Label>
                      <GlassInput type="password" required value={regData.password} onChange={e => updateReg('password', e.target.value)} placeholder="请设置密码（至少6位）" /></div>
                    <div><Label>身份</Label>
                      <GlassSelect value={regData.role} onChange={e => updateReg('role', e.target.value)}>
                        <option value="student">学生</option>
                        <option value="teacher">教职工</option>
                      </GlassSelect></div>
                    <div><Label required>密保问题</Label>
                      <GlassSelect value={regData.security_question} onChange={e => updateReg('security_question', e.target.value)}>
                        <option value="">请选择密保问题</option>
                        {SECURITY_QS.map(q => <option key={q} value={q}>{q}</option>)}
                      </GlassSelect></div>
                    <div><Label required>密保答案</Label>
                      <GlassInput required value={regData.security_answer} onChange={e => updateReg('security_answer', e.target.value)} placeholder="请输入密保答案" /></div>
                    <Btn type="submit" loading={busy}>{busy ? '注册中...' : '立即注册'}</Btn>
                  </form>
                </motion.div>
              )}

              {tab === 'reset' && (
                <motion.div key="reset" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <div className="space-y-5">
                    <div className="flex items-center gap-2 mb-2">
                      {[1, 2].map(s => (
                        <React.Fragment key={s}>
                          <div className={`size-7 rounded-full flex items-center justify-center text-xs font-bold ${resetStep >= s ? 'bg-primary/80 text-white' : 'bg-white/40 backdrop-blur-sm border border-white/60 text-slate-400'}`}>{s}</div>
                          {s < 2 && <div className={`flex-1 h-0.5 ${resetStep > s ? 'bg-primary/60' : 'bg-white/50'}`} />}
                        </React.Fragment>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500 mb-4">
                      {resetStep === 1 ? '输入您的学号/教工号' : '回答密保问题并设置新密码'}
                    </p>

                    {resetStep === 1 && (
                      <>
                        <div><Label>学号 / 教工号</Label>
                          <GlassInput icon="person" value={resetUser} onChange={e => setResetUser(e.target.value)} placeholder="请输入学号或教工号" /></div>
                        <Btn onClick={fetchQuestion} loading={busy}>下一步</Btn>
                      </>
                    )}

                    {resetStep === 2 && (
                      <>
                        <div className="p-3 backdrop-blur-md bg-white/30 border border-white/50 rounded-lg">
                          <p className="text-xs text-slate-500 mb-1">密保问题</p>
                          <p className="text-sm font-medium">{question}</p>
                        </div>
                        <div><Label>您的答案</Label>
                          <GlassInput value={answer} onChange={e => setAnswer(e.target.value)} placeholder="请输入密保答案" /></div>
                        <div><Label>新密码</Label>
                          <GlassInput type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)} placeholder="请设置新密码（至少6位）" /></div>
                        <div><Label>确认新密码</Label>
                          <GlassInput type="password" value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)} placeholder="请再次输入新密码" /></div>
                        <div className="flex gap-3">
                          <Btn variant="ghost" onClick={() => { setResetStep(1); setErr(''); }}>上一步</Btn>
                          <Btn onClick={doReset} loading={busy}>重置密码</Btn>
                        </div>
                      </>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
