const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const API = RAW_API_URL.replace(/\/+$/, '');

if (import.meta.env.PROD && /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.)/i.test(API)) {
  console.warn('[Security] VITE_API_URL points to a local/LAN address in production.');
}

let authToken = null;
let onUnauthorized = null;

export function setAuthToken(token) {
  authToken = token || null;
}

export function setUnauthorizedHandler(handler) {
  onUnauthorized = typeof handler === 'function' ? handler : null;
}

const cleanSmsValue = (val) =>
  String(val ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim();

// Keep short usernames (e.g. admin 00000000) untouched.
// Normalize real Tanzanian numbers to 255XXXXXXXXX.
const normalizePhone = (raw = '') => {
  const digits = String(raw).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length < 9) return digits;
  if (digits.startsWith('0')) return '255' + digits.slice(1);
  if (!digits.startsWith('255')) return '255' + digits;
  return digits;
};

// A valid Tanzanian number normalizes to 12 digits (255 + 9 digits).
const isValidPhone = (raw = '') => normalizePhone(raw).length === 12;

// Exported so CustomerPortal can match the same way the API does.
export { normalizePhone, isValidPhone };

async function req(path, opts = {}, { timeoutMs = 60000, skipAuth = false } = {}) {
  const headers = { ...(opts.headers || {}) };
  if (opts.body) headers['Content-Type'] = 'application/json';
  if (authToken && !skipAuth) headers['Authorization'] = `Bearer ${authToken}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(`${API}${path}`, {
      ...opts,
      headers,
      signal: opts.signal || controller.signal,
    });
  } catch (e) {
    if (e?.name === 'AbortError') {
      throw new Error('Request timed out — check your connection');
    }
    throw new Error('Network error — check your connection');
  } finally {
    clearTimeout(timer);
  }

  // Only treat 401 as session expiry for authenticated calls.
  // Public guest calls (skipAuth) should surface the error as-is.
  if (res.status === 401 && !skipAuth) {
    authToken = null;
    if (onUnauthorized) onUnauthorized();
    throw new Error('Session expired. Please log in again.');
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `${res.status} ${res.statusText}`);
  }

  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// --- ORDERS ---
export const fetchOrders = () => req('/api/orders');

export const createOrder = (data) => {
  const payload = { ...data };
  if (payload.phone) payload.phone = normalizePhone(payload.phone);
  // Public guest order — never attach a staff/admin token.
  return req('/api/orders', { method: 'POST', body: JSON.stringify(payload) }, { skipAuth: true });
};

// Public guest endpoint — returns ONLY this phone's orders.
// Always bypasses auth so a logged-in staff browser can't leak a token into a guest call.
export const fetchOrdersByPhone = (phone) => {
  const key = normalizePhone(phone);
  if (!isValidPhone(key)) return Promise.resolve([]);
  return req(
    `/api/orders/by-phone/${encodeURIComponent(key)}`,
    { method: 'GET' },
    { skipAuth: true }
  );
};

export const patchOrder = (id, patch) =>
  req(`/api/orders/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });

export const deleteOrder = (id) =>
  req(`/api/orders/${encodeURIComponent(id)}`, { method: 'DELETE' });

// --- SMS ---
export function sendSms(to, message) {
  return req('/api/sms/send', {
    method: 'POST',
    body: JSON.stringify({ to: cleanSmsValue(to), message: String(message ?? '').trim() }),
  });
}

export function personalize(template, order) {
  const totalNum = Number(String(order.total ?? 0).replace(/,/g, '')) || 0;
  const paidNum =
    order.paymentStatus === 'paid'
      ? totalNum
      : Number(String(order.amountPaid ?? 0).replace(/,/g, '')) || 0;
  const balanceNum =
    order.balance !== undefined
      ? Number(String(order.balance).replace(/,/g, '')) || 0
      : Math.max(0, totalNum - paidNum);

  const itemsText = Array.isArray(order.items)
    ? order.items
        .map((i) => `${cleanSmsValue(i.qty)}x ${cleanSmsValue(i.name)}`)
        .join(', ')
    : '';

  const firstName = cleanSmsValue((order.customerName || 'Customer').split(' ')[0]);
  const halfNum = Math.floor(totalNum / 2);

  return String(template ?? '')
    .replaceAll('{name}', firstName)
    .replaceAll('{id}', cleanSmsValue(order.id ?? ''))
    .replaceAll('{total}', totalNum.toLocaleString())
    .replaceAll('{paid}', paidNum.toLocaleString())
    .replaceAll('{balance}', balanceNum.toLocaleString())
    .replaceAll('{half}', halfNum.toLocaleString())
    .replaceAll('{items}', itemsText);
}

// --- AUTH & USERS ---
export const login = (phone, password) =>
  req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      phone: normalizePhone(phone),
      password: String(password ?? ''),
    }),
  });

// NOTE: customer self-registration removed — customers order without an account.
// Staff/admin accounts are created by an admin via createUser() below.

export const fetchUsers = () => req('/api/users');

export const createUser = (data) => {
  const payload = { ...data };
  if (payload.phone) payload.phone = normalizePhone(payload.phone);
  return req('/api/users', { method: 'POST', body: JSON.stringify(payload) });
};

export const deleteUser = (id) =>
  req(`/api/users/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const resetUserPassword = (id, password) =>
  req(`/api/users/${encodeURIComponent(id)}/password`, {
    method: 'PATCH',
    body: JSON.stringify({ password }),
  });

export const updateUserStatus = (id, is_active) =>
  req(`/api/users/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active }),
  });

// --- CUSTOMERS ---
export const updateCustomer = (id, data) => {
  const payload = { ...data };
  if (payload.phone) payload.phone = normalizePhone(payload.phone);
  return req(`/api/customers/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
};

export const deleteCustomer = (id) =>
  req(`/api/customers/${encodeURIComponent(id)}`, { method: 'DELETE' });

// --- EXPENSES ---
export const fetchExpenses = () => req('/api/expenses');

export const addExpense = (data) =>
  req('/api/expenses', { method: 'POST', body: JSON.stringify(data) });

export const patchExpense = (id, patch) =>
  req(`/api/expenses/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });

export const deleteExpense = (id) =>
  req(`/api/expenses/${encodeURIComponent(id)}`, { method: 'DELETE' });