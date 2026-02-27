const BASE = '/api';

// 简单的请求封装，带超时和重试
async function request<T = any>(
  url: string,
  opts: RequestInit = {},
  retries = 1
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(`${BASE}${url}`, {
        ...opts,
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...opts.headers },
      });
      clearTimeout(timeout);

      const data = await res.json();
      if (res.status === 403) {
        return { ...data, _forbidden: true } as T;
      }
      return data as T;
    } catch (err: any) {
      if (i === retries) {
        if (err.name === 'AbortError') throw new Error('请求超时，请稍后再试');
        throw new Error('网络异常，请检查连接');
      }
      // 重试前等一下
      await new Promise(r => setTimeout(r, 300 * (i + 1)));
    }
  }
  throw new Error('请求失败');
}

export const api = {
  // 用户认证
  login: (username: string, password: string) =>
    request('/auth/user-login', { method: 'POST', body: JSON.stringify({ username, password }) }),

  register: (data: Record<string, string>) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),

  getSecurityQuestion: (username: string) =>
    request('/auth/get-question', { method: 'POST', body: JSON.stringify({ username }) }),

  resetPassword: (username: string, answer: string, newPwd: string) =>
    request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ username, security_answer: answer, new_password: newPwd }),
    }),

  // 物品
  getItems: (params: Record<string, string | number>) => {
    const qs = new URLSearchParams(
      Object.entries(params).reduce((a, [k, v]) => (v ? { ...a, [k]: String(v) } : a), {} as Record<string, string>)
    ).toString();
    return request(`/items?${qs}`);
  },

  getItem: (id: number) => request(`/items/${id}`),

  createItem: (data: Record<string, any>) =>
    request('/items', { method: 'POST', body: JSON.stringify(data) }),

  upload: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${BASE}/upload`, { method: 'POST', body: fd });
    return res.json();
  },

  // 用户
  checkUserStatus: (userId: number) => request(`/users/${userId}/check-status`),
};
