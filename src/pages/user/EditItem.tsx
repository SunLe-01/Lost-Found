import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';

const categories = ['电子产品', '钥匙', '钱包/卡包', '证件/校园卡', '书包/文具', '雨伞/衣物', '其他'];
const locationList = ['图书馆', '食堂', '操场', '教学楼', '宿舍区', '实验室', '其他'];

export default function EditItem() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const user = JSON.parse(localStorage.getItem('campus_user') || 'null');
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    type: 'lost' as 'lost' | 'found', title: '', category: '', description: '',
    lost_time: '', location: '', detail_location: '', image_url: '',
    contact_name: '', contact_info: '',
  });

  useEffect(() => { if (!user) navigate('/user/login'); }, []);

  useEffect(() => {
    if (!id) return;
    fetch('/api/items/' + id).then(r => r.json()).then(data => {
      if (data.id) {
        setForm({
          type: data.type || 'lost', title: data.title || '', category: data.category || '',
          description: data.description || '', lost_time: data.lost_time || '',
          location: data.location || '', detail_location: data.detail_location || '',
          image_url: data.image_url || '', contact_name: data.contact_name || '',
          contact_info: data.contact_info || '',
        });
      } else { setError('物品不存在'); }
    }).catch(() => setError('加载失败')).finally(() => setLoading(false));
  }, [id]);

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const uploadFile = async (file: File) => {
    if (!/^image\/(jpeg|png|gif|webp)$/.test(file.type)) { setError('仅支持 JPG/PNG/GIF/WEBP 格式'); return; }
    setUploading(true); setError('');
    try {
      const fd = new FormData(); fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (data.success && data.url) set('image_url', data.url);
      else setError(data.message || '图片上传失败');
    } catch { setError('图片上传失败'); } finally { setUploading(false); }
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (file) uploadFile(file); };
  const handleDrop = (e: React.DragEvent) => { e.preventDefault(); const file = e.dataTransfer.files?.[0]; if (file) uploadFile(file); };

  const handleSubmit = async () => {
    if (!form.title.trim()) { setError('请输入物品名称'); return; }
    if (!form.category) { setError('请选择分类'); return; }
    if (!form.location) { setError('请选择地点'); return; }
    if (!form.contact_name.trim()) { setError('请输入联系人'); return; }
    if (!form.contact_info.trim()) { setError('请输入联系方式'); return; }
    setSubmitting(true); setError('');
    try {
      const res = await fetch('/api/items/' + id, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) { alert('修改成功'); navigate('/user/item/' + id); }
      else setError(data.message || '修改失败');
    } catch { setError('服务器连接失败'); } finally { setSubmitting(false); }
  };

  if (!user) return null;
  if (loading) return <div className="flex justify-center py-20"><span className="material-symbols-outlined text-4xl text-primary animate-spin">progress_activity</span></div>;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center gap-2 mb-6">
        <Link to={'/user/item/' + id} className="flex items-center gap-1 text-sm text-slate-500 hover:text-primary">
          <span className="material-symbols-outlined text-lg">arrow_back</span>返回详情
        </Link>
      </div>
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold">编辑物品信息</h1>
        <p className="text-sm text-slate-500 mt-2">修改后需重新审核，带 * 为必填项</p>
      </div>
      {error && <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm flex items-center gap-2 max-w-3xl mx-auto"><span className="material-symbols-outlined text-lg">error</span>{error}</div>}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold mb-4"><span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs text-white">1</span>基本信息</h2>
            <div className="flex gap-2 mb-4">
              {(['lost', 'found'] as const).map(t => (
                <button key={t} onClick={() => set('type', t)} className={'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ' + (form.type === t ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600')}>
                  <span className="material-symbols-outlined text-sm">{t === 'lost' ? 'sentiment_dissatisfied' : 'sentiment_satisfied'}</span>{t === 'lost' ? '我丢了东西' : '我捡到了东西'}
                </button>
              ))}
            </div>
            <div className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">物品名称 <span className="text-red-500">*</span></label>
                <input value={form.title} onChange={e => set('title', e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20" placeholder="例如：黑色索尼耳机" /></div>
              <div><label className="block text-sm font-medium mb-1">物品分类 <span className="text-red-500">*</span></label>
                <div className="flex flex-wrap gap-2">{categories.map(c => <button key={c} onClick={() => set('category', c)} className={'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ' + (form.category === c ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}>{c}</button>)}</div></div>
              <div><label className="block text-sm font-medium mb-1">详细描述</label>
                <textarea value={form.description} onChange={e => set('description', e.target.value)} rows={3} className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20 resize-none" placeholder="描述物品特征" /></div>
            </div>
          </section>
          <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold mb-4"><span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs text-white">2</span>时间与地点</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium mb-1">时间</label><input type="datetime-local" value={form.lost_time} onChange={e => set('lost_time', e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20" /></div>
              <div><label className="block text-sm font-medium mb-1">地点 <span className="text-red-500">*</span></label>
                <select value={form.location} onChange={e => set('location', e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20"><option value="">请选择</option>{locationList.map(l => <option key={l} value={l}>{l}</option>)}</select></div>
              <div className="md:col-span-2"><label className="block text-sm font-medium mb-1">详细位置</label><input value={form.detail_location} onChange={e => set('detail_location', e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20" placeholder="例如：三楼阅览室A区" /></div>
            </div>
          </section>
          <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold mb-4"><span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs text-white">3</span>上传图片</h2>
            <div className="space-y-4">
              <div onClick={() => fileRef.current?.click()} onDrop={handleDrop} onDragOver={e => e.preventDefault()} className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-8 text-center cursor-pointer hover:border-primary transition-colors">
                <span className="material-symbols-outlined text-4xl text-slate-400 mb-2 block">cloud_upload</span>
                <p className="text-sm text-slate-500">{uploading ? '上传中...' : '点击或拖拽图片到此处上传'}</p>
                <p className="text-xs text-slate-400 mt-1">支持 JPG/PNG/GIF/WEBP 格式</p>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
              </div>
              <div><label className="block text-sm font-medium mb-1">或粘贴图片链接</label><input value={form.image_url} onChange={e => set('image_url', e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20" placeholder="https://..." /></div>
              {form.image_url && <img src={form.image_url} alt="preview" className="w-32 h-32 object-cover rounded-lg" />}
            </div>
          </section>
          <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold mb-4"><span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs text-white">4</span>联系方式</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium mb-1">联系人 <span className="text-red-500">*</span></label><input value={form.contact_name} onChange={e => set('contact_name', e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20" /></div>
              <div><label className="block text-sm font-medium mb-1">联系方式 <span className="text-red-500">*</span></label><input value={form.contact_info} onChange={e => set('contact_info', e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20" placeholder="手机号/微信号" /></div>
            </div>
          </section>
          <button onClick={handleSubmit} disabled={submitting} className="w-full py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
            {submitting && <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>}{submitting ? '保存中...' : '保存修改'}
          </button>
        </div>
        <div className="hidden lg:block">
          <div className="sticky top-24">
            <h3 className="text-sm font-bold text-slate-500 mb-3">预览</h3>
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                {form.image_url ? <img src={form.image_url} alt="preview" className="w-full h-full object-cover" /> : <span className="material-symbols-outlined text-4xl text-slate-300">image</span>}
              </div>
              <div className="p-4">
                <span className={'inline-block px-2 py-0.5 rounded-full text-xs font-bold mb-2 ' + (form.type === 'lost' ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600')}>{form.type === 'lost' ? '寻物启事' : '招领启事'}</span>
                <h4 className="font-bold text-sm mb-1">{form.title || '物品名称'}</h4>
                <p className="text-xs text-slate-500">{form.category || '分类'} · {form.location || '地点'}</p>
                <p className="text-xs text-slate-400 mt-2">{form.contact_name || '联系人'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
