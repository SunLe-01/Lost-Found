import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../lib/api';
import { GlassInput, GlassSelect, GlassTextarea, Btn, Label } from '../../components/ui';

const CATEGORIES = ['电子产品', '钥匙', '钱包/卡包', '证件/校园卡', '书包/文具', '雨伞/衣物', '其他'];
const LOCATIONS = ['图书馆', '食堂', '操场', '教学楼', '宿舍区', '实验室', '其他'];

const CAT_STYLE: Record<string, { bg: string; text: string; active: string }> = {
  '电子产品': { bg: 'bg-blue-50', text: 'text-blue-600', active: 'bg-blue-500' },
  '钥匙': { bg: 'bg-amber-50', text: 'text-amber-600', active: 'bg-amber-500' },
  '钱包/卡包': { bg: 'bg-emerald-50', text: 'text-emerald-600', active: 'bg-emerald-500' },
  '证件/校园卡': { bg: 'bg-purple-50', text: 'text-purple-600', active: 'bg-purple-500' },
  '书包/文具': { bg: 'bg-orange-50', text: 'text-orange-600', active: 'bg-orange-500' },
  '雨伞/衣物': { bg: 'bg-cyan-50', text: 'text-cyan-600', active: 'bg-cyan-500' },
  '其他': { bg: 'bg-slate-50', text: 'text-slate-600', active: 'bg-slate-500' },
};

const CAT_ICON: Record<string, string> = {
  '电子产品': 'devices', '钥匙': 'key', '钱包/卡包': 'wallet',
  '证件/校园卡': 'badge', '书包/文具': 'backpack', '雨伞/衣物': 'umbrella', '其他': 'category',
};

