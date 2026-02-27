import React from 'react';

// 毛玻璃输入框 - 不同场景下微调参数，避免千篇一律
type InputProps = {
  icon?: string;
  variant?: 'default' | 'compact';
} & React.InputHTMLAttributes<HTMLInputElement>;

export function GlassInput({ icon, variant = 'default', className = '', ...props }: InputProps) {
  const py = variant === 'compact' ? 'py-2' : 'py-3';
  const base = `w-full ${py} backdrop-blur-md bg-white/40 border border-white/60 text-sm text-slate-700 placeholder-slate-400 outline-none focus:ring-2 focus:ring-primary/20 focus:border-white/80 focus:bg-white/50 transition-all`;
  const radius = variant === 'compact' ? 'rounded-lg' : 'rounded-xl';

  if (icon) {
    return (
      <div className="relative">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">{icon}</span>
        <input className={`${base} ${radius} pl-10 pr-4 ${className}`} {...props} />
      </div>
    );
  }
  return <input className={`${base} ${radius} px-4 ${className}`} {...props} />;
}

// 毛玻璃下拉框
type SelectProps = {
  variant?: 'default' | 'compact';
} & React.SelectHTMLAttributes<HTMLSelectElement>;

export function GlassSelect({ variant = 'default', className = '', children, ...props }: SelectProps) {
  const py = variant === 'compact' ? 'py-2' : 'py-3';
  const radius = variant === 'compact' ? 'rounded-lg' : 'rounded-xl';
  return (
    <select
      className={`w-full px-4 ${py} backdrop-blur-md bg-white/40 border border-white/60 ${radius} text-sm text-slate-700 outline-none focus:ring-2 focus:ring-primary/20 focus:border-white/80 focus:bg-white/50 transition-all ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

// 毛玻璃文本域
export function GlassTextarea({ className = '', ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full px-4 py-2.5 backdrop-blur-md bg-white/40 border border-white/60 rounded-xl text-sm text-slate-700 placeholder-slate-400 outline-none focus:ring-2 focus:ring-primary/20 focus:border-white/80 focus:bg-white/50 transition-all resize-none ${className}`}
      {...props}
    />
  );
}

// 主按钮 - 支持不同风格
type BtnProps = {
  loading?: boolean;
  variant?: 'primary' | 'ghost' | 'gradient';
  full?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>;

export function Btn({ loading, variant = 'primary', full = true, children, className = '', disabled, ...props }: BtnProps) {
  const w = full ? 'w-full' : '';
  const styles = {
    primary: 'backdrop-blur-md bg-primary/80 border border-primary/30 text-white shadow-lg shadow-primary/20 hover:bg-primary/90 hover:shadow-primary/30',
    ghost: 'backdrop-blur-md bg-white/40 border border-white/60 text-slate-700 hover:bg-white/60',
    gradient: 'bg-gradient-to-r from-primary to-blue-400 text-white shadow-lg shadow-primary/20 hover:brightness-105',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${w} py-3 font-bold rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 ${styles[variant]} ${className}`}
      {...props}
    >
      {loading && <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>}
      {children}
    </button>
  );
}

// 表单 label
export function Label({ required, children }: { required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-slate-600 mb-1.5">
      {children}{required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
  );
}
