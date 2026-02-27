import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function EditProfile() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const user = JSON.parse(localStorage.getItem('campus_user') || 'null');
  const [profile, setProfile] = useState({ name: '', email: '', username: '', role: '', avatar_url: '' });
  const [passwords, setPasswords] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [pwdMsg, setPwdMsg] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!user) { navigate('/user/login'); return; }
    fetch(`/api/users/${user.id}/profile`).then(r => r.json()).then(d => {
      setProfile({ name: d.name, email: d.email, username: d.username, role: d.role, avatar_url: d.avatar_url || '' });
    }).catch(() => {});
  }, []);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(jpeg|png|gif|webp)$/.test(file.type)) {
      setProfileMsg({ type: 'error', text: '仅支持 JPG/PNG/GIF/WEBP 格式' });
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (data.success && data.url) {
        setProfile(p => ({ ...p, avatar_url: data.url }));
        setProfileMsg({ type: 'success', text: '头像已上传，请点击保存' });
      } else {
        setProfileMsg({ type: 'error', text: data.message || '上传失败' });
      }
    } catch { setProfileMsg({ type: 'error', text: '上传失败' }); }
    finally { setUploading(false); }
  };

  const handleSaveProfile = async () => {
    setProfileMsg({ type: '', text: '' }); setLoading(true);
    try {
      const res = await fetch(`/api/users/${user.id}/profile`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: profile.name, email: profile.email, avatar_url: profile.avatar_url }),
      });
      const data = await res.json();
      if (data.success) {
        const updated = { ...user, name: profile.name, avatar_url: profile.avatar_url };
        localStorage.setItem('campus_user', JSON.stringify(updated));
        setProfileMsg({ type: 'success', text: '资料更新成功' });
      } else { setProfileMsg({ type: 'error', text: data.message || '更新失败' }); }
    } catch { setProfileMsg({ type: 'error', text: '服务器连接失败' }); }
    finally { setLoading(false); }
  };

  const handleChangePassword = async () => {
    setPwdMsg({ type: '', text: '' });
    if (passwords.newPassword.length < 6) { setPwdMsg({ type: 'error', text: '新密码至少6位' }); return; }
    if (passwords.newPassword !== passwords.confirmPassword) { setPwdMsg({ type: 'error', text: '两次密码不一致' }); return; }
    try {
      const res = await fetch(`/api/users/${user.id}/password`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPassword: passwords.oldPassword, newPassword: passwords.newPassword }),
      });
      const data = await res.json();
      if (data.success) {
        setPwdMsg({ type: 'success', text: '密码修改成功' });
        setPasswords({ oldPassword: '', newPassword: '', confirmPassword: '' });
      } else { setPwdMsg({ type: 'error', text: data.message || '修改失败' }); }
    } catch { setPwdMsg({ type: 'error', text: '服务器连接失败' }); }
  };

  // Password strength
  const pwdStrength = (() => {
    const p = passwords.newPassword;
    if (!p) return { level: 0, label: '', color: '' };
    let score = 0;
    if (p.length >= 6) score++;
    if (p.length >= 10) score++;
    if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score++;
    if (/\d/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    if (score <= 2) return { level: 1, label: '弱', color: 'bg-red-400' };
    if (score <= 3) return { level: 2, label: '中', color: 'bg-amber-400' };
    return { level: 3, label: '强', color: 'bg-emerald-400' };
  })();

  if (!user) return null;
  const roleLabel = profile.role === 'teacher' ? '教职工' : '学生';

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(160deg, #e8eeff 0%, #f0f4ff 25%, #f8f5ff 50%, #f0ecff 75%, #e8eeff 100%)' }}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <span className="material-symbols-outlined text-primary text-xl">manage_accounts</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">编辑资料</h1>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Link to="/user/profile" className="hover:text-primary transition-colors">个人中心</Link>
                <span className="material-symbols-outlined text-[10px]">chevron_right</span>
                <span className="text-slate-700 font-medium">编辑资料</span>
              </div>
            </div>
          </div>
          <Link to="/user/profile"
            className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-600 hover:text-primary hover:bg-white/50 rounded-xl transition-colors">
            <span className="material-symbols-outlined text-base">arrow_back</span>
            返回
          </Link>
        </div>

        {/* Avatar Card */}
        <div className="backdrop-blur-xl bg-white/50 border border-white/60 rounded-2xl p-6 shadow-[0_8px_32px_rgba(0,0,0,0.08)]">
          <div className="flex flex-col items-center">
            <div className="relative group mb-4">
              <div className="size-24 rounded-2xl bg-primary/20 flex items-center justify-center text-primary text-3xl font-bold overflow-hidden shadow-lg ring-4 ring-white/60">
                {profile.avatar_url
                  ? <img src={profile.avatar_url} alt="avatar" className="w-full h-full object-cover" />
                  : (profile.name?.[0] || 'U')}
              </div>
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
                className="absolute inset-0 rounded-2xl bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 cursor-pointer">
                <span className="material-symbols-outlined text-white text-2xl">{uploading ? 'progress_activity' : 'photo_camera'}</span>
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
              {/* Upload badge */}
              <div className="absolute -bottom-1 -right-1 size-7 rounded-lg bg-primary text-white flex items-center justify-center shadow-md cursor-pointer"
                onClick={() => fileRef.current?.click()}>
                <span className="material-symbols-outlined text-sm">edit</span>
              </div>
            </div>
            <h2 className="text-lg font-bold text-slate-900">{profile.name || '未设置'}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm text-slate-500">{profile.username}</span>
              <span className="text-xs px-2 py-0.5 rounded-md bg-primary/10 text-primary font-medium">{roleLabel}</span>
            </div>
            <button type="button" onClick={() => fileRef.current?.click()}
              className="mt-3 text-xs text-primary hover:text-primary/80 font-medium flex items-center gap-1 transition-colors">
              <span className="material-symbols-outlined text-sm">cloud_upload</span>
              {uploading ? '上传中...' : '点击更换头像'}
            </button>
          </div>
        </div>

        {/* Basic Info Card */}
        <div className="backdrop-blur-xl bg-white/50 border border-white/60 rounded-2xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.08)]">
          <div className="px-6 py-4 border-b border-white/60 flex items-center gap-2">
            <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <span className="material-symbols-outlined text-primary text-base">person</span>
            </div>
            <h2 className="text-base font-bold text-slate-900">基本信息</h2>
          </div>
          <div className="p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Name */}
              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-2">
                  <span className="material-symbols-outlined text-sm text-slate-400">badge</span>
                  姓名
                </label>
                <input type="text" value={profile.name} onChange={e => setProfile({...profile, name: e.target.value})}
                  className="w-full px-4 py-2.5 backdrop-blur-sm bg-white/50 border border-white/60 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 placeholder:text-slate-400 transition-all" />
              </div>
              {/* Email */}
              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-2">
                  <span className="material-symbols-outlined text-sm text-slate-400">mail</span>
                  邮箱
                </label>
                <input type="email" value={profile.email} onChange={e => setProfile({...profile, email: e.target.value})}
                  className="w-full px-4 py-2.5 backdrop-blur-sm bg-white/50 border border-white/60 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 placeholder:text-slate-400 transition-all" />
              </div>
              {/* Username (readonly) */}
              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-2">
                  <span className="material-symbols-outlined text-sm text-slate-400">fingerprint</span>
                  学号/教工号
                  <span className="material-symbols-outlined text-xs text-slate-300 ml-auto">lock</span>
                </label>
                <input type="text" value={profile.username} disabled
                  className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200/60 rounded-xl text-sm text-slate-400 cursor-not-allowed" />
              </div>
              {/* Role (readonly) */}
              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-2">
                  <span className="material-symbols-outlined text-sm text-slate-400">school</span>
                  身份
                  <span className="material-symbols-outlined text-xs text-slate-300 ml-auto">lock</span>
                </label>
                <input type="text" value={roleLabel} disabled
                  className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200/60 rounded-xl text-sm text-slate-400 cursor-not-allowed" />
              </div>
            </div>

            {/* Profile Message */}
            {profileMsg.text && (
              <div className={'flex items-center gap-2 p-3 rounded-xl text-sm border ' +
                (profileMsg.type === 'success'
                  ? 'bg-emerald-50/50 text-emerald-600 border-emerald-200/60'
                  : 'bg-red-50/50 text-red-600 border-red-200/60')}>
                <span className="material-symbols-outlined text-base">
                  {profileMsg.type === 'success' ? 'check_circle' : 'error'}
                </span>
                {profileMsg.text}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">info</span>
                学号和身份信息不可修改
              </p>
              <button onClick={handleSaveProfile} disabled={loading}
                className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition-all disabled:opacity-50 shadow-sm">
                <span className="material-symbols-outlined text-base">{loading ? 'progress_activity' : 'save'}</span>
                {loading ? '保存中...' : '保存更改'}
              </button>
            </div>
          </div>
        </div>

        {/* Password Card */}
        <div className="backdrop-blur-xl bg-white/50 border border-white/60 rounded-2xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.08)]">
          <div className="px-6 py-4 border-b border-white/60 flex items-center gap-2">
            <div className="size-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <span className="material-symbols-outlined text-amber-600 text-base">lock</span>
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">修改密码</h2>
              <p className="text-xs text-slate-400">定期修改密码可以提高账号安全性</p>
            </div>
          </div>
          <div className="p-6 space-y-5">
            {/* Security tip */}
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50/50 border border-amber-200/40">
              <span className="material-symbols-outlined text-amber-500 text-lg mt-0.5 shrink-0">shield</span>
              <div className="text-xs text-amber-700 leading-relaxed">
                <p className="font-medium mb-0.5">安全提示</p>
                <p>建议使用包含大小写字母、数字和特殊字符的组合密码，长度不少于 6 位。</p>
              </div>
            </div>

            <div className="space-y-4 max-w-md">
              {/* Old password */}
              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-2">
                  <span className="material-symbols-outlined text-sm text-slate-400">key</span>
                  原密码
                </label>
                <input type="password" value={passwords.oldPassword} onChange={e => setPasswords({...passwords, oldPassword: e.target.value})}
                  className="w-full px-4 py-2.5 backdrop-blur-sm bg-white/50 border border-white/60 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 placeholder:text-slate-400 transition-all"
                  placeholder="请输入当前密码" />
              </div>
              {/* New password */}
              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-2">
                  <span className="material-symbols-outlined text-sm text-slate-400">lock_reset</span>
                  新密码
                </label>
                <input type="password" value={passwords.newPassword} onChange={e => setPasswords({...passwords, newPassword: e.target.value})}
                  className="w-full px-4 py-2.5 backdrop-blur-sm bg-white/50 border border-white/60 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 placeholder:text-slate-400 transition-all"
                  placeholder="至少6位" />
                {/* Strength bar */}
                {passwords.newPassword && (
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex-1 flex gap-1">
                      {[1, 2, 3].map(i => (
                        <div key={i} className={'h-1 flex-1 rounded-full transition-colors ' + (i <= pwdStrength.level ? pwdStrength.color : 'bg-slate-200/60')} />
                      ))}
                    </div>
                    <span className={'text-xs font-medium ' + (pwdStrength.level === 1 ? 'text-red-500' : pwdStrength.level === 2 ? 'text-amber-500' : 'text-emerald-500')}>
                      {pwdStrength.label}
                    </span>
                  </div>
                )}
              </div>
              {/* Confirm password */}
              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-2">
                  <span className="material-symbols-outlined text-sm text-slate-400">verified</span>
                  确认新密码
                </label>
                <input type="password" value={passwords.confirmPassword} onChange={e => setPasswords({...passwords, confirmPassword: e.target.value})}
                  className="w-full px-4 py-2.5 backdrop-blur-sm bg-white/50 border border-white/60 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 placeholder:text-slate-400 transition-all"
                  placeholder="再次输入新密码" />
                {/* Match indicator */}
                {passwords.confirmPassword && (
                  <div className="flex items-center gap-1 mt-2">
                    <span className={'material-symbols-outlined text-sm ' + (passwords.newPassword === passwords.confirmPassword ? 'text-emerald-500' : 'text-red-500')}>
                      {passwords.newPassword === passwords.confirmPassword ? 'check_circle' : 'cancel'}
                    </span>
                    <span className={'text-xs ' + (passwords.newPassword === passwords.confirmPassword ? 'text-emerald-500' : 'text-red-500')}>
                      {passwords.newPassword === passwords.confirmPassword ? '密码一致' : '密码不一致'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Password Message */}
            {pwdMsg.text && (
              <div className={'flex items-center gap-2 p-3 rounded-xl text-sm border ' +
                (pwdMsg.type === 'success'
                  ? 'bg-emerald-50/50 text-emerald-600 border-emerald-200/60'
                  : 'bg-red-50/50 text-red-600 border-red-200/60')}>
                <span className="material-symbols-outlined text-base">
                  {pwdMsg.type === 'success' ? 'check_circle' : 'error'}
                </span>
                {pwdMsg.text}
              </div>
            )}

            <button onClick={handleChangePassword}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl font-medium hover:bg-slate-800 transition-all shadow-sm">
              <span className="material-symbols-outlined text-base">lock_reset</span>
              修改密码
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