export default function PostItem() {
  const { user } = useAuth(true);
  const fileRef = useRef<HTMLInputElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');
  const [banInfo, setBanInfo] = useState<{ email: string; phone: string } | null>(null);
  const [itemId, setItemId] = useState<number | null>(null);

  const [form, setForm] = useState({
    type: 'lost' as 'lost' | 'found', title: '', category: '', description: '',
    lost_time: '', location: '', detail_location: '', image_url: '',
    contact_name: user?.name || '', contact_info: '',
  });
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const upload = async (file: File) => {
    if (!/^image\/(jpeg|png|gif|webp)$/.test(file.type)) {
      setErr('仅支持 JPG/PNG/GIF/WEBP 格式'); return;
    }
    setUploading(true); setErr('');
    try {
      const res = await api.upload(file);
      if (res.success && res.url) set('image_url', res.url);
      else setErr(res.message || '图片上传失败');
    } catch { setErr('图片上传失败，请检查网络'); }
    finally { setUploading(false); }
  };

  const submit = async () => {
    if (!form.title.trim()) { setErr('请输入物品名称'); return; }
    if (!form.category) { setErr('请选择分类'); return; }
    if (!form.location) { setErr('请选择地点'); return; }
    if (!form.contact_name.trim()) { setErr('请输入联系人'); return; }
    if (!form.contact_info.trim()) { setErr('请输入联系方式'); return; }

    setSubmitting(true); setErr('');
    try {
      const res = await api.createItem({ ...form, user_id: user?.id });
      if (res.success) {
        setItemId(res.itemId); setDone(true);
      } else if (res._forbidden) {
        // 被封禁
        try {
          const info = await api.checkUserStatus(user!.id);
          setBanInfo({ email: info.contact_email || '', phone: info.contact_phone || '' });
        } catch {
          setBanInfo({ email: '', phone: '' });
        }
      } else {
        setErr(res.message || '提交失败');
      }
    } catch (e: any) { setErr(e.message); }
    finally { setSubmitting(false); }
  };

  if (!user) return null;

  // 发布成功
  if (done) return (
    <div className="flex items-center justify-center py-20">
      <div className="backdrop-blur-xl bg-white/60 border border-white/70 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.1)] p-10 text-center max-w-md w-full">
        <span className="material-symbols-outlined text-6xl text-emerald-500 mb-4 block">check_circle</span>
        <h2 className="text-2xl font-bold mb-2">发布成功！</h2>
        <p className="text-slate-500 mb-6">您的信息已提交，等待管理员审核。</p>
        <div className="flex gap-3 justify-center">
          {itemId && <Link to={`/user/item/${itemId}`} className="px-6 py-2.5 backdrop-blur-md bg-primary/80 text-white rounded-xl font-medium hover:bg-primary/90 transition-all">查看详情</Link>}
          <Link to="/user/home" className="px-6 py-2.5 backdrop-blur-md bg-white/50 border border-white/70 rounded-xl font-medium hover:bg-white/70 transition-all">返回首页</Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 relative">
      {/* 背景装饰 */}
      <div className="fixed top-20 left-10 w-80 h-80 rounded-full opacity-15 pointer-events-none" style={{ background: 'radial-gradient(circle, #93b5f7, transparent 70%)' }} />
      <div className="fixed bottom-10 right-10 w-64 h-64 rounded-full opacity-10 pointer-events-none" style={{ background: 'radial-gradient(circle, #c4b5de, transparent 70%)' }} />
      <div className="fixed top-1/2 right-1/3 w-48 h-48 rounded-full opacity-10 pointer-events-none" style={{ background: 'radial-gradient(circle, #93d5e0, transparent 70%)' }} />

      <div className="flex items-center gap-2 mb-6">
        <Link to="/user/home" className="flex items-center gap-1 text-sm text-slate-500 hover:text-primary transition-colors">
          <span className="material-symbols-outlined text-lg">arrow_back</span>返回首页
        </Link>
      </div>

      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-blue-400 bg-clip-text text-transparent">发布失物/招领信息</h1>
        <p className="text-sm text-slate-500 mt-2">请填写详细信息，带 * 为必填项</p>
      </div>

      {err && (
        <div className="mb-6 p-3 backdrop-blur-md bg-red-50/60 border border-red-200/50 rounded-xl text-red-600 text-sm flex items-center gap-2 max-w-3xl mx-auto">
          <span className="material-symbols-outlined text-lg">error</span>{err}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* 基本信息 */}
          <Section step={1} title="基本信息">
            <div className="flex gap-2 mb-5">
              {(['lost', 'found'] as const).map(t => (
                <button key={t} onClick={() => set('type', t)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${form.type === t
                    ? (t === 'lost' ? 'bg-gradient-to-r from-red-500 to-orange-400 text-white shadow-md shadow-red-200' : 'bg-gradient-to-r from-emerald-500 to-teal-400 text-white shadow-md shadow-emerald-200')
                    : 'backdrop-blur-md bg-white/50 border border-white/70 text-slate-600 hover:bg-white/70'}`}>
                  <span className="material-symbols-outlined text-sm">{t === 'lost' ? 'sentiment_dissatisfied' : 'sentiment_satisfied'}</span>
                  {t === 'lost' ? '我丢了东西' : '我捡到了东西'}
                </button>
              ))}
            </div>
            <div className="space-y-4">
              <div><Label required>物品名称</Label>
                <GlassInput value={form.title} onChange={e => set('title', e.target.value)} placeholder="例如：黑色索尼耳机" /></div>
              <div><Label required>物品分类</Label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map(c => {
                    const s = CAT_STYLE[c]; const on = form.category === c;
                    return (
                      <button key={c} onClick={() => set('category', c)}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-all ${on ? `${s.active} text-white shadow-md` : `${s.bg} ${s.text} hover:shadow-sm border border-transparent hover:border-white/50`}`}>
                        <span className="material-symbols-outlined text-base">{CAT_ICON[c]}</span>{c}
                      </button>
                    );
                  })}
                </div></div>
              <div><Label>详细描述</Label>
                <GlassTextarea value={form.description} onChange={e => set('description', e.target.value)} rows={3} placeholder="描述物品特征" /></div>
            </div>
          </Section>

          {/* 时间地点 */}
          <Section step={2} title="时间与地点">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><Label>时间</Label>
                <GlassInput type="datetime-local" value={form.lost_time} onChange={e => set('lost_time', e.target.value)} /></div>
              <div><Label required>地点</Label>
                <GlassSelect value={form.location} onChange={e => set('location', e.target.value)}>
                  <option value="">请选择</option>
                  {LOCATIONS.map(l => <option key={l} value={l}>{l}</option>)}
                </GlassSelect></div>
              <div className="md:col-span-2"><Label>详细位置</Label>
                <GlassInput value={form.detail_location} onChange={e => set('detail_location', e.target.value)} placeholder="例如：三楼阅览室A区" /></div>
            </div>
          </Section>

          {/* 图片上传 */}
          <Section step={3} title="上传图片">
            <div className="space-y-4">
              <div onClick={() => fileRef.current?.click()}
                onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) upload(f); }}
                onDragOver={e => e.preventDefault()}
                className="border-2 border-dashed border-slate-200/80 rounded-2xl p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all group">
                <span className="material-symbols-outlined text-4xl text-slate-300 group-hover:text-primary/60 mb-2 block transition-colors">cloud_upload</span>
                <p className="text-sm text-slate-500">{uploading ? '上传中...' : '点击或拖拽图片到此处上传'}</p>
                <p className="text-xs text-slate-400 mt-1">支持 JPG/PNG/GIF/WEBP 格式</p>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); }} />
              </div>
              <div><Label>或粘贴图片链接</Label>
                <GlassInput value={form.image_url} onChange={e => set('image_url', e.target.value)} placeholder="https://..." /></div>
              {form.image_url && <img src={form.image_url} alt="预览" className="w-32 h-32 object-cover rounded-xl shadow-md" />}
            </div>
          </Section>

          {/* 联系方式 */}
          <Section step={4} title="联系方式">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><Label required>联系人</Label>
                <GlassInput value={form.contact_name} onChange={e => set('contact_name', e.target.value)} /></div>
              <div><Label required>联系方式</Label>
                <GlassInput value={form.contact_info} onChange={e => set('contact_info', e.target.value)} placeholder="手机号/微信号" /></div>
            </div>
          </Section>

          <Btn variant="gradient" onClick={submit} loading={submitting}>{submitting ? '提交中...' : '提交发布'}</Btn>
        </div>

        {/* 预览 */}
        <div className="hidden lg:block">
          <div className="sticky top-24">
            <h3 className="text-sm font-bold text-slate-500 mb-3">预览</h3>
            <div className="backdrop-blur-xl bg-white/50 border border-white/70 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.08)] overflow-hidden">
              <div className="aspect-[16/10] bg-gradient-to-br from-slate-100 to-slate-50 flex items-center justify-center">
                {form.image_url ? <img src={form.image_url} alt="预览" className="w-full h-full object-cover" /> : <span className="material-symbols-outlined text-4xl text-slate-300">image</span>}
              </div>
              <div className="p-4">
                <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold mb-2 ${form.type === 'lost' ? 'bg-gradient-to-r from-red-500 to-orange-400 text-white' : 'bg-gradient-to-r from-emerald-500 to-teal-400 text-white'}`}>
                  {form.type === 'lost' ? '寻物启事' : '招领启事'}
                </span>
                <h4 className="font-bold text-sm mb-1">{form.title || '物品名称'}</h4>
                <p className="text-xs text-slate-500">{form.category || '分类'} · {form.location || '地点'}</p>
                <p className="text-xs text-slate-400 mt-2">{form.contact_name || '联系人'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 封禁弹窗 */}
      {banInfo && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="backdrop-blur-xl bg-white/80 border border-white/70 rounded-2xl shadow-2xl max-w-md w-full p-6 text-center">
            <div className="size-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-3xl text-red-500">gpp_bad</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">账号已被禁用</h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              您的账号已被管理员禁用，当前无法发布内容。如有异议请联系管理员。
            </p>
            <div className="backdrop-blur-md bg-white/50 border border-white/60 rounded-xl p-4 mb-5 text-left space-y-2">
              <p className="text-xs font-medium text-slate-500 mb-2">管理员联系方式</p>
              {banInfo.email && <div className="flex items-center gap-2 text-sm text-slate-700"><span className="material-symbols-outlined text-base text-slate-400">mail</span>{banInfo.email}</div>}
              {banInfo.phone && <div className="flex items-center gap-2 text-sm text-slate-700"><span className="material-symbols-outlined text-base text-slate-400">call</span>{banInfo.phone}</div>}
              {!banInfo.email && !banInfo.phone && <p className="text-sm text-slate-400">暂无联系方式</p>}
            </div>
            <Btn variant="gradient" onClick={() => setBanInfo(null)}>我已知晓</Btn>
          </div>
        </div>
      )}
    </div>
  );
}

// 表单区块组件，避免重复写 section 样式
function Section({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <section className="backdrop-blur-xl bg-white/50 border border-white/70 rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.06)] p-6">
      <h2 className="flex items-center gap-2 text-lg font-bold mb-4">
        <span className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-primary to-blue-400 text-xs text-white shadow-md shadow-primary/20">{step}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}
