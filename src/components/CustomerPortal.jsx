import { useState, useEffect, useCallback, useRef } from 'react';
import { PRICE_LIST } from '../data/pricing';

const HOUSEHOLD_IDS = new Set([
  'blanket_kubwa', 'blanket_dogo', 'comforter_duvet', 'towel', 'pazia',
  'baby_shawl', 'viatu_pair', 'bag_mkoba', 'seat_cover', 'midoli',
  'mito', 'chandarua_net', 'bedsheet', 'doormat_small', 'carpet',
  'sleeping_bag', 'tent', 'sofa_set',
]);

const isHousehold = (id) => HOUSEHOLD_IDS.has(id);
const isClothes = (id) => id !== 'custom' && !HOUSEHOLD_IDS.has(id);

const normalizePhone = (raw = '') => {
  const digits = String(raw).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length < 9) return digits;
  if (digits.startsWith('0')) return '255' + digits.slice(1);
  if (!digits.startsWith('255')) return '255' + digits;
  return digits;
};

const isValidPhone = (raw) => normalizePhone(raw).length === 12;

const PHONE_STORAGE_KEY = 'zamc_customer_phone';
const NAME_STORAGE_KEY = 'zamc_customer_name';

export default function CustomerPortal({ onCreateOrder, fetchOrdersByPhone, notify, lang }) {
  const [name, setName] = useState(() => {
    try { return localStorage.getItem(NAME_STORAGE_KEY) || ''; } catch { return ''; }
  });
  const [phone, setPhone] = useState(() => {
    try { return localStorage.getItem(PHONE_STORAGE_KEY) || ''; } catch { return ''; }
  });
  const [items, setItems] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [myOrders, setMyOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [showMyOrders, setShowMyOrders] = useState(false);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerCategory, setPickerCategory] = useState('clothes'); // 'clothes' | 'household' | 'custom'
  const lookupTimer = useRef(null);
  const latestLookupPhone = useRef('');

  const texts = {
    sw: {
      title: 'Weka Oda Mpya',
      subtitle: 'Jaza taarifa zako na uchague vitu unavyotaka kusafisha',
      step1: '1. Taarifa za Mteja',
      step2: '2. Chagua Vitu',
      step3: '3. Hakiki na Tuma',
      customerName: 'Jina la Mteja',
      phoneNumber: 'Namba ya Simu',
      placeholderName: 'Mfano: Juma Mwinyi',
      placeholderPhone: '+255 712 345 678',
      pickItem: 'Chagua Nguo / Vitu',
      pickPlaceholder: 'Bonyeza kuchagua vitu...',
      addSelected: 'Ongeza Kwenye Oda',
      addCustom: 'Ongeza Kitu Kisicho Kwenye Orodha',
      yourItems: 'Vitu Vilivyochaguliwa',
      emptyItems: 'Bado hujachagua kitu. Bonyeza "Chagua Vitu" hapo juu.',
      qty: 'Idadi',
      price: 'Bei (TZS)',
      subtotal: 'Jumla ndogo',
      total: 'Jumla Inayotakiwa',
      halfNote: 'Lipa 50% sasa, 50% baada ya huduma',
      depositNow: 'Kiasi cha Kulipa Sasa (50%)',
      balanceLater: 'Kiasi cha Kulipa Baada ya Huduma',
      submit: 'Tuma Oda',
      processing: 'Inatuma…',
      successMsg: 'Oda yako imetumwa! Subiri uthibitisho kutoka dukani.',
      myOrders: 'Oda Zangu',
      noOrders: 'Bado hujaweka oda yoyote.',
      loadingOrders: 'Inapakia oda…',
      refresh: 'Sasisha',
      date: 'Tarehe',
      status: 'Hali ya Oda',
      totalCol: 'Jumla',
      errItems: 'Chagua angalau kitu kimoja.',
      errName: 'Jina la mteja linahitajika.',
      errPhone: 'Namba ya simu inahitajika.',
      errPhoneInvalid: 'Namba ya simu si sahihi (mfano: 0712345678).',
      customItem: 'Andika jina la kitu (Mfano: Kanzu, Suti...)',
      customPrice: 'Weka bei',
      remove: 'Ondoa',
      stPending: 'Inasubiri',
      stConfirmed: 'Imekubaliwa',
      stReady: 'Tayari',
      stCollected: 'Imechukuliwa',
      selectedCount: (n) => `${n} vimechaguliwa`,
      close: 'Funga',
      orderItems: 'Vitu vya Oda',
      paidNow: 'Kilicholipwa',
      balance: 'Baki',
      enterPhoneToView: 'Andika namba ya simu ili kuona oda zako.',
      searchItems: 'Tafuta kitu...',
      categoryClothes: 'Nguo',
      categoryHousehold: 'Vitu vya Nyumbani',
      categoryCustom: 'Custom',
      noSearchResults: 'Hakuna kitu kinacholingana.',
      viewDetails: 'Ona Maelezo',
      hideDetails: 'Ficha Maelezo',
    },
    en: {
      title: 'Place New Order',
      subtitle: 'Fill in your details and select the items you want cleaned',
      step1: '1. Customer Details',
      step2: '2. Select Items',
      step3: '3. Review & Submit',
      customerName: 'Customer Name',
      phoneNumber: 'Phone Number',
      placeholderName: 'e.g. Juma Mwinyi',
      placeholderPhone: '+255 712 345 678',
      pickItem: 'Select Garments / Items',
      pickPlaceholder: 'Click to select items...',
      addSelected: 'Add to Order',
      addCustom: 'Add Custom Item (not on list)',
      yourItems: 'Selected Items',
      emptyItems: 'No items selected yet. Click "Select Items" above.',
      qty: 'Qty',
      price: 'Price (TZS)',
      subtotal: 'Subtotal',
      total: 'Total Due',
      halfNote: 'Pay 50% now, 50% after service',
      depositNow: 'Pay Now (50%)',
      balanceLater: 'Pay After Service',
      submit: 'Submit Order',
      processing: 'Submitting…',
      successMsg: 'Your order has been submitted! Wait for confirmation from the shop.',
      myOrders: 'My Orders',
      noOrders: 'You have not placed any orders yet.',
      loadingOrders: 'Loading orders…',
      refresh: 'Refresh',
      date: 'Date',
      status: 'Order Status',
      totalCol: 'Total',
      errItems: 'Select at least one item.',
      errName: 'Customer name is required.',
      errPhone: 'Phone number is required.',
      errPhoneInvalid: 'Invalid phone number (e.g. 0712345678).',
      customItem: 'Enter item name (e.g. Kanzu, Suit...)',
      customPrice: 'Enter price',
      remove: 'Remove',
      stPending: 'Pending',
      stConfirmed: 'Confirmed',
      stReady: 'Ready',
      stCollected: 'Collected',
      selectedCount: (n) => `${n} selected`,
      close: 'Close',
      orderItems: 'Order Items',
      paidNow: 'Paid',
      balance: 'Balance',
      enterPhoneToView: 'Enter your phone number to see your orders.',
      searchItems: 'Search items...',
      categoryClothes: 'Clothes',
      categoryHousehold: 'Household',
      categoryCustom: 'Custom',
      noSearchResults: 'No items match your search.',
      viewDetails: 'View Details',
      hideDetails: 'Hide Details',
    },
  };

  const t = texts[lang] || texts.en;

  const total = items.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.price) || 0), 0);
  const halfNow = Math.floor(total / 2);
  const balanceLater = total - halfNow;

  const loadMyOrders = useCallback(async (rawPhone) => {
    if (typeof fetchOrdersByPhone !== 'function') {
      setMyOrders([]);
      return;
    }
    const key = normalizePhone(rawPhone);
    if (!isValidPhone(key)) {
      setMyOrders([]);
      return;
    }
    latestLookupPhone.current = key;
    setLoadingOrders(true);
    try {
      const list = await fetchOrdersByPhone(key);
      if (latestLookupPhone.current !== key) return;
      setMyOrders(Array.isArray(list) ? list : []);
    } catch {
      if (latestLookupPhone.current === key) setMyOrders([]);
    } finally {
      if (latestLookupPhone.current === key) setLoadingOrders(false);
    }
  }, [fetchOrdersByPhone]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePhoneChange = (next) => {
    setPhone(next);
    if (error) setError('');
    try {
      if (next) localStorage.setItem(PHONE_STORAGE_KEY, next);
      else localStorage.removeItem(PHONE_STORAGE_KEY);
    } catch { /* ignore */ }

    if (lookupTimer.current) clearTimeout(lookupTimer.current);
    lookupTimer.current = setTimeout(() => {
      if (showMyOrders && isValidPhone(next)) loadMyOrders(next);
      else setMyOrders([]);
    }, 500);
  };

  const handleNameChange = (next) => {
    setName(next);
    if (error) setError('');
    try {
      if (next) localStorage.setItem(NAME_STORAGE_KEY, next);
      else localStorage.removeItem(NAME_STORAGE_KEY);
    } catch { /* ignore */ }
  };

  const handleToggleMyOrders = () => {
    const next = !showMyOrders;
    setShowMyOrders(next);
    if (next && isValidPhone(phone)) loadMyOrders(phone);
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAddSelected = () => {
    if (selectedIds.length === 0) return;
    setError('');

    setItems((prev) => {
      let nextItems = [...prev];

      for (const id of selectedIds) {
        if (id === 'custom') {
          nextItems.push({
            key: crypto.randomUUID(),
            garmentId: 'custom',
            name: '',
            qty: 1,
            price: 0,
            isCustom: true,
          });
          continue;
        }

        const g = PRICE_LIST.find((p) => p.id === id);
        if (!g) continue;

        const existing = nextItems.find((i) => i.garmentId === g.id && !i.isCustom);
        if (existing) {
          nextItems = nextItems.map((i) =>
            i.key === existing.key ? { ...i, qty: Number(i.qty) + 1 } : i
          );
        } else {
          nextItems.push({
            key: crypto.randomUUID(),
            garmentId: g.id,
            name: g.name,
            qty: 1,
            price: g.price,
            isCustom: false,
          });
        }
      }

      return nextItems;
    });

    setSelectedIds([]);
    setIsPickerOpen(false);
  };

  const patchItem = (key, patch) =>
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  const removeItem = (key) =>
    setItems((prev) => prev.filter((i) => i.key !== key));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (saving) return;

    if (!phone.trim()) return setError(t.errPhone);
    if (!isValidPhone(phone)) return setError(t.errPhoneInvalid);
    if (!name.trim()) return setError(t.errName);

    const validItems = items
      .filter((i) => Number(i.qty) > 0)
      .map((i) => ({
        garmentId: i.garmentId,
        name: i.isCustom ? i.name.trim() || 'Custom Item' : i.name,
        qty: Number(i.qty),
        price: Number(i.price),
      }));

    if (validItems.length === 0) return setError(t.errItems);

    setSaving(true);
    try {
      await onCreateOrder({
        customerName: name.trim(),
        phone: phone.trim(),
        items: validItems,
        paymentStatus: 'unpaid',
        amountPaid: 0,
        status: 'pending',
        staffName: 'Customer Portal',
      });
      setItems([]);
      setSelectedIds([]);
      setSuccessMsg(t.successMsg);
      notify?.('success', t.successMsg);
      setTimeout(() => setSuccessMsg(''), 5000);

      if (showMyOrders) await loadMyOrders(phone);
    } catch (err) {
      setError(err.message || 'Failed to submit order');
    } finally {
      setSaving(false);
    }
  };

  const renderStatusBadge = (status) => {
    const map = {
      pending: { bg: '#fff3cd', color: '#856404', label: t.stPending },
      confirmed: { bg: '#cff4fc', color: '#055160', label: t.stConfirmed },
      ready: { bg: '#cfe2ff', color: '#084298', label: t.stReady },
      collected: { bg: '#d1e7dd', color: '#0f5132', label: t.stCollected },
    };
    const s = map[status] || { bg: '#e2e3e5', color: '#41464b', label: status || 'pending' };
    return (
      <span
        className="badge rounded-pill fw-semibold"
        style={{ backgroundColor: s.bg, color: s.color, fontSize: '0.72rem', padding: '0.35em 0.65em' }}
      >
        {s.label}
      </span>
    );
  };

  const toggleExpandOrder = (id) => {
    setExpandedOrderId((prev) => (prev === id ? null : id));
  };

  const clothesList = PRICE_LIST.filter((g) => isClothes(g.id));
  const householdList = PRICE_LIST.filter((g) => isHousehold(g.id));

  const filterList = (list) => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((g) => g.name.toLowerCase().includes(q));
  };

  const pickerLists = {
    clothes: filterList(clothesList),
    household: filterList(householdList),
    custom: ['custom'],
  };

  const currentPickerList = pickerLists[pickerCategory] || [];

  const inputStyle = {
    border: '1.5px solid #dee2e6',
    borderRadius: '0.5rem',
    padding: '0.6rem 0.8rem',
    fontSize: '0.92rem',
    transition: 'border-color 0.15s, box-shadow 0.15s',
  };

  return (
    <div className="row g-4">
      {/* LEFT: Form */}
      <div className="col-xl-7">
        <div
          className="custom-card p-4"
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '1rem',
            boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
            border: '1px solid rgba(0,0,0,0.04)',
          }}
        >
          <div className="mb-4">
            <h3 className="h4 fw-bold mb-1" style={{ color: '#1a1a2e' }}>
              {t.title}
            </h3>
            <p className="text-muted small mb-0">{t.subtitle}</p>
          </div>

          {successMsg && (
            <div className="alert alert-success border-0 rounded-3 py-2 small d-flex align-items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
              {successMsg}
            </div>
          )}
          {error && (
            <div className="alert alert-danger border-0 rounded-3 py-2 small d-flex align-items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
              {error}
            </div>
          )}

          <form onSubmit={submit}>
            {/* STEP 1: Customer info */}
            <div className="mb-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <span
                  className="d-flex align-items-center justify-content-center rounded-circle fw-bold"
                  style={{ width: '24px', height: '24px', backgroundColor: '#e7f1ff', color: '#0d6efd', fontSize: '0.75rem' }}
                >
                  1
                </span>
                <span className="fw-semibold text-dark" style={{ fontSize: '0.9rem' }}>
                  {t.step1}
                </span>
              </div>

              <div className="row g-3">
                <div className="col-12 col-sm-6">
                  <label className="form-label small fw-semibold text-muted mb-1">
                    {t.phoneNumber}
                  </label>
                  <div className="position-relative">
                    <span
                      className="position-absolute top-50 translate-middle-y text-muted"
                      style={{ left: '12px' }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                    </span>
                    <input
                      className="form-control w-100 fw-semibold"
                      style={{ ...inputStyle, paddingLeft: '36px' }}
                      value={phone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      placeholder={t.placeholderPhone}
                      inputMode="tel"
                    />
                  </div>
                </div>
                <div className="col-12 col-sm-6">
                  <label className="form-label small fw-semibold text-muted mb-1">
                    {t.customerName}
                  </label>
                  <div className="position-relative">
                    <span
                      className="position-absolute top-50 translate-middle-y text-muted"
                      style={{ left: '12px' }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                    </span>
                    <input
                      className="form-control w-100 fw-semibold"
                      style={{ ...inputStyle, paddingLeft: '36px' }}
                      value={name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder={t.placeholderName}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* STEP 2: Pick items */}
            <div className="mb-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <span
                  className="d-flex align-items-center justify-content-center rounded-circle fw-bold"
                  style={{ width: '24px', height: '24px', backgroundColor: '#e7f1ff', color: '#0d6efd', fontSize: '0.75rem' }}
                >
                  2
                </span>
                <span className="fw-semibold text-dark" style={{ fontSize: '0.9rem' }}>
                  {t.step2}
                </span>
              </div>

              <div className="d-flex gap-2 mb-2">
                <button
                  type="button"
                  className="form-control flex-grow-1 fw-semibold text-start d-flex justify-content-between align-items-center bg-white"
                  style={{ ...inputStyle, color: selectedIds.length ? '#1a1a2e' : '#6c757d' }}
                  onClick={() => setIsPickerOpen((prev) => !prev)}
                >
                  <span className="text-truncate">
                    {selectedIds.length > 0
                      ? t.selectedCount(selectedIds.length)
                      : t.pickPlaceholder}
                  </span>
                  <span className="text-muted">{isPickerOpen ? '▲' : '▼'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary fw-semibold text-nowrap px-3"
                  style={{ borderRadius: '0.5rem' }}
                  onClick={handleAddSelected}
                  disabled={selectedIds.length === 0}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="me-1"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                  {t.addSelected}
                </button>
              </div>

              {isPickerOpen && (
                <div
                  className="border rounded-3 shadow-sm overflow-hidden"
                  style={{ backgroundColor: '#fff', borderColor: '#e9ecef' }}
                >
                  {/* Search + category tabs */}
                  <div className="p-3 border-bottom" style={{ backgroundColor: '#f8f9fa' }}>
                    <div className="position-relative mb-2">
                      <span
                        className="position-absolute top-50 translate-middle-y text-muted"
                        style={{ left: '10px' }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
                      </span>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        style={{ paddingLeft: '32px', borderRadius: '0.5rem' }}
                        placeholder={t.searchItems}
                        value={pickerSearch}
                        onChange={(e) => setPickerSearch(e.target.value)}
                      />
                    </div>
                    <div className="d-flex gap-1">
                      {[
                        { key: 'clothes', label: t.categoryClothes },
                        { key: 'household', label: t.categoryHousehold },
                        { key: 'custom', label: t.categoryCustom },
                      ].map((cat) => (
                        <button
                          key={cat.key}
                          type="button"
                          className={`btn btn-sm flex-fill fw-semibold ${
                            pickerCategory === cat.key ? 'btn-primary' : 'btn-outline-secondary'
                          }`}
                          style={{ borderRadius: '0.4rem', fontSize: '0.78rem' }}
                          onClick={() => setPickerCategory(cat.key)}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Item list */}
                  <div style={{ maxHeight: '260px', overflowY: 'auto' }} className="p-2">
                    {currentPickerList.length === 0 ? (
                      <p className="text-muted small text-center py-3 mb-0">
                        {t.noSearchResults}
                      </p>
                    ) : (
                      currentPickerList.map((g) => {
                        if (g === 'custom') {
                          const checked = selectedIds.includes('custom');
                          return (
                            <label
                              key="custom"
                              className={`d-flex align-items-center justify-content-between p-2 rounded-2 mb-1 ${
                                checked ? 'bg-primary bg-opacity-10 border border-primary' : 'border border-transparent'
                              }`}
                              style={{ cursor: 'pointer', fontSize: '0.88rem' }}
                            >
                              <div className="d-flex align-items-center gap-2">
                                <input
                                  type="checkbox"
                                  className="form-check-input mt-0"
                                  checked={checked}
                                  onChange={() => toggleSelect('custom')}
                                />
                                <span className="fw-semibold">{t.addCustom}</span>
                              </div>
                            </label>
                          );
                        }
                        const checked = selectedIds.includes(g.id);
                        return (
                          <label
                            key={g.id}
                            className={`d-flex align-items-center justify-content-between p-2 rounded-2 mb-1 ${
                              checked ? 'bg-primary bg-opacity-10 border border-primary' : 'border border-transparent'
                            }`}
                            style={{ cursor: 'pointer', fontSize: '0.88rem' }}
                          >
                            <div className="d-flex align-items-center gap-2">
                              <input
                                type="checkbox"
                                className="form-check-input mt-0"
                                checked={checked}
                                onChange={() => toggleSelect(g.id)}
                              />
                              <span className="fw-semibold">{g.name}</span>
                            </div>
                            <span className="text-muted small text-nowrap">
                              TZS {g.price.toLocaleString()}
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>

                  <div className="p-2 border-top d-flex justify-content-between align-items-center" style={{ backgroundColor: '#f8f9fa' }}>
                    <span className="small text-muted fw-semibold">
                      {selectedIds.length > 0 ? t.selectedCount(selectedIds.length) : t.pickPlaceholder}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      style={{ borderRadius: '0.4rem' }}
                      onClick={() => setIsPickerOpen(false)}
                    >
                      {t.close}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* STEP 3: Review */}
            <div className="mb-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <span
                  className="d-flex align-items-center justify-content-center rounded-circle fw-bold"
                  style={{ width: '24px', height: '24px', backgroundColor: '#e7f1ff', color: '#0d6efd', fontSize: '0.75rem' }}
                >
                  3
                </span>
                <span className="fw-semibold text-dark" style={{ fontSize: '0.9rem' }}>
                  {t.step3}
                </span>
              </div>

              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small fw-semibold text-muted">{t.yourItems}</span>
                <span className="small text-muted">
                  {items.length} {items.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              {items.length === 0 ? (
                <div
                  className="text-center py-4 rounded-3 border"
                  style={{ backgroundColor: '#f8f9fa', borderColor: '#e9ecef' }}
                >
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#adb5bd" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>
                  <p className="text-muted small mb-0">{t.emptyItems}</p>
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {items.map((r) => {
                    const lineTotal = (Number(r.qty) || 0) * (Number(r.price) || 0);
                    return (
                      <div
                        key={r.key}
                        className="p-3 rounded-3 border"
                        style={{ backgroundColor: '#fff', borderColor: '#e9ecef' }}
                      >
                        {r.isCustom ? (
                          <input
                            type="text"
                            autoFocus
                            className="form-control form-control-sm fw-semibold mb-2"
                            style={{ borderRadius: '0.4rem' }}
                            placeholder={t.customItem}
                            value={r.name}
                            onChange={(e) => patchItem(r.key, { name: e.target.value })}
                          />
                        ) : (
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="fw-bold text-dark">{r.name}</span>
                            <span className="text-muted small">TZS {Number(r.price).toLocaleString()}</span>
                          </div>
                        )}

                        <div className="d-flex gap-2 align-items-center">
                          <div className="d-flex align-items-center border rounded-2" style={{ borderColor: '#dee2e6' }}>
                            <button
                              type="button"
                              className="btn btn-sm px-2 fw-bold text-dark"
                              onClick={() => patchItem(r.key, { qty: Math.max(1, Number(r.qty) - 1) })}
                            >
                              −
                            </button>
                            <input
                              type="number"
                              min="1"
                              className="border-0 text-center fw-semibold"
                              style={{ width: '40px', outline: 'none', fontSize: '0.9rem' }}
                              value={r.qty}
                              onChange={(e) =>
                                patchItem(r.key, { qty: Math.max(1, Number(e.target.value) || 1) })
                              }
                            />
                            <button
                              type="button"
                              className="btn btn-sm px-2 fw-bold text-dark"
                              onClick={() => patchItem(r.key, { qty: Number(r.qty) + 1 })}
                            >
                              +
                            </button>
                          </div>

                          {r.isCustom && (
                            <div className="flex-grow-1">
                              <input
                                type="number"
                                min="0"
                                className="form-control form-control-sm text-end fw-bold"
                                value={r.price || ''}
                                onChange={(e) =>
                                  patchItem(r.key, { price: Number(e.target.value) || 0 })
                                }
                                placeholder={t.customPrice}
                              />
                            </div>
                          )}

                          <div className="ms-auto d-flex align-items-center gap-2">
                            <span className="fw-bold text-dark small text-nowrap">
                              TZS {lineTotal.toLocaleString()}
                            </span>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger border-0 py-1 px-2"
                              onClick={() => removeItem(r.key)}
                              title={t.remove}
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Deposit info */}
            {total > 0 && (
              <div
                className="mb-3 p-3 rounded-3"
                style={{
                  background: 'linear-gradient(135deg, #fff9e6 0%, #fff3cd 100%)',
                  border: '1px solid #ffe69c',
                }}
              >
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="small fw-semibold text-dark">{t.depositNow}</span>
                  <strong className="text-success">TZS {halfNow.toLocaleString()}</strong>
                </div>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="small fw-semibold text-dark">{t.balanceLater}</span>
                  <strong className="text-danger">TZS {balanceLater.toLocaleString()}</strong>
                </div>
                <div className="small text-muted mt-2 d-flex align-items-center gap-1" style={{ fontSize: '0.75rem' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></svg>
                  {t.halfNote}
                </div>
              </div>
            )}

            {/* Submit bar */}
            <div
              className="p-3 rounded-3 text-white"
              style={{
                background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              }}
            >
              <div className="d-flex justify-content-between align-items-center gap-2">
                <div>
                  <span className="text-white opacity-75 small fw-semibold d-block text-uppercase" style={{ letterSpacing: '0.05em', fontSize: '0.7rem' }}>
                    {t.total}
                  </span>
                  <span className="fs-4 fw-bold lh-1">TZS {total.toLocaleString()}</span>
                </div>
                <button
                  type="submit"
                  className="btn btn-success px-4 py-2 fw-bold text-nowrap"
                  style={{ borderRadius: '0.5rem', boxShadow: '0 2px 8px rgba(25,135,84,0.35)' }}
                  disabled={saving || items.length === 0}
                >
                  {saving ? t.processing : t.submit}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* RIGHT: Order history */}
      <div className="col-xl-5">
        <div
          className="custom-card p-4"
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '1rem',
            boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
            border: '1px solid rgba(0,0,0,0.04)',
          }}
        >
          <button
            type="button"
            className="w-100 bg-transparent border-0 p-0 d-flex justify-content-between align-items-center text-start"
            onClick={handleToggleMyOrders}
            style={{ cursor: 'pointer' }}
          >
            <div className="d-flex align-items-center gap-2">
              <span
                className="d-flex align-items-center justify-content-center rounded-circle"
                style={{ width: '36px', height: '36px', backgroundColor: '#e7f1ff', color: '#0d6efd' }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
              </span>
              <h4 className="fw-bold mb-0" style={{ color: '#1a1a2e' }}>
                {t.myOrders}{' '}
                {showMyOrders && myOrders.length > 0 && (
                  <span
                    className="badge rounded-pill ms-1 fw-semibold"
                    style={{ backgroundColor: '#e7f1ff', color: '#0d6efd', fontSize: '0.7rem', verticalAlign: 'middle' }}
                  >
                    {myOrders.length}
                  </span>
                )}
              </h4>
            </div>
            <span className="text-muted" style={{ fontSize: '1rem' }}>
              {showMyOrders ? '▲' : '▼'}
            </span>
          </button>

          {showMyOrders && (
            <div className="mt-3">
              <div className="d-flex justify-content-end mb-2">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  style={{ borderRadius: '0.4rem' }}
                  onClick={() => loadMyOrders(phone)}
                  disabled={loadingOrders || !isValidPhone(phone)}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="me-1"><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></svg>
                  {t.refresh}
                </button>
              </div>

              {!isValidPhone(phone) ? (
                <div className="text-center py-4">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#adb5bd" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                  <p className="text-muted small mb-0">{t.enterPhoneToView}</p>
                </div>
              ) : loadingOrders ? (
                <p className="text-muted small mb-0 text-center py-4">{t.loadingOrders}</p>
              ) : myOrders.length === 0 ? (
                <div className="text-center py-4">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#adb5bd" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
                  <p className="text-muted small mb-0">{t.noOrders}</p>
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {myOrders.map((o) => {
                    const isExpanded = expandedOrderId === o.id;
                    const totalNum = Number(o.total) || 0;
                    const paidNum =
                      o.paymentStatus === 'paid'
                        ? totalNum
                        : Math.max(0, Number(o.amountPaid) || 0);
                    const balanceNum = Math.max(0, totalNum - paidNum);
                    const orderItems = Array.isArray(o.items) ? o.items : [];

                    return (
                      <div
                        key={o.id}
                        className="rounded-3 border overflow-hidden"
                        style={{ borderColor: '#e9ecef', backgroundColor: '#fff' }}
                      >
                        <button
                          type="button"
                          className="w-100 bg-transparent border-0 text-start px-3 py-2 d-flex justify-content-between align-items-center gap-2"
                          onClick={() => toggleExpandOrder(o.id)}
                          style={{ cursor: 'pointer' }}
                        >
                          <div className="d-flex align-items-center gap-2 flex-wrap">
                            <span className="fw-bold text-dark" style={{ fontSize: '0.88rem' }}>{o.id}</span>
                            {renderStatusBadge(o.status)}
                            <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                              {new Date(o.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="d-flex align-items-center gap-2">
                            <span className="fw-bold text-dark text-nowrap" style={{ fontSize: '0.88rem' }}>
                              TZS {totalNum.toLocaleString()}
                            </span>
                            <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                              {isExpanded ? '▲' : '▼'}
                            </span>
                          </div>
                        </button>

                        {isExpanded && (
                          <div className="px-3 pb-3 pt-2 border-top" style={{ borderColor: '#f1f3f5', backgroundColor: '#f8f9fa' }}>
                            <div className="small fw-semibold text-muted text-uppercase mb-2" style={{ fontSize: '0.7rem', letterSpacing: '0.05em' }}>
                              {t.orderItems}
                            </div>
                            {orderItems.length === 0 ? (
                              <p className="text-muted small mb-2">
                                {lang === 'sw' ? 'Hakuna vitu.' : 'No items.'}
                              </p>
                            ) : (
                              <ul className="list-unstyled mb-3 small">
                                {orderItems.map((it, idx) => (
                                  <li
                                    key={`${o.id}-${idx}`}
                                    className="d-flex justify-content-between py-1"
                                    style={{ borderBottom: '1px dashed #dee2e6' }}
                                  >
                                    <span>
                                      <strong>{it.qty}x</strong> {it.name}
                                    </span>
                                    <span className="text-muted">
                                      TZS {(Number(it.qty) * Number(it.price)).toLocaleString()}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}

                            <div className="d-flex justify-content-between small py-1">
                              <span className="text-muted">{t.totalCol}:</span>
                              <strong>TZS {totalNum.toLocaleString()}</strong>
                            </div>
                            <div className="d-flex justify-content-between small py-1">
                              <span className="text-success">{t.paidNow}:</span>
                              <strong className="text-success">
                                TZS {paidNum.toLocaleString()}
                              </strong>
                            </div>
                            <div className="d-flex justify-content-between small py-1">
                              <span className="text-danger">{t.balance}:</span>
                              <strong className={balanceNum > 0 ? 'text-danger' : 'text-success'}>
                                TZS {balanceNum.toLocaleString()}
                              </strong>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}