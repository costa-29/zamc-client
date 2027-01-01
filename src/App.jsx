import { useEffect, useState, useRef } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import StatsBar from './components/StatsBar';
import NewOrderForm from './components/NewOrderForm';
import OrdersTable from './components/OrdersTable';
import AdminDashboard from './components/AdminDashboard';
import ManageUsers from './components/ManageUsers';
import StaffDashboard from './components/StaffDashboard';
import CustomerPortal from './components/CustomerPortal';
import { translations } from './translations';
import * as api from './services/api';

const {
  fetchOrders,
  createOrder,
  patchOrder,
  deleteOrder,
  login,
  setAuthToken,
  fetchOrdersByPhone,
  fetchExpenses,
  addExpense,
  fetchUsers,
  createUser,
  deleteUser,
  resetUserPassword,
  updateUserStatus,
  patchExpense,
  deleteExpense,
  updateCustomer,
  deleteCustomer,
} = api;

// Business contact info — update here if it changes
const CONTACT_PHONE = '+255 625 837 593';
const CONTACT_PHONE_RAW = '+255625837593';
const CONTACT_ADDRESS = 'Mabatini Street, Mbeya Mjini, Tanzania';

const deduplicateById = (list = []) => {
  const seen = new Set();
  const result = [];
  for (const item of list) {
    if (!item) continue;
    const key = item.id ?? `${item.title}-${item.amount}-${item.created_at}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
};

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('zamc_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {
      return null;
    }
  });

  const [guestView, setGuestView] = useState('order'); // 'order' | 'staff-login'

  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeTab, setActiveTab] = useState(() => {
    try {
      const savedUser = localStorage.getItem('zamc_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        return parsed.role === 'admin' ? 'admin-home' : 'pos';
      }
    } catch (e) {}
    return 'pos';
  });

  const [lang, setLang] = useState('sw');
  const t = translations[lang];

  const [isDirectoryOpen, setIsDirectoryOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [isExpensesOpen, setIsExpensesOpen] = useState(true);
  const [orders, setOrders] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);
  const [refreshingExpenses, setRefreshingExpenses] = useState(false);
  const [toast, setToast] = useState(null);

  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAmount, setEditAmount] = useState('');

  const [editingCustomer, setEditingCustomer] = useState(null);
  const [editCustomerName, setEditCustomerName] = useState('');
  const [editCustomerPhone, setEditCustomerPhone] = useState('');
  const [savingCustomer, setSavingCustomer] = useState(false);

  const prevPendingCountRef = useRef(null);

  const notify = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  useEffect(() => {
    try {
      const savedToken = localStorage.getItem('zamc_token');
      if (savedToken && typeof setAuthToken === 'function') {
        setAuthToken(savedToken);
      }
    } catch (_e) {}
  }, []);

  const refreshExpensesList = async (showFeedback = false) => {
    setRefreshingExpenses(true);
    try {
      const expenseData = await fetchExpenses();
      setExpenses(deduplicateById(Array.isArray(expenseData) ? expenseData : []));
      if (showFeedback) {
        notify(
          'success',
          lang === 'sw' ? 'Orodha ya matumizi imesasishwa.' : 'Expenses list refreshed.'
        );
      }
    } catch (err) {
      if (showFeedback) {
        notify('danger', `Refresh failed: ${err.message}`);
      }
    } finally {
      setRefreshingExpenses(false);
    }
  };

  useEffect(() => {
    if (!user) return;

    async function loadData() {
      setLoading(true);
      try {
        const ordersData = await fetchOrders();
        setOrders(Array.isArray(ordersData) ? ordersData : []);

        const expenseData = await fetchExpenses();
        setExpenses(deduplicateById(Array.isArray(expenseData) ? expenseData : []));

        if (user.role === 'admin') {
          const usersData = await fetchUsers();
          setUsers(Array.isArray(usersData) ? usersData : []);
        }
      } catch (e) {
        console.error('Data load error:', e);
      } finally {
        setLoading(false);
      }
    }
    loadData();

    const interval = setInterval(async () => {
      try {
        const ordersData = await fetchOrders();
        if (Array.isArray(ordersData)) setOrders(ordersData);
      } catch (_e) {}
    }, 15000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const pendingCount = orders.filter((o) => o.status === 'pending').length;

    if (prevPendingCountRef.current === null) {
      prevPendingCountRef.current = pendingCount;
      return;
    }

    if (pendingCount > prevPendingCountRef.current) {
      const diff = pendingCount - prevPendingCountRef.current;
      notify(
        'success',
        lang === 'sw'
          ? `🔔 Oda mpya ${diff} imeingia! Angalia "Inasubiri".`
          : `🔔 ${diff} new order${diff > 1 ? 's' : ''} received! Check "Pending".`
      );
    }

    prevPendingCountRef.current = pendingCount;
  }, [orders, user, lang]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loggingIn) return;
    setLoginError('');
    setLoggingIn(true);
    try {
      const data = await login(loginPhone, loginPassword);
      setUser(data.user);

      localStorage.setItem('zamc_user', JSON.stringify(data.user));
      if (data?.token) {
        localStorage.setItem('zamc_token', data.token);
        if (typeof setAuthToken === 'function') setAuthToken(data.token);
      }

      if (data.user.role === 'admin') setActiveTab('admin-home');
      else setActiveTab('pos');
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = (e) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setUser(null);
    setShowPassword(false);
    setGuestView('order');
    localStorage.removeItem('zamc_user');
    localStorage.removeItem('zamc_token');
    if (typeof setAuthToken === 'function') setAuthToken(null);
  };

  const handleAddOrder = async (data) => {
    try {
      const payload = { ...data };
      if (!payload.staffName) payload.staffName = user.name;
      const created = await createOrder(payload);
      setOrders((prev) => [created, ...prev]);
      return true;
    } catch (e) {
      notify('danger', `Could not save: ${e.message}`);
      return false;
    }
  };

  const handleUpdateOrder = async (id, patch) => {
    try {
      const updated = await patchOrder(id, patch);
      setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)));
      notify('success', lang === 'sw' ? `Oda #${id} imesasishwa.` : `Order #${id} updated.`);
    } catch (e) {
      notify('danger', `Update failed: ${e.message}`);
      throw e;
    }
  };

  const handleDeleteOrder = async (id) => {
    try {
      await deleteOrder(id);
      setOrders((prev) => prev.filter((o) => o.id !== id));
      notify('success', lang === 'sw' ? `Oda #${id} imefutwa.` : `Order #${id} deleted.`);
    } catch (e) {
      notify('danger', `Delete failed: ${e.message}`);
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (savingExpense) return;

    const formEl = e.currentTarget;
    const title = formEl.title.value.trim();
    const amount = Number(formEl.amount.value);
    if (!title || Number.isNaN(amount) || amount < 0) return;

    setSavingExpense(true);
    try {
      const newExpense = await addExpense({ title, amount, recorded_by: user.name });
      setExpenses((prev) => deduplicateById([newExpense, ...prev]));
      formEl.reset();
      notify('success', lang === 'sw' ? 'Matumizi yamehifadhiwa.' : 'Expense recorded successfully');
    } catch (err) {
      notify('danger', `Failed to add expense: ${err.message}`);
    } finally {
      setSavingExpense(false);
    }
  };

  const startEditExpense = (ex) => {
    setEditingExpenseId(ex.id);
    setEditTitle(ex.title || '');
    setEditAmount(String(ex.amount ?? ''));
  };

  const cancelEditExpense = () => {
    setEditingExpenseId(null);
    setEditTitle('');
    setEditAmount('');
  };

  const handleSaveEditExpense = async (e) => {
    e.preventDefault();
    if (!editingExpenseId || savingExpense) return;

    const trimmedTitle = editTitle.trim();
    const numericAmount = Number(editAmount);
    if (!trimmedTitle || Number.isNaN(numericAmount) || numericAmount < 0) {
      notify(
        'danger',
        lang === 'sw'
          ? 'Weka jina halali na kiasi kisicho hasi.'
          : 'Enter a valid title and non-negative amount.'
      );
      return;
    }

    const patchPayload = { title: trimmedTitle, amount: numericAmount };

    setSavingExpense(true);
    try {
      let updatedItem = null;
      if (typeof patchExpense === 'function') {
        updatedItem = await patchExpense(editingExpenseId, patchPayload);
      }

      setExpenses((prev) =>
        deduplicateById(
          prev.map((item) =>
            item.id === editingExpenseId
              ? updatedItem && typeof updatedItem === 'object'
                ? { ...item, ...updatedItem }
                : { ...item, ...patchPayload }
              : item
          )
        )
      );

      cancelEditExpense();
      notify('success', lang === 'sw' ? 'Matumizi yamesahihishwa.' : 'Expense updated successfully.');
    } catch (err) {
      notify('danger', `Update failed: ${err.message}`);
    } finally {
      setSavingExpense(false);
    }
  };

  const handleDeleteExpense = async (ex) => {
    const confirmText =
      lang === 'sw'
        ? `Una uhakika unataka kufuta matumizi "${ex.title}" (TZS ${Number(ex.amount).toLocaleString()})?`
        : `Are you sure you want to delete expense "${ex.title}" (TZS ${Number(ex.amount).toLocaleString()})?`;

    if (!window.confirm(confirmText)) return;

    try {
      if (typeof deleteExpense === 'function') {
        await deleteExpense(ex.id);
      }
      setExpenses((prev) => prev.filter((item) => item.id !== ex.id));
      if (editingExpenseId === ex.id) cancelEditExpense();
      notify('success', lang === 'sw' ? 'Matumizi yamefutwa.' : 'Expense deleted.');
    } catch (err) {
      notify('danger', `Delete failed: ${err.message}`);
    }
  };

  const handleCreateUser = async (formData) => {
    try {
      const newUser = await createUser(formData);
      setUsers([...users, newUser]);
      notify('success', 'User account created successfully');
    } catch (err) {
      notify('danger', `Failed to create: ${err.message}`);
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this staff member?')) return;
    try {
      await deleteUser(id);
      setUsers(users.filter((u) => u.id !== id));
      notify('success', 'Staff deleted');
    } catch (err) {
      notify('danger', err.message);
    }
  };

  const handleResetPassword = async (id) => {
    const newPassword = window.prompt('Enter new password:');
    if (!newPassword) return;
    try {
      await resetUserPassword(id, newPassword);
      notify('success', 'Password updated');
    } catch (err) {
      notify('danger', err.message);
    }
  };

  const handleToggleStatus = async (id, currentStatus) => {
    try {
      const updated = await updateUserStatus(id, !currentStatus);
      setUsers(users.map((u) => (u.id === id ? updated : u)));
      notify('success', `User ${!currentStatus ? 'activated' : 'deactivated'}`);
    } catch (err) {
      notify('danger', err.message);
    }
  };

  const handleEditCustomerClick = (customer) => {
    setEditingCustomer(customer);
    setEditCustomerName(customer.name);
    setEditCustomerPhone(customer.phone);
  };

  const handleSaveCustomerEdit = async (e) => {
    e.preventDefault();
    if (!editingCustomer || savingCustomer) return;

    setSavingCustomer(true);
    try {
      await updateCustomer(editingCustomer.id, {
        name: editCustomerName,
        phone: editCustomerPhone,
      });

      const ordersData = await fetchOrders();
      setOrders(Array.isArray(ordersData) ? ordersData : []);

      notify('success', lang === 'sw' ? 'Mteja amesahihishwa.' : 'Customer updated successfully.');
      setEditingCustomer(null);
    } catch (err) {
      notify('danger', `Update failed: ${err.message}`);
    } finally {
      setSavingCustomer(false);
    }
  };

  const handleDeleteCustomer = async (customer) => {
    const confirmText =
      lang === 'sw'
        ? `Una uhakika unataka kufuta mteja "${customer.name}"?`
        : `Are you sure you want to delete customer "${customer.name}"?`;

    if (!window.confirm(confirmText)) return;

    try {
      await deleteCustomer(customer.id);

      const ordersData = await fetchOrders();
      setOrders(Array.isArray(ordersData) ? ordersData : []);

      notify('success', lang === 'sw' ? 'Mteja amefutwa.' : 'Customer deleted.');
    } catch (err) {
      notify('danger', `Delete failed: ${err.message}`);
    }
  };

  // ---------------------------------------------------------------------------
  // PUBLIC (NO LOGIN) — guest customer page + optional staff login
  // ---------------------------------------------------------------------------
  if (!user) {
    const watermark = (
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          opacity: 0.35,
          backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(`
            <svg xmlns='http://www.w3.org/2000/svg' width='400' height='400' viewBox='0 0 400 400'>
              <defs>
                <pattern id='p' width='200' height='200' patternUnits='userSpaceOnUse'>
                  <circle cx='30' cy='30' r='18' fill='none' stroke='%230ea5e9' stroke-width='1.5' opacity='0.5'/>
                  <circle cx='30' cy='30' r='8' fill='none' stroke='%230ea5e9' stroke-width='1.5' opacity='0.4'/>
                  <circle cx='160' cy='90' r='22' fill='none' stroke='%2306b6d4' stroke-width='1.5' opacity='0.45'/>
                  <circle cx='100' cy='170' r='14' fill='none' stroke='%230ea5e9' stroke-width='1.5' opacity='0.35'/>
                  <path d='M140 30 l4 8 l8 4 l-8 4 l-4 8 l-4 -8 l-8 -4 l8 -4 z' fill='%2338bdf8' opacity='0.35'/>
                  <path d='M40 140 l3 6 l6 3 l-6 3 l-3 6 l-3 -6 l-6 -3 l6 -3 z' fill='%2306b6d4' opacity='0.35'/>
                  <path d='M170 160 l3 6 l6 3 l-6 3 l-3 6 l-3 -6 l-6 -3 l6 -3 z' fill='%2338bdf8' opacity='0.3'/>
                </pattern>
              </defs>
              <rect width='400' height='400' fill='url(%23p)'/>
            </svg>
          `)}")`,
        }}
      />
    );

    const pageBgStyle = {
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 40%, #ecfeff 100%)',
      position: 'relative',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
    };

    if (guestView === 'staff-login') {
      return (
        <div
          className="d-flex align-items-center justify-content-center p-3"
          style={pageBgStyle}
        >
          {watermark}
          <div
            className="bg-white rounded-4 p-4 w-100"
            style={{
              maxWidth: '420px',
              position: 'relative',
              zIndex: 1,
              boxShadow: '0 8px 32px rgba(2,132,199,0.12)',
            }}
          >
            <div className="d-flex justify-content-between align-items-center mb-3 gap-2">
              <span className="fw-bold" style={{ color: '#0284c7', fontSize: '0.95rem' }}>
                Zamc Cleaners — Staff
              </span>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary fw-bold flex-shrink-0"
                onClick={() => setLang(lang === 'sw' ? 'en' : 'sw')}
              >
                {t.languageToggle}
              </button>
            </div>

            <div className="text-center mb-4">
              <h2 className="fw-bold mb-1" style={{ fontSize: 'clamp(1.25rem, 4vw, 1.5rem)' }}>
                {t.loginTitle}
              </h2>
              <p className="text-muted small mb-0">{t.loginSubtitle}</p>
            </div>

            {loginError && <div className="alert alert-danger py-2 small">{loginError}</div>}

            <form onSubmit={handleLogin}>
              <div className="form-group">
                <label className="form-label-custom">{t.phoneLabel}</label>
                <input
                  type="text"
                  className="form-control-custom"
                  value={loginPhone}
                  onChange={(e) => setLoginPhone(e.target.value)}
                  placeholder="0000000000"
                  autoComplete="tel"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label-custom">{t.passwordLabel}</label>
                <div className="position-relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="form-control-custom pe-5"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-link text-muted text-decoration-none position-absolute top-50 end-0 translate-middle-y px-2"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn-primary-custom mt-3" disabled={loggingIn}>
                {loggingIn ? (lang === 'sw' ? 'Inaingia…' : 'Signing in…') : t.loginBtn}
              </button>
            </form>

            {/* Contact line */}
            <div
              className="text-center mt-3 pt-3 border-top"
              style={{ fontSize: '0.8rem' }}
            >
              <span className="text-muted">
                {lang === 'sw' ? 'Unahitaji msaada? Piga ' : 'Need help? Call '}
              </span>
              <a
                href={`tel:${CONTACT_PHONE_RAW}`}
                className="fw-semibold text-decoration-none"
                style={{ color: '#0284c7' }}
              >
                {CONTACT_PHONE}
              </a>
            </div>

            <button
              type="button"
              className="btn btn-link w-100 mt-2 text-decoration-none"
              onClick={() => {
                setGuestView('order');
                setLoginError('');
              }}
            >
              {lang === 'sw' ? '← Rudi kwenye Oda' : '← Back to order page'}
            </button>
          </div>
        </div>
      );
    }

    // Default public page: guest customer orders (no login)
    return (
      <div style={pageBgStyle}>
        {watermark}

        <header
          className="bg-white border-bottom px-3 px-md-4 py-2 d-flex justify-content-between align-items-center flex-wrap gap-2"
          style={{
            position: 'relative',
            zIndex: 1,
            boxShadow: '0 2px 8px rgba(14,165,233,0.08)',
          }}
        >
          <div className="d-flex align-items-center gap-2">
            <span
              className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
              style={{
                width: '36px',
                height: '36px',
                backgroundColor: '#e0f2fe',
                color: '#0284c7',
              }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
              </svg>
            </span>
            <div>
              <div
                className="fw-bold"
                style={{ color: '#0284c7', fontSize: 'clamp(1rem, 4vw, 1.25rem)', lineHeight: 1.1 }}
              >
                Zamc Dry Cleaners
              </div>
              <div
                className="text-muted d-none d-sm-block"
                style={{ fontSize: '0.72rem', marginTop: '-2px' }}
              >
                {lang === 'sw' ? 'Usafi wa Kitaalamu' : 'Professional Cleaning'}
              </div>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary fw-bold"
              onClick={() => setLang(lang === 'sw' ? 'en' : 'sw')}
            >
              {t.languageToggle}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-primary fw-bold text-nowrap"
              onClick={() => setGuestView('staff-login')}
            >
              {lang === 'sw' ? 'Ingia' : 'Staff Login'}
            </button>
          </div>
        </header>

        <main
          className="container-fluid px-3 px-md-4 py-3 py-md-4"
          style={{ maxWidth: '1200px', position: 'relative', zIndex: 1, flex: '1 0 auto' }}
        >
          <CustomerPortal
            onCreateOrder={createOrder}
            fetchOrdersByPhone={fetchOrdersByPhone}
            notify={notify}
            lang={lang}
          />
        </main>

        <footer
          className="py-3 px-3 border-top"
          style={{
            position: 'relative',
            zIndex: 1,
            backgroundColor: 'rgba(255,255,255,0.6)',
            backdropFilter: 'blur(6px)',
            color: '#475569',
            fontSize: '0.82rem',
          }}
        >
          <div
            className="d-flex flex-wrap justify-content-center align-items-center gap-2 gap-md-3 text-center"
            style={{ maxWidth: '1200px', margin: '0 auto' }}
          >
            <a
              href={`tel:${CONTACT_PHONE_RAW}`}
              className="d-inline-flex align-items-center gap-1 text-decoration-none fw-semibold"
              style={{ color: '#0284c7' }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              {CONTACT_PHONE}
            </a>
            <span className="text-muted d-none d-sm-inline">•</span>
            <span className="text-muted">{CONTACT_ADDRESS}</span>
            <span className="text-muted d-none d-sm-inline">•</span>
            <span className="text-muted">
              © {new Date().getFullYear()} Zamc Dry Cleaners
            </span>
          </div>
        </footer>

        {toast && (
          <div
            className="toast show position-fixed bottom-0 end-0 m-3 m-md-4 shadow-lg border-0"
            style={{ zIndex: 2000, borderRadius: '0.5rem', maxWidth: 'calc(100vw - 1.5rem)' }}
          >
            <div
              className={`toast-header text-white border-0 bg-${toast.type}`}
              style={{ borderTopLeftRadius: '0.5rem', borderTopRightRadius: '0.5rem' }}
            >
              <strong className="me-auto">{toast.type === 'danger' ? 'Error' : 'Success'}</strong>
              <button className="btn-close btn-close-white" onClick={() => setToast(null)} />
            </div>
            <div className="toast-body fw-medium">{toast.text}</div>
          </div>
        )}
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // LOGGED-IN: staff & admin (unchanged)
  // ---------------------------------------------------------------------------
  const isAdmin = user.role === 'admin';
  const pendingCount = orders.filter((o) => o.status === 'pending').length;

  const normalizedUserName = String(user.name || '').trim().toLowerCase();
  const visibleExpenses = isAdmin
    ? expenses
    : expenses.filter(
        (ex) => String(ex.recorded_by || '').trim().toLowerCase() === normalizedUserName
      );

  const selectTab = (tabName) => {
    setActiveTab(tabName);
    setMobileMenuOpen(false);
  };

  const uniqueCustomers = Array.from(new Set(orders.map((o) => o.phone))).map((phone) => {
    const customerOrders = orders.filter((o) => o.phone === phone);
    const latestOrder = customerOrders[0];
    const totalSpent = customerOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    return {
      id: latestOrder.customerId,
      phone,
      name: latestOrder.customerName,
      orderCount: customerOrders.length,
      totalSpent,
    };
  });

  const filteredCustomers = uniqueCustomers.filter((c) => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q);
  });

  return (
    <div className="app-layout">
      <div className={`sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275 1.275L21 12l-5.813-1.912a2 2 0 0 1 1.275-1.275L12 3Z" />
          </svg>
          Zamc Cleaners
        </div>

        <div className="sidebar-nav">
          {isAdmin && (
            <a
              href="#"
              className={`nav-item-custom ${activeTab === 'admin-home' ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                selectTab('admin-home');
              }}
            >
              {t.dashboard}
            </a>
          )}

          <a
            href="#"
            className={`nav-item-custom ${activeTab === 'pos' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              selectTab('pos');
            }}
          >
            {isAdmin ? t.pos : t.staffDashboard}
            {pendingCount > 0 && (
              <span className="badge bg-danger ms-2" style={{ fontSize: '0.65rem' }}>
                {pendingCount}
              </span>
            )}
          </a>

          <a
            href="#"
            className={`nav-item-custom ${activeTab === 'customers' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              selectTab('customers');
            }}
          >
            {t.customers}
          </a>

          <a
            href="#"
            className={`nav-item-custom ${activeTab === 'expenses' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              selectTab('expenses');
              refreshExpensesList(false);
            }}
          >
            {t.expenses}
          </a>

          {isAdmin && (
            <a
              href="#"
              className={`nav-item-custom ${activeTab === 'users' ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                selectTab('users');
              }}
            >
              {t.manageUsers}
            </a>
          )}

          <a href="#" className="nav-item-custom" onClick={handleLogout} style={{ marginTop: 'auto' }}>
            {t.logout}
          </a>
        </div>
      </div>

      <div
        className={`mobile-sidebar-backdrop ${mobileMenuOpen ? 'show' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      <div className="main-content">
        <header className="top-header">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary d-md-none fw-bold"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle Menu"
            >
              ☰
            </button>
            <h1 className="h5 mb-0 fw-bold text-capitalize text-truncate">
              {activeTab === 'pos' && !isAdmin
                ? t.staffDashboard
                : activeTab === 'expenses'
                ? t.expenses
                : activeTab === 'customers'
                ? t.customers
                : activeTab === 'users'
                ? t.manageUsers
                : activeTab.replace('-', ' ')}
            </h1>
          </div>

          <div className="d-flex align-items-center gap-2 gap-sm-3 flex-shrink-0">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary fw-bold"
              onClick={() => setLang(lang === 'sw' ? 'en' : 'sw')}
            >
              {t.languageToggle}
            </button>

            <div className="text-end d-none d-sm-block">
              <div className="fw-bold text-dark" style={{ fontSize: '0.875rem' }}>
                {user.name}
              </div>
              <div className="text-muted text-capitalize" style={{ fontSize: '0.75rem' }}>
                {user.role}
              </div>
            </div>
            <div
              className={`text-white rounded-circle d-flex align-items-center justify-content-center fw-bold ${
                isAdmin ? 'bg-danger' : 'bg-primary'
              }`}
              style={{ width: '38px', height: '38px' }}
            >
              {user.name.charAt(0)}
            </div>
          </div>
        </header>

        <main className="content-area">
          {activeTab === 'admin-home' && isAdmin && (
            <AdminDashboard
              orders={orders}
              expenses={expenses}
              lang={lang}
              isAdmin={isAdmin}
              onUpdateOrder={handleUpdateOrder}
              onDeleteOrder={handleDeleteOrder}
            />
          )}

          {activeTab === 'pos' && isAdmin && <StatsBar orders={orders} lang={lang} />}

          {activeTab === 'pos' && !isAdmin && (
            <StaffDashboard orders={orders} user={user} lang={lang} />
          )}

          {activeTab === 'pos' && (
            <div className="row g-4 mt-0">
              <div className="col-xl-5">
                <NewOrderForm onAdd={handleAddOrder} notify={notify} lang={lang} orders={orders} />
              </div>
              <div className="col-xl-7">
                {loading ? (
                  <div className="custom-card text-center py-5 text-muted">{t.loading}</div>
                ) : (
                  <OrdersTable
                    orders={orders}
                    onUpdate={handleUpdateOrder}
                    onDelete={handleDeleteOrder}
                    notify={notify}
                    lang={lang}
                    isAdmin={isAdmin}
                  />
                )}
              </div>
            </div>
          )}

          {activeTab === 'customers' && (
            <div className="custom-card">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <h4 className="fw-bold mb-0">{t.customers}</h4>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setIsDirectoryOpen(!isDirectoryOpen)}
                >
                  {isDirectoryOpen
                    ? lang === 'sw'
                      ? 'Ficha Jedwali ▲'
                      : 'Hide Table ▲'
                    : lang === 'sw'
                    ? 'Onyesha Jedwali ▼'
                    : 'Show Table ▼'}
                </button>
              </div>

              {isDirectoryOpen && (
                <div className="mb-3">
                  <input
                    type="text"
                    className="form-control-custom"
                    placeholder={
                      lang === 'sw' ? 'Tafuta jina au namba ya simu...' : 'Search name or phone...'
                    }
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                  />
                </div>
              )}

              {isDirectoryOpen && (
                <div className="table-responsive mt-4 pt-3 border-top">
                  <table className="table-custom">
                    <thead>
                      <tr>
                        <th>{lang === 'sw' ? 'Jina la Mteja' : 'Customer Name'}</th>
                        <th>{lang === 'sw' ? 'Namba ya Simu' : 'Phone Number'}</th>
                        <th>{lang === 'sw' ? 'Jumla ya Oda' : 'Total Orders'}</th>
                        <th>{lang === 'sw' ? 'Jumla Aliyolipa' : 'Total Spent'}</th>
                        <th className="text-end">{lang === 'sw' ? 'Vitendo' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCustomers.map((c) => (
                        <tr key={c.phone}>
                          <td className="fw-bold">{c.name}</td>
                          <td>{c.phone}</td>
                          <td>{c.orderCount}</td>
                          <td className="fw-bold">TZS {c.totalSpent.toLocaleString()}</td>
                          <td className="text-end">
                            <div className="d-inline-flex gap-1">
                              <button
                                className="btn btn-sm btn-outline-primary py-0 px-2"
                                title={lang === 'sw' ? 'Hariri' : 'Edit'}
                                onClick={() => handleEditCustomerClick(c)}
                              >
                                ✏️
                              </button>
                              <button
                                className="btn btn-sm btn-outline-danger py-0 px-2"
                                title={lang === 'sw' ? 'Futa' : 'Delete'}
                                onClick={() => handleDeleteCustomer(c)}
                              >
                                🗑️
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredCustomers.length === 0 && (
                        <tr>
                          <td colSpan="5" className="text-center py-4 text-muted">
                            {lang === 'sw' ? 'Hakuna wateja waliopatikana.' : 'No customers found.'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'expenses' && (
            <div className="row g-4">
              <div className="col-md-4">
                <div className="custom-card">
                  <h4 className="fw-bold mb-4">
                    {editingExpenseId
                      ? lang === 'sw'
                        ? 'Hariri Matumizi'
                        : 'Edit Expense'
                      : lang === 'sw'
                      ? 'Weka Matumizi'
                      : 'Record Expense'}
                  </h4>

                  {editingExpenseId ? (
                    <form onSubmit={handleSaveEditExpense}>
                      <div className="form-group">
                        <label className="form-label-custom">
                          {lang === 'sw' ? 'Jina la Matumizi' : 'Expense Title'}
                        </label>
                        <input
                          type="text"
                          className="form-control-custom"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label-custom">
                          {lang === 'sw' ? 'Kiasi (TZS)' : 'Amount (TZS)'}
                        </label>
                        <input
                          type="number"
                          min="0"
                          className="form-control-custom"
                          value={editAmount}
                          onChange={(e) => setEditAmount(e.target.value)}
                          required
                        />
                      </div>
                      <div className="d-flex gap-2 mt-2">
                        <button type="submit" className="btn-primary-custom" disabled={savingExpense}>
                          {savingExpense
                            ? lang === 'sw'
                              ? 'Inahifadhi…'
                              : 'Saving…'
                            : lang === 'sw'
                            ? 'Hifadhi Mabadiliko'
                            : 'Save Changes'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          disabled={savingExpense}
                          onClick={cancelEditExpense}
                        >
                          {lang === 'sw' ? 'Ghairi' : 'Cancel'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <form onSubmit={handleAddExpense}>
                      <div className="form-group">
                        <label className="form-label-custom">
                          {lang === 'sw' ? 'Jina la Matumizi' : 'Expense Title'}
                        </label>
                        <input
                          name="title"
                          type="text"
                          className="form-control-custom"
                          placeholder={
                            lang === 'sw' ? 'Mfano: Sabuni, Umeme' : 'e.g. Soap, Electricity'
                          }
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label-custom">
                          {lang === 'sw' ? 'Kiasi (TZS)' : 'Amount (TZS)'}
                        </label>
                        <input
                          name="amount"
                          type="number"
                          min="0"
                          className="form-control-custom"
                          required
                        />
                      </div>
                      <button type="submit" className="btn-primary-custom mt-2" disabled={savingExpense}>
                        {savingExpense
                          ? lang === 'sw'
                            ? 'Inahifadhi…'
                            : 'Saving…'
                          : lang === 'sw'
                          ? 'Hifadhi Matumizi'
                          : 'Save Expense'}
                      </button>
                    </form>
                  )}
                </div>
              </div>

              <div className="col-md-8">
                <div className="custom-card">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div
                      className="d-flex align-items-center gap-3"
                      style={{ cursor: 'pointer' }}
                      onClick={() => setIsExpensesOpen(!isExpensesOpen)}
                    >
                      <h4 className="fw-bold mb-0">
                        {isAdmin
                          ? lang === 'sw'
                            ? 'Historia ya Matumizi'
                            : 'Expense History'
                          : lang === 'sw'
                          ? 'Matumizi Yangu'
                          : 'My Recorded Expenses'}
                      </h4>
                      <span className="badge bg-light text-dark border">
                        {visibleExpenses.length}
                      </span>
                    </div>

                    <div className="d-flex align-items-center gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        disabled={refreshingExpenses}
                        onClick={() => refreshExpensesList(true)}
                      >
                        {refreshingExpenses
                          ? lang === 'sw'
                            ? 'Inasasisha…'
                            : 'Refreshing…'
                          : lang === 'sw'
                          ? '🔄 Sasisha'
                          : '🔄 Refresh'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => setIsExpensesOpen(!isExpensesOpen)}
                      >
                        {isExpensesOpen
                          ? lang === 'sw'
                            ? 'Ficha Jedwali ▲'
                            : 'Hide Table ▲'
                          : lang === 'sw'
                          ? 'Onyesha Jedwali ▼'
                          : 'Show Table ▼'}
                      </button>
                    </div>
                  </div>

                  {isExpensesOpen && (
                    <div className="table-responsive mt-4 pt-3 border-top">
                      <table className="table-custom mb-0">
                        <thead>
                          <tr>
                            <th>{lang === 'sw' ? 'Tarehe' : 'Date'}</th>
                            <th>{lang === 'sw' ? 'Jina' : 'Title'}</th>
                            <th>{lang === 'sw' ? 'Aliyeweka' : 'Recorded By'}</th>
                            <th className="text-end">{lang === 'sw' ? 'Kiasi' : 'Amount'}</th>
                            {isAdmin && (
                              <th className="text-end">{lang === 'sw' ? 'Hatua' : 'Action'}</th>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {visibleExpenses.map((ex) => (
                            <tr key={ex.id}>
                              <td>{new Date(ex.created_at).toLocaleDateString()}</td>
                              <td className="fw-bold">{ex.title}</td>
                              <td>{ex.recorded_by}</td>
                              <td className="text-end text-danger fw-bold">
                                - TZS {Number(ex.amount).toLocaleString()}
                              </td>
                              {isAdmin && (
                                <td className="text-end">
                                  <div className="d-inline-flex gap-1">
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-primary py-0 px-2"
                                      title={lang === 'sw' ? 'Hariri' : 'Edit'}
                                      onClick={() => startEditExpense(ex)}
                                    >
                                      ✏️
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-danger py-0 px-2"
                                      title={lang === 'sw' ? 'Futa' : 'Delete'}
                                      onClick={() => handleDeleteExpense(ex)}
                                    >
                                      🗑️
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}
                          {visibleExpenses.length === 0 && (
                            <tr>
                              <td colSpan={isAdmin ? '5' : '4'} className="text-center py-4 text-muted">
                                {lang === 'sw'
                                  ? 'Hakuna matumizi yaliyowekwa bado.'
                                  : 'No expenses recorded yet.'}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'users' && isAdmin && (
            <ManageUsers
              users={users}
              onCreate={handleCreateUser}
              onDelete={handleDeleteUser}
              onReset={handleResetPassword}
              onToggle={handleToggleStatus}
              lang={lang}
            />
          )}
        </main>
      </div>

      {editingCustomer && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.45)', zIndex: 3000, overflowY: 'auto' }}
        >
          <div className="bg-white rounded-3 shadow-lg p-4 w-100 my-auto" style={{ maxWidth: '400px' }}>
            <h5 className="fw-bold mb-3">
              {lang === 'sw' ? 'Hariri Mteja' : 'Edit Customer'}
            </h5>
            <form onSubmit={handleSaveCustomerEdit}>
              <div className="mb-3">
                <label className="form-label small fw-semibold">
                  {lang === 'sw' ? 'Jina Kamili' : 'Full Name'}
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={editCustomerName}
                  onChange={(e) => setEditCustomerName(e.target.value)}
                  required
                />
              </div>
              <div className="mb-4">
                <label className="form-label small fw-semibold">
                  {lang === 'sw' ? 'Namba ya Simu' : 'Phone Number'}
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={editCustomerPhone}
                  onChange={(e) => setEditCustomerPhone(e.target.value)}
                  required
                />
              </div>
              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setEditingCustomer(null)}
                  disabled={savingCustomer}
                >
                  {lang === 'sw' ? 'Ghairi' : 'Cancel'}
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingCustomer}>
                  {savingCustomer
                    ? lang === 'sw'
                      ? 'Inahifadhi…'
                      : 'Saving…'
                    : lang === 'sw'
                    ? 'Hifadhi'
                    : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div
          className="toast show position-fixed bottom-0 end-0 m-3 m-md-4 shadow-lg border-0"
          style={{ zIndex: 2000, borderRadius: '0.5rem', maxWidth: 'calc(100vw - 1.5rem)' }}
        >
          <div
            className={`toast-header text-white border-0 bg-${toast.type}`}
            style={{ borderTopLeftRadius: '0.5rem', borderTopRightRadius: '0.5rem' }}
          >
            <strong className="me-auto">{toast.type === 'danger' ? 'Error' : 'Success'}</strong>
            <button className="btn-close btn-close-white" onClick={() => setToast(null)} />
          </div>
          <div className="toast-body fw-medium">{toast.text}</div>
        </div>
      )}
    </div>
  );
}