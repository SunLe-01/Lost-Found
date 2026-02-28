import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, useSpring, useMotionValue } from 'framer-motion';
import { api } from '../../lib/api';
import { ItemCardSkeleton } from '../../components/ui';

interface Item {
  id: number; title: string; description: string; category: string; type: string;
  location: string; detail_location: string; image_url: string; status: string;
  publisher_name: string; created_at: string; views: number;
}

const categories = ['全部', '电子产品', '钥匙', '钱包/卡包', '证件/校园卡', '书包/文具', '雨伞/衣物', '其他'];
const locations = ['全部', '图书馆', '食堂', '操场', '教学楼', '宿舍区', '实验室'];
const timeRanges = [
  { label: '全部', value: '' }, { label: '今天', value: 'today' },
  { label: '3天内', value: '3days' }, { label: '7天内', value: '7days' }, { label: '30天内', value: '30days' },
];
const iconMap: Record<string, string> = {
  '电子产品': 'phone_iphone', '钥匙': 'key', '钱包/卡包': 'wallet',
  '证件/校园卡': 'badge', '书包/文具': 'backpack', '雨伞/衣物': 'umbrella', '其他': 'category',
};

function formatTime(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '刚刚';
  if (mins < 60) return `${mins}分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}小时前`;
  return `${Math.floor(hours / 24)}天前`;
}

