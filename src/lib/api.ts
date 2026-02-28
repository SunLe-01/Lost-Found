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

  getItem: (id: number | string) => request(`/items/${id}`),

  updateItem: (id: number | string, data: Record<string, any>) =>
    request(`/items/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  deleteItem: (id: number | string) =>
    request(`/items/${id}`, { method: 'DELETE' }),

  viewItem: (id: number | string) =>
    request(`/items/${id}/view`, { method: 'PUT' }),

  createItem: (data: Record<string, any>) =>
    request('/items', { method: 'POST', body: JSON.stringify(data) }),

  // 评论
  getComments: (itemId: number | string) => request(`/items/${itemId}/comments`),

  addComment: (itemId: number | string, data: Record<string, any>) =>
    request(`/items/${itemId}/comments`, { method: 'POST', body: JSON.stringify(data) }),

  // 匹配
  getMatches: (itemId: number | string) => request(`/items/${itemId}/matches`),

  // 收藏
  checkFavorite: (userId: number, itemId: number | string) =>
    request(`/favorites/check?user_id=${userId}&item_id=${itemId}`),

  getFavorites: (userId: number, page: number, limit = 12) =>
    request(`/favorites?user_id=${userId}&page=${page}&limit=${limit}`),

  removeFavorite: (userId: number, itemId: number) =>
    request('/favorites/remove', { method: 'POST', body: JSON.stringify({ user_id: userId, item_id: itemId }) }),

  addFavorite: (userId: number, itemId: number) =>
    request('/favorites', { method: 'POST', body: JSON.stringify({ user_id: userId, item_id: itemId }) }),

  // 通知
  getNotifications: (userId: number, page: number, limit = 20) =>
    request(`/notifications?user_id=${userId}&page=${page}&limit=${limit}`),

  readNotification: (id: number) =>
    request(`/notifications/${id}/read`, { method: 'PUT' }),

  readAllNotifications: (userId: number) =>
    request('/notifications/read-all', { method: 'PUT', body: JSON.stringify({ user_id: userId }) }),

  // 消息
  getConversations: (userId: number) =>
    request(`/messages/conversations?user_id=${userId}`),

  getMessages: (userId: number, otherId: number) =>
    request(`/messages?user_id=${userId}&other_id=${otherId}`),

  sendMessage: (senderId: number, receiverId: number, content: string) =>
    request('/messages', { method: 'POST', body: JSON.stringify({ sender_id: senderId, receiver_id: receiverId, content }) }),

  // 用户资料
  getProfile: (userId: number) => request(`/users/${userId}/profile`),

  updateProfile: (userId: number, data: Record<string, any>) =>
    request(`/users/${userId}/profile`, { method: 'PUT', body: JSON.stringify(data) }),

  updatePassword: (userId: number, data: Record<string, string>) =>
    request(`/users/${userId}/password`, { method: 'PUT', body: JSON.stringify(data) }),

  // 公告
  getUserAnnouncements: (userId: number | string) =>
    request(`/user/announcements?user_id=${userId}`),

  markAnnouncementRead: (annId: number, userId: number) =>
    request(`/announcements/${annId}/read`, { method: 'POST', body: JSON.stringify({ user_id: userId }) }),

  upload: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${BASE}/upload`, { method: 'POST', body: fd });
    return res.json();
  },

  // 用户状态
  checkUserStatus: (userId: number) => request(`/users/${userId}/check-status`),
};
