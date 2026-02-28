import React from 'react';

interface State { hasError: boolean; error?: Error }

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="text-center max-w-md">
            <span className="material-symbols-outlined text-6xl text-slate-300 mb-4 block">error</span>
            <h1 className="text-xl font-bold text-slate-700 mb-2">页面出了点问题</h1>
            <p className="text-sm text-slate-500 mb-6">{this.state.error?.message || '未知错误'}</p>
            <button onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors">
              刷新页面
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