export default function Home() {
  const [searchParams] = useSearchParams();
  const typeFromUrl = searchParams.get('type') || '';
  const [items, setItems] = useState<Item[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [category, setCategory] = useState('全部');
  const [location, setLocation] = useState('全部');
  const [timeRange, setTimeRange] = useState('');
  const [sort, setSort] = useState('newest');
  const debounceRef = useRef<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [announcements, setAnnouncements] = useState<{ id: number; title: string }[]>([]);
  const [annDismissed, setAnnDismissed] = useState(false);
  const [banInfo, setBanInfo] = useState<{ show: boolean; email: string; phone: string } | null>(null);

  // 检查封禁状态
  useEffect(() => {
    const raw = localStorage.getItem('campus_user');
    if (!raw) return;
    try {
      const u = JSON.parse(raw);
      if (!u?.id) return;
      api.checkUserStatus(u.id).then(data => {
        if (data.disabled) {
          setBanInfo({ show: true, email: data.contact_email || '', phone: data.contact_phone || '' });
        }
      }).catch(() => {});
    } catch {}
  }, []);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    const params: Record<string, string | number> = { page, limit: 12, status: 'published' };
    if (search) params.search = search;
    if (typeFromUrl) params.type = typeFromUrl;
    if (category !== '全部') params.category = category;
    if (location !== '全部') params.location = location;
    if (timeRange) params.time_range = timeRange;
    if (sort) params.sort = sort;
    try {
      const data = await api.getItems(params);
      setItems(data.items); setTotal(data.total); setTotalPages(data.totalPages);
    } catch { /* ignore */ } finally { setLoading(false); }
  }, [page, search, typeFromUrl, category, location, timeRange, sort]);

  useEffect(() => { fetchItems(); }, [fetchItems]);
  useEffect(() => { setPage(1); }, [search, typeFromUrl, category, location, timeRange, sort]);
  useEffect(() => {
    api.getUserAnnouncements(0).then((list: any[]) => setAnnouncements(list.slice(0, 3).map(a => ({ id: a.id, title: a.title }))))
      .catch(() => {});
  }, []);

  // 搜索防抖
  const handleSearchInput = (val: string) => {
    setSearchInput(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => setSearch(val), 400);
  };
  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); if (debounceRef.current) clearTimeout(debounceRef.current); setSearch(searchInput); };

  // 打字机效果
  const heroText = '连接每一份失落与归还';
  const chars = heroText.split('');
  const [visibleCount, setVisibleCount] = useState(0);
  const [phase, setPhase] = useState<'typing' | 'hold' | 'deleting'>('typing');

  useEffect(() => {
    let timer: number;
    if (phase === 'typing') {
      if (visibleCount < chars.length) {
        timer = window.setTimeout(() => setVisibleCount(v => v + 1), 150);
      } else {
        timer = window.setTimeout(() => setPhase('hold'), 200);
      }
    } else if (phase === 'hold') {
      timer = window.setTimeout(() => setPhase('deleting'), 10000);
    } else if (phase === 'deleting') {
      if (visibleCount > 0) {
        timer = window.setTimeout(() => setVisibleCount(v => v - 1), 100);
      } else {
        timer = window.setTimeout(() => setPhase('typing'), 500);
      }
    }
    return () => clearTimeout(timer);
  }, [visibleCount, phase, chars.length]);

  // 滚动拉伸
  const scaleYValue = useMotionValue(1);
  const springScaleY = useSpring(scaleYValue, { stiffness: 300, damping: 15, mass: 0.8 });
  const scrollTimer = useRef<number | null>(null);
  const lastScrollY = useRef(0);
  const heroCanvasRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const mousePos = useRef({ x: -9999, y: -9999 });

  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
      const delta = Math.abs(currentY - lastScrollY.current);
      lastScrollY.current = currentY;

      const stretch = 1 + Math.min(delta * 0.0008, 0.04);
      scaleYValue.set(stretch);

      // 停止滚动后复位
      if (scrollTimer.current) clearTimeout(scrollTimer.current);
      scrollTimer.current = window.setTimeout(() => {
        scaleYValue.set(1);
      }, 80);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollTimer.current) clearTimeout(scrollTimer.current);
    };
  }, []);

  // 粒子背景
  useEffect(() => {
    const canvas = heroCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let particles: { x: number; y: number; vx: number; vy: number; r: number; alpha: number; color: string; pulse: number; pulseSpeed: number }[] = [];

    const colors = ['#60a5fa', '#3b82f6', '#818cf8', '#6366f1', '#93c5fd', '#a5b4fc'];

    const resize = () => {
      const rect = canvas.parentElement!.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    };
    resize();

    const COUNT = 60;
    for (let i = 0; i < COUNT; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        r: Math.random() * 2 + 0.5,
        alpha: Math.random() * 0.6 + 0.2,
        color: colors[Math.floor(Math.random() * colors.length)],
        pulse: Math.random() * Math.PI * 2,
        pulseSpeed: Math.random() * 0.02 + 0.01,
      });
    }

    const hero = heroRef.current;
    const handleMouseMove = (e: MouseEvent) => {
      if (!hero) return;
      const rect = hero.getBoundingClientRect();
      mousePos.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const handleMouseLeave = () => {
      mousePos.current = { x: -9999, y: -9999 };
    };
    if (hero) {
      hero.addEventListener('mousemove', handleMouseMove, { passive: true });
      hero.addEventListener('mouseleave', handleMouseLeave);
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const mx = mousePos.current.x;
      const my = mousePos.current.y;

      for (const p of particles) {
        // 鼠标排斥
        const dx = p.x - mx;
        const dy = p.y - my;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 120 && dist > 0) {
          const force = (120 - dist) / 120 * 0.8;
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
        }

        // 阻尼
        p.vx *= 0.98;
        p.vy *= 0.98;

        p.x += p.vx;
        p.y += p.vy;
        p.pulse += p.pulseSpeed;

        // 边界循环
        if (p.x < -10) p.x = canvas.width + 10;
        if (p.x > canvas.width + 10) p.x = -10;
        if (p.y < -10) p.y = canvas.height + 10;
        if (p.y > canvas.height + 10) p.y = -10;

        const pulseAlpha = p.alpha * (0.6 + 0.4 * Math.sin(p.pulse));

        // 光晕
        ctx.beginPath();
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 6);
        glow.addColorStop(0, p.color + Math.round(pulseAlpha * 60).toString(16).padStart(2, '0'));
        glow.addColorStop(1, p.color + '00');
        ctx.fillStyle = glow;
        ctx.arc(p.x, p.y, p.r * 6, 0, Math.PI * 2);
        ctx.fill();

        // 核心
        ctx.beginPath();
        ctx.fillStyle = p.color + Math.round(pulseAlpha * 255).toString(16).padStart(2, '0');
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 连线
      ctx.lineWidth = 0.5;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 100) {
            const alpha = (1 - dist / 100) * 0.15;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(96, 165, 250, ${alpha})`;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      animId = requestAnimationFrame(draw);
    };
    draw();

    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      if (hero) {
        hero.removeEventListener('mousemove', handleMouseMove);
        hero.removeEventListener('mouseleave', handleMouseLeave);
      }
    };
  }, []);

  return (
    <div className="flex flex-col min-h-screen" style={{ background: 'linear-gradient(160deg, #e8eeff 0%, #f0f4ff 25%, #f8f5ff 50%, #f0ecff 75%, #e8eeff 100%)' }}>
      {/* 顶部横幅 */}
      <div className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 pt-6">
        <div ref={heroRef} className="relative overflow-hidden rounded-2xl text-white p-8 md:p-12" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 40%, #1a365d 70%, #0f2440 100%)' }}>
          {/* 粒子画布 */}
          <canvas ref={heroCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-1.5 bg-white/10 backdrop-blur-sm rounded-lg">
                <span className="material-symbols-outlined text-xl">school</span>
              </div>
              <span className="text-sm font-medium text-blue-200">校园失物招领平台</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-black mb-3 leading-tight h-[2.5rem] md:h-[3rem]">
              {chars.slice(0, visibleCount).map((char, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                >
                  {char}
                </motion.span>
              ))}
            </h1>
            <p className="text-base text-slate-300 mb-8 max-w-lg">丢失了物品？捡到了东西？在这里发布信息，帮助物品回到主人身边。</p>

            {/* 搜索 */}
            <form onSubmit={handleSearch} className="w-full max-w-xl flex gap-2 mb-6">
              <div className="flex-1 relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">search</span>
                <input value={searchInput} onChange={e => handleSearchInput(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 text-white text-sm outline-none placeholder:text-slate-400 focus:bg-white/15 focus:border-white/30 transition-all"
                  placeholder="搜索物品名称或描述..." />
              </div>
              <button type="submit" className="px-6 py-3 bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/20 rounded-xl font-bold text-sm transition-colors">搜索</button>
            </form>

            {/* 快捷入口 */}
            <div className="flex flex-wrap gap-3 justify-center">
              <Link to="/user/post?type=found" className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary/90 text-white font-bold text-sm rounded-xl transition-colors shadow-lg shadow-primary/20">
                <span className="material-symbols-outlined text-lg">volunteer_activism</span>
                发布招领
              </Link>
              <Link to="/user/post?type=lost" className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/20 text-white font-bold text-sm rounded-xl transition-colors">
                <span className="material-symbols-outlined text-lg">search</span>
                寻物启事
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 公告栏 */}
      {announcements.length > 0 && !annDismissed && (
        <div className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 mt-4">
          <div className="backdrop-blur-xl bg-amber-50/70 border border-amber-200/60 rounded-xl px-4 py-2.5 flex items-center gap-3">
            <span className="material-symbols-outlined text-amber-500 text-lg shrink-0">campaign</span>
            <div className="flex-1 overflow-hidden">
              <div className="flex gap-8 animate-[scroll_20s_linear_infinite] whitespace-nowrap">
                {announcements.map(a => (
                  <Link key={a.id} to="/user/announcements" className="text-sm text-amber-700 hover:underline inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
                    {a.title}
                  </Link>
                ))}
              </div>
            </div>
            <Link to="/user/announcements" className="text-xs text-amber-600 hover:text-amber-800 font-medium shrink-0">查看全部</Link>
            <button onClick={() => setAnnDismissed(true)} className="text-amber-400 hover:text-amber-600 shrink-0">
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
        </div>
      )}

      {/* 筛选 */}
      <div className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 py-5">
        <div className="backdrop-blur-xl bg-white/40 border border-white/60 rounded-2xl p-5 space-y-4 shadow-[0_4px_24px_rgba(0,0,0,0.06)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-slate-500 mr-2">分类:</span>
            {categories.map(c => (
              <button key={c} onClick={() => setCategory(c)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${category === c ? 'bg-primary text-white' : 'bg-white/50 backdrop-blur-sm text-slate-600 hover:bg-white/70'}`}>{c}</button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-500">地点:</span>
              <select value={location} onChange={e => setLocation(e.target.value)}
                className="px-3 py-1.5 rounded-lg text-sm bg-white/50 backdrop-blur-sm border border-white/60 outline-none">
                {locations.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-500">时间:</span>
              {timeRanges.map(t => (
                <button key={t.value} onClick={() => setTimeRange(t.value)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${timeRange === t.value ? 'bg-primary text-white' : 'bg-white/50 backdrop-blur-sm text-slate-600 hover:bg-white/70'}`}>{t.label}</button>
              ))}
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-sm font-medium text-slate-500">排序:</span>
              <select value={sort} onChange={e => setSort(e.target.value)}
                className="px-3 py-1.5 rounded-lg text-sm bg-white/50 backdrop-blur-sm border border-white/60 outline-none">
                <option value="newest">最新发布</option>
                <option value="oldest">最早发布</option>
                <option value="most_viewed">最多浏览</option>
              </select>
            </div>
          </div>
          <p className="text-sm text-slate-500">共找到 <span className="font-bold text-slate-900">{total}</span> 条{typeFromUrl === 'lost' ? '寻物' : typeFromUrl === 'found' ? '招领' : ''}信息</p>
        </div>
      </div>

      {/* 列表 */}
      <div className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 pb-8">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => <ItemCardSkeleton key={i} />)}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <span className="material-symbols-outlined text-6xl mb-4 block">inbox</span>
            <p className="text-lg">暂无相关信息</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map(item => (
              <motion.div key={item.id} style={{ scaleY: springScaleY }} className="origin-center">
              <Link to={`/user/item/${item.id}`}
                className="block backdrop-blur-xl bg-white/50 rounded-xl border border-white/60 overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.08)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.12)] hover:-translate-y-0.5 transition-all group">
                <div className="aspect-[16/10] bg-slate-100/50 overflow-hidden relative">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                      <span className="material-symbols-outlined text-5xl">{iconMap[item.category] || 'category'}</span>
                    </div>
                  )}
                  <span className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-bold backdrop-blur-sm ${item.type === 'lost' ? 'bg-red-500/80 text-white' : 'bg-emerald-500/80 text-white'}`}>
                    {item.type === 'lost' ? '寻物启事' : '招领启事'}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-base mb-2 truncate">{item.title}</h3>
                  <div className="flex flex-wrap gap-2 mb-3">
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500 bg-white/50 backdrop-blur-sm px-2 py-1 rounded border border-white/60">
                      <span className="material-symbols-outlined text-xs">{iconMap[item.category] || 'category'}</span>{item.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500 bg-white/50 backdrop-blur-sm px-2 py-1 rounded border border-white/60">
                      <span className="material-symbols-outlined text-xs">location_on</span>{item.location}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{item.publisher_name || '匿名'}</span>
                    <span>{formatTime(item.created_at)}</span>
                  </div>
                </div>
              </Link>
              </motion.div>
            ))}
          </div>
        )}
        {/* 分页 */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-2 mt-8">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
              className="p-2 rounded-lg hover:bg-white/50 disabled:opacity-50 transition-colors">
              <span className="material-symbols-outlined">chevron_left</span>
            </button>
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
              let p: number;
              if (totalPages <= 7) p = i + 1;
              else if (page <= 4) p = i + 1;
              else if (page >= totalPages - 3) p = totalPages - 6 + i;
              else p = page - 3 + i;
              return (
                <button key={p} onClick={() => setPage(p)}
                  className={`w-10 h-10 rounded-lg text-sm font-medium transition-colors ${page === p ? 'bg-primary text-white' : 'hover:bg-white/50'}`}>{p}</button>
              );
            })}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
              className="p-2 rounded-lg hover:bg-white/50 disabled:opacity-50 transition-colors">
              <span className="material-symbols-outlined">chevron_right</span>
            </button>
          </div>
        )}
      </div>

      {/* 封禁提示 */}
      {banInfo?.show && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-center">
            <div className="size-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-3xl text-red-500">gpp_bad</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">账号已被禁用</h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              您的账号已被管理员禁用，当前无法发布内容、发送消息或发表评论。请端正上网言行，如有异议请联系管理员。
            </p>
            <div className="bg-slate-50 rounded-xl p-4 mb-5 text-left space-y-2">
              <p className="text-xs font-medium text-slate-500 mb-2">管理员联系方式</p>
              {banInfo.email && (
                <div className="flex items-center gap-2 text-sm text-slate-700">
                  <span className="material-symbols-outlined text-base text-slate-400">mail</span>
                  {banInfo.email}
                </div>
              )}
              {banInfo.phone && (
                <div className="flex items-center gap-2 text-sm text-slate-700">
                  <span className="material-symbols-outlined text-base text-slate-400">call</span>
                  {banInfo.phone}
                </div>
              )}
              {!banInfo.email && !banInfo.phone && (
                <p className="text-sm text-slate-400">暂无联系方式</p>
              )}
            </div>
            <button onClick={() => setBanInfo(b => b ? { ...b, show: false } : null)}
              className="w-full py-2.5 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition-colors">
              我已知晓
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
