// 帳密驗證端點：401 代表帳密錯誤，而非登入狀態失效
const AUTH_ENDPOINTS = /^\/api\/auth\/(login|register)(\?|$)/;

async function apiFetch(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...Auth.getAuthHeaders(),
    ...options.headers
  };

  const res = await fetch(url, { ...options, headers });

  // 401 有兩種意思：
  // - 登入／註冊：帳密錯誤，交給頁面顯示錯誤訊息（不可整頁導向，否則提示來不及顯示）
  // - 其他 API：登入狀態失效（token 過期或無效），清除登入狀態並導向登入頁
  if (res.status === 401 && !AUTH_ENDPOINTS.test(url)) {
    localStorage.removeItem(Auth.TOKEN_KEY);
    localStorage.removeItem(Auth.USER_KEY);
    window.location.href = '/login';
    return;
  }

  const data = await res.json();

  if (!res.ok) {
    throw { status: res.status, data };
  }

  return data;
}
