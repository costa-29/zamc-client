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
  register,
  setAuthToken,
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

  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [authMode, setAuthMode] = useState('login');
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState('');
  const [registerSuccess, setRegisterSuccess] = useState('');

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

  // Track pending order count for new-order notifications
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

    // Auto-poll for new orders every 15 seconds (staff & admin only)
    if (user.role !== 'customer') {
      const interval = setInterval(async () => {
        try {
          const ordersData = await fetchOrders();
          if (Array.isArray(ordersData)) setOrders(ordersData);
        } catch (_e) {
          // silent failure on poll
        }
      }, 15000);
      return () => clearInterval(interval);
    }
  }, [user]);

  // Notify when pending orders increase
  useEffect(() => {
    if (!user || user.role === 'customer') return;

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

  const handleRegister = async (e) => {
    e.preventDefault();
    if (registering) return;
    setRegisterError('');
    setRegisterSuccess('');

    if (!regName.trim())
      return setRegisterError(lang === 'sw' ? 'Jina kamili linahitajika.' : 'Full name is required.');
    if (!regPhone.trim())
      return setRegisterError(lang === 'sw' ? 'Namba ya simu inahitajika.' : 'Phone number is required.');
    if (regPassword.length < 4)
      return setRegisterError(
        lang === 'sw'
          ? 'Neno la siri liwe na angalau herufi 4.'
          : 'Password must be at least 4 characters.'
      );
    if (regPassword !== regConfirm)
      return setRegisterError(lang === 'sw' ? 'Maneno ya siri hayalingani.' : 'Passwords do not match.');

    setRegistering(true);
    try {
      await register(regName.trim(), regPhone.trim(), regPassword);
      setRegisterSuccess(
        lang === 'sw' ? 'Akaunti imeundwa! Sasa unaweza kuingia.' : 'Account created! You can now login.'
      );
      setLoginPhone(regPhone.trim());
      setRegName('');
      setRegPhone('');
      setRegPassword('');
      setRegConfirm('');
      setTimeout(() => {
        setAuthMode('login');
        setRegisterSuccess('');
      }, 1500);
    } catch (err) {
      setRegisterError(
        err.message || (lang === 'sw' ? 'Usajili umeshindikana.' : 'Registration failed.')
      );
    } finally {
      setRegistering(false);
    }
  };

  const handleLogout = (e) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setUser(null);
    setShowPassword(false);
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

  if (!user) {
    return (
      <div className="login-screen">
        <div className="login-card">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <span className="fw-bold text-primary">Zamc Cleaners</span>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary fw-bold"
              onClick={() => setLang(lang === 'sw' ? 'en' : 'sw')}
            >
              {t.languageToggle}
            </button>
          </div>

          <div className="text-center mb-4">
            <h2 className="fw-bold mb-1">
              {authMode === 'login'
                ? t.loginTitle
                : lang === 'sw'
                ? 'Jisajili kama Mteja'
                : 'Customer Registration'}
            </h2>
            <p className="text-muted small mb-0">
              {authMode === 'login'
                ? t.loginSubtitle
                : lang === 'sw'
                ? 'Tumia namba ya simu kama jina la mtumiaji'
                : 'Use your phone number as username'}
            </p>
          </div>

          <div className="d-flex mb-3 border rounded overflow-hidden">
            <button
              type="button"
              className={`flex-fill py-2 fw-semibold border-0 ${
                authMode === 'login' ? 'bg-primary text-white' : 'bg-light text-dark'
              }`}
              onClick={() => {
                setAuthMode('login');
                setLoginError('');
                setRegisterError('');
                setRegisterSuccess('');
              }}
            >
              {lang === 'sw' ? 'Ingia' : 'Login'}
            </button>
            <button
              type="button"
              className={`flex-fill py-2 fw-semibold border-0 ${
                authMode === 'register' ? 'bg-primary text-white' : 'bg-light text-dark'
              }`}
              onClick={() => {
                setAuthMode('register');
                setLoginError('');
                setRegisterError('');
                setRegisterSuccess('');
              }}
            >
              {lang === 'sw' ? 'Jisajili' : 'Register'}
            </button>
          </div>

          {loginError && <div className="alert alert-danger py-2 small">{loginError}</div>}
          {registerError && <div className="alert alert-danger py-2 small">{registerError}</div>}
          {registerSuccess && <div className="alert alert-success py-2 small">{registerSuccess}</div>}

          {authMode === 'login' ? (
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
          ) : (
            <form onSubmit={handleRegister}>
              <div className="form-group">
                <label className="form-label-custom">
                  {lang === 'sw' ? 'Jina Kamili' : 'Full Name'}
                </label>
                <input
                  type="text"
                  className="form-control-custom"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder={lang === 'sw' ? 'Mfano: Juma Mwinyi' : 'e.g. Juma Mwinyi'}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label-custom">
                  {lang === 'sw' ? 'Namba ya Simu (Username)' : 'Phone Number (Username)'}
                </label>
                <input
                  type="tel"
                  className="form-control-custom"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+255 712 345 678"
                  autoComplete="tel"
                  required
                />
                <div className="form-text text-muted" style={{ fontSize: '0.78rem' }}>
                  {lang === 'sw'
                    ? 'Tumia namba ya simu inayoanza na +255 (mfano: +255 712 345 678)'
                    : 'Use a phone number starting with +255 (e.g. +255 712 345 678)'}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label-custom">{t.passwordLabel}</label>
                <div className="position-relative">
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    className="form-control-custom pe-5"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-link text-muted text-decoration-none position-absolute top-50 end-0 translate-middle-y px-2"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                  >
                    {showRegPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label-custom">
                  {lang === 'sw' ? 'Thibitisha Neno la Siri' : 'Confirm Password'}
                </label>
                <input
                  type={showRegPassword ? 'text' : 'password'}
                  className="form-control-custom"
                  value={regConfirm}
                  onChange={(e) => setRegConfirm(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                />
              </div>

              <button type="submit" className="btn-primary-custom mt-3" disabled={registering}>
                {registering
                  ? lang === 'sw'
                    ? 'Inasajili…'
                    : 'Registering…'
                  : lang === 'sw'
                  ? 'Jisajili'
                  : 'Register'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const isAdmin = user.role === 'admin';
  const isCustomer = user.role === 'customer';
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
            {isAdmin
              ? t.pos
              : isCustomer
              ? lang === 'sw'
                ? 'Oda Zangu'
                : 'My Orders'
              : t.staffDashboard}
            {!isCustomer && pendingCount > 0 && (
              <span className="badge bg-danger ms-2" style={{ fontSize: '0.65rem' }}>
                {pendingCount}
              </span>
            )}
          </a>

          {!isCustomer && (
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
          )}

          {!isCustomer && (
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
          )}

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
                ? isCustomer
                  ? lang === 'sw'
                    ? 'Oda Zangu'
                    : 'My Orders'
                  : t.staffDashboard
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

          {activeTab === 'pos' &&
            (isAdmin ? (
              <StatsBar orders={orders} lang={lang} />
            ) : isCustomer ? null : (
              <StaffDashboard orders={orders} user={user} lang={lang} />
            ))}

          {activeTab === 'pos' && isCustomer && (
            <CustomerPortal
              user={user}
              orders={orders}
              onCreateOrder={handleAddOrder}
              notify={notify}
              lang={lang}
            />
          )}

          {activeTab === 'pos' && !isCustomer && (
            <div className="row g-4">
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

          {activeTab === 'customers' && !isCustomer && (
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

          {activeTab === 'expenses' && !isCustomer && (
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
          className="toast show position-fixed bottom-0 end-0 m-4 shadow-lg border-0"
          style={{ zIndex: 2000, borderRadius: '0.5rem' }}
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