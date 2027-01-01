import { useState, useMemo, useEffect } from 'react';
import { PRICE_LIST } from '../data/pricing';

const normalizePhone = (raw = '') => {
  const digits = String(raw).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('255') && digits.length >= 12) return digits.slice(-9);
  if (digits.startsWith('0') && digits.length >= 10) return digits.slice(-9);
  return digits.length > 9 ? digits.slice(-9) : digits;
};

const HOUSEHOLD_IDS = new Set([
  'blanket_kubwa', 'blanket_dogo', 'comforter_duvet', 'towel', 'pazia',
  'baby_shawl', 'viatu_pair', 'bag_mkoba', 'seat_cover', 'midoli',
  'mito', 'chandarua_net', 'bedsheet', 'doormat_small', 'carpet',
  'sleeping_bag', 'tent', 'sofa_set',
]);

const isHousehold = (id) => HOUSEHOLD_IDS.has(id);
const isClothes = (id) => id !== 'custom' && !HOUSEHOLD_IDS.has(id);

export default function NewOrderForm({ onAdd, notify, lang, orders = [] }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [autofilledName, setAutofilledName] = useState('');
  const [rows, setRows] = useState([]);

  // MULTI-SELECT STATE
  const [selectedIds, setSelectedIds] = useState([]);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerCategory, setPickerCategory] = useState('clothes');

  const [paymentStatus, setPaymentStatus] = useState('unpaid');
  const [depositAmount, setDepositAmount] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pendingPayload, setPendingPayload] = useState(null);
  const [createdOrder, setCreatedOrder] = useState(null);

  const texts = {
    sw: {
      title: 'Unda Oda Mpya',
      subtitle: 'Jaza taarifa za mteja na ongeza vitu kadhaa kwa oda moja',
      customerName: 'Jina la Mteja',
      phoneNumber: 'Namba ya Simu',
      returningBadge: 'Mteja wa zamani',
      garments: 'Mavazi / Nguo',
      pickItem: 'Chagua Nguo / Vitu (unaweza kuchagua vingi)',
      searchItems: 'Tafuta kitu...',
      pickPlaceholder: '-- Bonyeza kuchagua vitu --',
      addSelected: '+ Ongeza Kwenye Oda',
      qtyLabel: 'Idadi',
      priceLabel: 'Bei (TZS)',
      lineSubtotal: 'Jumla ndogo',
      addItem: '+ Ongeza Kitu Custom',
      paymentStatusLabel: 'Hali ya Malipo',
      payUnpaid: 'Hajalipa',
      payUnpaidSub: 'Lipa baadaye',
      payDeposit: 'Nusu / Deposit',
      payDepositSub: 'Malipo ya awali',
      payPaid: 'Amelipa Yote',
      payPaidSub: 'Imekamilika',
      halfPreset: '50% ya Jumla',
      depositInputLabel: 'Kiasi Kilicholipwa Sasa (TZS)',
      amountPaidLabel: 'Kilicholipwa',
      balanceRemaining: 'Baki (Deni)',
      totalDue: 'Jumla Inayotakiwa',
      completeOrder: 'Kamilisha Oda',
      processing: 'Inachakata…',
      placeholderName: 'Mfano: Juma Mwinyi',
      placeholderPhone: '+255 712 345 678',
      placeholderCustom: 'Andika jina la nguo (Mfano: Kanzu, Suti...)',
      errName: 'Jina la mteja linahitajika.',
      errPhone: 'Namba ya simu inahitajika.',
      errItems: 'Ongeza angalau nguo moja.',
      errDeposit: 'Weka kiasi halali cha malipo ya awali (zaidi ya 0 na chini ya jumla).',
      successMsg: (customer) => `Oda imeundwa kwa ajili ya ${customer}`,
      previewTitle: 'Hakiki Oda Kabla ya Kuhifadhi',
      previewSub: 'Thibitisha taarifa za mteja na malipo kabla ya kuhifadhi na kutuma SMS',
      cancelBtn: 'Rudi Kuhariri',
      confirmSaveBtn: 'Thibitisha na Hifadhi',
      successTitle: 'Oda Imehifadhiwa!',
      successSub: 'Oda imehifadhiwa kikamilifu.',
      printNowBtn: '🖨️ Chapisha Risiti',
      newOrderBtn: 'Anza Oda Mpya',
      emptyRows: 'Bado hujachagua kitu. Bonyeza "Chagua Vitu" hapo juu.',
      noSearchResults: 'Hakuna kitu kinacholingana na utafutaji wako.',
      selectedCount: (n) => `Vitu ${n} vimechaguliwa`,
      close: 'Funga',
      categoryClothes: 'Nguo',
      categoryHousehold: 'Vitu vya Nyumbani',
      categoryCustom: 'Custom',
    },
    en: {
      title: 'Create New Order',
      subtitle: 'Enter customer details and add multiple items to one order',
      customerName: 'Customer Name',
      phoneNumber: 'Phone Number',
      returningBadge: 'Returning customer',
      garments: 'Garments',
      pickItem: 'Select Garments / Items (multiple allowed)',
      searchItems: 'Search item...',
      pickPlaceholder: '-- Click to select items --',
      addSelected: '+ Add to Order',
      qtyLabel: 'Qty',
      priceLabel: 'Price (TZS)',
      lineSubtotal: 'Subtotal',
      addItem: '+ Add Custom Item',
      paymentStatusLabel: 'Payment Status',
      payUnpaid: 'Unpaid',
      payUnpaidSub: 'Pay on pickup',
      payDeposit: 'Deposit',
      payDepositSub: 'Partial payment',
      payPaid: 'Paid in Full',
      payPaidSub: 'Settled now',
      halfPreset: '50% of Total',
      depositInputLabel: 'Amount Paid Now (TZS)',
      amountPaidLabel: 'Paid Now',
      balanceRemaining: 'Balance Due',
      totalDue: 'Total Due',
      completeOrder: 'Complete Order',
      processing: 'Processing…',
      placeholderName: 'e.g. Juma Mwinyi',
      placeholderPhone: '+255 712 345 678',
      placeholderCustom: 'Type garment name (e.g. Kanzu, Suit...)',
      errName: 'Customer name is required.',
      errPhone: 'Phone number is required.',
      errItems: 'Add at least one garment.',
      errDeposit: 'Enter a valid deposit greater than 0 and less than total.',
      successMsg: (customer) => `Order created for ${customer}`,
      previewTitle: 'Confirm Order Before Saving',
      previewSub: 'Review customer details, items, and payment before saving & sending SMS',
      cancelBtn: 'Back to Edit',
      confirmSaveBtn: 'Confirm & Save Order',
      successTitle: 'Order Saved!',
      successSub: 'Order has been saved successfully.',
      printNowBtn: '🖨️ Print Receipt Now',
      newOrderBtn: 'Start New Order',
      emptyRows: 'No items selected yet. Click "Select Items" above.',
      noSearchResults: 'No items match your search.',
      selectedCount: (n) => `${n} item${n > 1 ? 's' : ''} selected`,
      close: 'Close',
      categoryClothes: 'Clothes',
      categoryHousehold: 'Household',
      categoryCustom: 'Custom',
    },
  };

  const t = texts[lang] || texts.en;

  const customerLookup = useMemo(() => {
    const map = new Map();
    for (const o of orders) {
      const key = normalizePhone(o.phone);
      if (key && o.customerName && !map.has(key)) {
        map.set(key, o.customerName.trim());
      }
    }
    return map;
  }, [orders]);

  const handlePhoneChange = (nextPhone) => {
    setPhone(nextPhone);
    if (error) setError('');

    const key = normalizePhone(nextPhone);
    const matchedName = key.length >= 7 ? customerLookup.get(key) : null;

    if (matchedName) {
      if (!name.trim() || name.trim() === autofilledName) {
        setName(matchedName);
      }
      setAutofilledName(matchedName);
    } else if (autofilledName && name.trim() === autofilledName) {
      setAutofilledName('');
    }
  };

  const total = rows.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.price) || 0), 0);
  const numericDeposit = Number(depositAmount) || 0;
  const amountPaid =
    paymentStatus === 'paid' ? total : paymentStatus === 'deposit' ? numericDeposit : 0;
  const balanceDue = Math.max(0, total - amountPaid);

  useEffect(() => {
    if (paymentStatus === 'deposit') {
      if (total > 1) setDepositAmount(String(Math.floor(total / 2)));
      else setDepositAmount('');
    }
  }, [total, paymentStatus]);

  const patchRow = (key, patch) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const removeRow = (key) =>
    setRows((rs) => rs.filter((r) => r.key !== key));

  // --- MULTI-SELECT ---
  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAddSelected = () => {
    if (selectedIds.length === 0) return;
    setError('');

    setRows((prev) => {
      let nextRows = [...prev];

      for (const id of selectedIds) {
        if (id === 'custom') {
          nextRows.push({
            key: crypto.randomUUID(),
            garmentId: 'custom',
            customName: '',
            qty: 1,
            price: 0,
          });
          continue;
        }

        const g = PRICE_LIST.find((p) => p.id === id);
        if (!g) continue;

        const existing = nextRows.find((r) => r.garmentId === g.id);
        if (existing) {
          nextRows = nextRows.map((r) =>
            r.key === existing.key ? { ...r, qty: Number(r.qty) + 1 } : r
          );
        } else {
          nextRows.push({
            key: crypto.randomUUID(),
            garmentId: g.id,
            customName: '',
            qty: 1,
            price: g.price,
          });
        }
      }

      return nextRows;
    });

    setSelectedIds([]);
    setIsPickerOpen(false);
  };

  const handleSelectPayment = (key) => {
    setPaymentStatus(key);
    if (key === 'deposit') {
      if (total > 1) setDepositAmount(String(Math.floor(total / 2)));
    } else {
      setDepositAmount('');
    }
  };

  const applyHalfDeposit = () => {
    if (total <= 1) return;
    setPaymentStatus('deposit');
    setDepositAmount(String(Math.floor(total / 2)));
  };

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return setError(t.errName);
    if (!phone.trim()) return setError(t.errPhone);

    const items = rows
      .filter((r) => r.qty > 0)
      .map((r) => {
        const g = PRICE_LIST.find((p) => p.id === r.garmentId);
        const finalName =
          r.garmentId === 'custom'
            ? r.customName.trim() || 'Custom Item'
            : g?.name || 'Custom Item';

        return {
          garmentId: r.garmentId,
          name: finalName,
          qty: Number(r.qty),
          price: Number(r.price),
        };
      });

    if (items.length === 0) return setError(t.errItems);

    if (paymentStatus === 'deposit' && (numericDeposit <= 0 || numericDeposit >= total)) {
      return setError(t.errDeposit);
    }

    setError('');
    setPendingPayload({
      customerName: name.trim(),
      phone: phone.trim(),
      items,
      paymentStatus,
      amountPaid,
      total,
      balanceDue,
    });
  };

  const handleConfirmSave = async () => {
    if (!pendingPayload || saving) return;
    setSaving(true);
    setError('');
    try {
      const ok = await onAdd({
        customerName: pendingPayload.customerName,
        phone: pendingPayload.phone,
        items: pendingPayload.items,
        paymentStatus: pendingPayload.paymentStatus,
        amountPaid: pendingPayload.amountPaid,
        status: 'confirmed',
      });
      if (ok) {
        setCreatedOrder({ ...pendingPayload, id: 'PENDING' });
        setPendingPayload(null);
        notify('success', t.successMsg(pendingPayload.customerName));
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePrintCreated = () => {
    if (!createdOrder) return;
    const balance = createdOrder.balanceDue;
    const itemsHtml = createdOrder.items
      .map((i) => `<tr><td>${i.qty}x ${i.name}</td><td style="text-align:right;">TZS ${(i.qty * i.price).toLocaleString()}</td></tr>`)
      .join('');

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Receipt</title>
          <style>
            body { font-family: monospace; width: 300px; margin: 0 auto; padding: 20px; }
            .header { text-align: center; margin-bottom: 20px; }
            .header h1 { margin: 0; font-size: 20px; }
            .header p { margin: 5px 0; font-size: 12px; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 15px; }
            th, td { padding: 5px 0; border-bottom: 1px dashed #ccc; text-align: left; }
            .totals { font-size: 14px; font-weight: bold; text-align: right; margin-top: 10px; }
            .footer { text-align: center; font-size: 10px; margin-top: 30px; border-top: 1px dashed #ccc; padding-top: 10px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>ZAMC DRY CLEANERS</h1>
            <p>Mabatini Street, Mbeya Mjini, Tanzania</p>
            <p>Tel: +255 625 837 593</p>
            <hr style="border: 1px dashed #000;" />
          </div>
          <div style="font-size: 12px; margin-bottom: 15px;">
            <div><strong>Date:</strong> ${new Date().toLocaleString()}</div>
            <div><strong>Customer:</strong> ${createdOrder.customerName}</div>
            <div><strong>Phone:</strong> ${createdOrder.phone}</div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th style="text-align:right;">Price</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>
          <div class="totals">
            <div>Total: TZS ${Number(createdOrder.total).toLocaleString()}</div>
            <div>Paid: TZS ${Number(createdOrder.amountPaid).toLocaleString()}</div>
            <div>Balance: TZS ${Number(balance).toLocaleString()}</div>
          </div>
          <div class="footer">
            <p><strong>NB: LIPIA 50% KABLA YA HUDUMA, 50% BAADA YA HUDUMA (AU LIPA YOTE KWA PAMOJA)</strong></p>
            <p>Thank you for choosing Zamc Dry Cleaners!</p>
            <p>Goods not collected within 30 days will be sold.</p>
          </div>
          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleStartNew = () => {
    setCreatedOrder(null);
    setName('');
    setPhone('');
    setAutofilledName('');
    setRows([]);
    setPaymentStatus('unpaid');
    setDepositAmount('');
    setSelectedIds([]);
    setIsPickerOpen(false);
    setPickerSearch('');
    setPickerCategory('clothes');
    setError('');
  };

  const paymentOptions = [
    {
      key: 'unpaid',
      title: t.payUnpaid,
      sub: t.payUnpaidSub,
      activeStyle: {
        borderColor: '#dc3545',
        backgroundColor: 'rgba(220, 53, 69, 0.12)',
        color: '#b02a37',
      },
    },
    {
      key: 'deposit',
      title: t.payDeposit,
      sub: t.payDepositSub,
      activeStyle: {
        borderColor: '#e0a800',
        backgroundColor: 'rgba(255, 193, 7, 0.18)',
        color: '#664d03',
      },
    },
    {
      key: 'paid',
      title: t.payPaid,
      sub: t.payPaidSub,
      activeStyle: {
        borderColor: '#198754',
        backgroundColor: 'rgba(25, 135, 84, 0.12)',
        color: '#146c43',
      },
    },
  ];

  const inputStyle = { paddingTop: '0.5rem', paddingBottom: '0.5rem', fontSize: '0.92rem' };

  if (createdOrder) {
    return (
      <div className="custom-card h-100 p-4 d-flex flex-column align-items-center justify-content-center text-center">
        <div className="bg-success bg-opacity-10 text-success rounded-circle d-flex align-items-center justify-content-center mb-3" style={{ width: '80px', height: '80px' }}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
        </div>
        <h3 className="fw-bold mb-2">{t.successTitle}</h3>
        <p className="text-muted mb-4">{t.successSub}</p>

        <div className="d-flex flex-column gap-2 w-100" style={{ maxWidth: '300px' }}>
          <button className="btn btn-primary fw-bold py-2" onClick={handlePrintCreated}>
            {t.printNowBtn}
          </button>
          <button className="btn btn-outline-secondary fw-bold py-2" onClick={handleStartNew}>
            {t.newOrderBtn}
          </button>
        </div>
      </div>
    );
  }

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

  return (
    <>
      <div
        className="custom-card h-100 p-3 p-md-4"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.78)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          borderColor: 'rgba(255, 255, 255, 0.7)',
        }}
      >
        <div className="mb-3 pb-2 border-bottom">
          <h3 className="h5 fw-bold mb-1">{t.title}</h3>
          <p className="text-muted small mb-0">{t.subtitle}</p>
        </div>

        <form onSubmit={submit}>
          <div className="row g-2 g-md-3 mb-3">
            <div className="col-12 col-sm-6">
              <label className="form-label-custom mb-1">{t.phoneNumber}</label>
              <input
                className="form-control-custom w-100"
                style={{ ...inputStyle, backgroundColor: 'rgba(255, 255, 255, 0.92)' }}
                value={phone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder={t.placeholderPhone}
              />
            </div>

            <div className="col-12 col-sm-6">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <label className="form-label-custom mb-0">{t.customerName}</label>
                {autofilledName && name.trim() === autofilledName && (
                  <span
                    className="badge bg-primary bg-opacity-10 text-primary border border-primary-subtle"
                    style={{ fontSize: '0.68rem' }}
                  >
                    ✓ {t.returningBadge}
                  </span>
                )}
              </div>
              <input
                className="form-control-custom w-100"
                style={{ ...inputStyle, backgroundColor: 'rgba(255, 255, 255, 0.92)' }}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder={t.placeholderName}
              />
            </div>
          </div>

          <div className="mb-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <label className="form-label-custom mb-0">{t.garments}</label>
              <span className="text-muted small">
                {rows.length} {rows.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {/* Multi-select picker */}
            <div className="mb-2">
              <div className="d-flex gap-2 mb-2">
                <button
                  type="button"
                  className="form-control-custom flex-grow-1 fw-semibold text-start d-flex justify-content-between align-items-center"
                  style={{ ...inputStyle, backgroundColor: 'rgba(255, 255, 255, 0.92)' }}
                  onClick={() => setIsPickerOpen((prev) => !prev)}
                >
                  <span className="text-truncate">
                    {selectedIds.length > 0
                      ? t.selectedCount(selectedIds.length)
                      : t.pickPlaceholder}
                  </span>
                  <span>{isPickerOpen ? '▲' : '▼'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary fw-semibold text-nowrap"
                  style={{ borderRadius: '0.5rem' }}
                  onClick={handleAddSelected}
                  disabled={selectedIds.length === 0}
                >
                  {t.addSelected}
                </button>
              </div>

              {isPickerOpen && (
                <div
                  className="border rounded-3 shadow-sm overflow-hidden"
                  style={{ backgroundColor: '#fff', borderColor: '#e9ecef' }}
                >
                  <div className="p-3 border-bottom" style={{ backgroundColor: '#f8f9fa' }}>
                    <div className="position-relative mb-2">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        style={{ paddingLeft: '10px', borderRadius: '0.5rem' }}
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
                                <span className="fw-semibold">{t.addItem}</span>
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

            {rows.length === 0 && (
              <div
                className="text-center text-muted small py-4 rounded-3 border"
                style={{ backgroundColor: 'rgba(248, 249, 250, 0.72)' }}
              >
                {t.emptyRows}
              </div>
            )}

            {rows.map((r) => {
              const lineTotal = (Number(r.qty) || 0) * (Number(r.price) || 0);
              const garment = PRICE_LIST.find((p) => p.id === r.garmentId);
              return (
                <div
                  key={r.key}
                  className="mb-2 p-2 p-md-3 rounded-3 border"
                  style={{
                    backgroundColor: 'rgba(248, 249, 250, 0.72)',
                    borderColor: 'rgba(222, 226, 230, 0.85)',
                  }}
                >
                  {r.garmentId === 'custom' ? (
                    <div className="mb-2">
                      <input
                        type="text"
                        autoFocus
                        className="form-control-custom w-100 fw-semibold border-primary"
                        style={{ ...inputStyle, backgroundColor: 'rgba(255, 255, 255, 0.95)' }}
                        placeholder={t.placeholderCustom}
                        value={r.customName}
                        onChange={(e) => patchRow(r.key, { customName: e.target.value })}
                      />
                    </div>
                  ) : (
                    <div className="fw-bold mb-2">{garment?.name || 'Item'}</div>
                  )}

                  <div className="d-flex gap-2 align-items-center">
                    <div style={{ width: '72px' }}>
                      <input
                        type="number"
                        min="1"
                        aria-label={t.qtyLabel}
                        className="form-control-custom text-center fw-semibold"
                        style={{ ...inputStyle, backgroundColor: 'rgba(255, 255, 255, 0.92)' }}
                        value={r.qty}
                        onChange={(e) =>
                          patchRow(r.key, { qty: Math.max(1, Number(e.target.value) || 1) })
                        }
                      />
                    </div>

                    <div className="flex-grow-1" style={{ minWidth: '90px' }}>
                      <input
                        type="number"
                        min="0"
                        aria-label={t.priceLabel}
                        className="form-control-custom text-end fw-bold"
                        style={{ ...inputStyle, backgroundColor: 'rgba(255, 255, 255, 0.92)' }}
                        value={r.price || ''}
                        onChange={(e) => patchRow(r.key, { price: Number(e.target.value) || 0 })}
                        placeholder="0"
                      />
                    </div>

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => removeRow(r.key)}
                    >
                      ✕
                    </button>
                  </div>

                  <div className="d-flex justify-content-between align-items-center mt-2 pt-1 border-top border-light-subtle small text-muted">
                    <span>
                      {t.qtyLabel}: <strong className="text-dark">{r.qty}</strong> ×{' '}
                      <strong className="text-dark">TZS {(Number(r.price) || 0).toLocaleString()}</strong>
                    </span>
                    <span>
                      {t.lineSubtotal}: <strong className="text-dark">TZS {lineTotal.toLocaleString()}</strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className="mb-3 p-2 p-md-3 rounded-3 border"
            style={{
              backgroundColor: 'rgba(250, 251, 252, 0.72)',
              borderColor: 'rgba(222, 226, 230, 0.85)',
            }}
          >
            <div className="d-flex justify-content-between align-items-center mb-2">
              <label className="form-label-custom mb-0">{t.paymentStatusLabel}</label>
              {total > 1 && (
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
                  style={{ fontSize: '0.8rem' }}
                  onClick={applyHalfDeposit}
                >
                  {t.halfPreset}
                </button>
              )}
            </div>

            <div className="row g-2">
              {paymentOptions.map((opt) => {
                const isSelected = paymentStatus === opt.key;
                return (
                  <div className="col-4" key={opt.key}>
                    <button
                      type="button"
                      onClick={() => handleSelectPayment(opt.key)}
                      className="w-100 h-100 text-start px-2 py-2 rounded-3 border"
                      style={{
                        backgroundColor: isSelected
                          ? opt.activeStyle.backgroundColor
                          : 'rgba(255, 255, 255, 0.82)',
                        borderColor: isSelected ? opt.activeStyle.borderColor : '#dee2e6',
                        color: isSelected ? opt.activeStyle.color : '#212529',
                        borderWidth: isSelected ? '1.5px' : '1px',
                      }}
                    >
                      <div className="fw-bold lh-sm" style={{ fontSize: '0.84rem' }}>
                        {opt.title}
                      </div>
                      <div
                        className="mt-1"
                        style={{
                          fontSize: '0.72rem',
                          opacity: isSelected ? 0.95 : 0.65,
                          lineHeight: 1.2,
                        }}
                      >
                        {opt.sub}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>

            {paymentStatus === 'deposit' && (
              <div className="mt-2 pt-2 border-top">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label className="form-label-custom small mb-0">{t.depositInputLabel}</label>
                  <span className="small fw-bold text-danger">
                    {t.balanceRemaining}: TZS {balanceDue.toLocaleString()}
                  </span>
                </div>
                <input
                  type="number"
                  min="1"
                  max={Math.max(1, total - 1)}
                  className="form-control-custom w-100 fw-bold"
                  style={{ ...inputStyle, backgroundColor: 'rgba(255, 255, 255, 0.92)' }}
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder="e.g. 5000"
                />
              </div>
            )}
          </div>

          {error && (
            <div className="alert alert-danger py-2 px-3 small border-0 mb-2">{error}</div>
          )}

          <div
            className="text-white px-3 py-2 rounded-3"
            style={{ backgroundColor: 'rgba(24, 28, 32, 0.92)', backdropFilter: 'blur(6px)' }}
          >
            <div className="d-flex justify-content-between align-items-center gap-2">
              <div>
                <span
                  className="text-light opacity-75 small fw-bold d-block text-uppercase"
                  style={{ letterSpacing: '0.04em' }}
                >
                  {t.totalDue}
                </span>
                <span className="fs-4 fw-bold lh-1">TZS {total.toLocaleString()}</span>
              </div>

              <button
                className="btn btn-success px-3 py-2 fw-bold text-nowrap"
                style={{ borderRadius: '0.5rem' }}
                type="submit"
                disabled={saving}
              >
                {saving ? t.processing : t.completeOrder}
              </button>
            </div>

            {total > 0 && (
              <div className="d-flex justify-content-between align-items-center mt-2 pt-2 border-top border-secondary border-opacity-25 small">
                <span className="text-success fw-semibold">
                  {t.amountPaidLabel}: TZS {amountPaid.toLocaleString()}
                </span>
                <span
                  className={balanceDue > 0 ? 'text-warning fw-semibold' : 'text-light opacity-75'}
                >
                  {t.balanceRemaining}: TZS {balanceDue.toLocaleString()}
                </span>
              </div>
            )}
          </div>
        </form>
      </div>

      {pendingPayload && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)', zIndex: 1060 }}
          onClick={() => !saving && setPendingPayload(null)}
        >
          <div
            className="bg-white rounded-3 shadow-lg p-4 w-100 border"
            style={{ maxWidth: '460px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pb-2 mb-3 border-bottom">
              <h5 className="fw-bold mb-1">{t.previewTitle}</h5>
              <p className="text-muted small mb-0">{t.previewSub}</p>
            </div>

            <div className="mb-3 small">
              <div className="d-flex justify-content-between py-1">
                <span className="text-muted">{t.customerName}:</span>
                <strong className="text-dark">{pendingPayload.customerName}</strong>
              </div>
              <div className="d-flex justify-content-between py-1">
                <span className="text-muted">{t.phoneNumber}:</span>
                <strong className="text-dark">{pendingPayload.phone}</strong>
              </div>
            </div>

            <div
              className="p-2 rounded-3 border mb-3"
              style={{ backgroundColor: '#f8f9fa', maxHeight: '180px', overflowY: 'auto' }}
            >
              {pendingPayload.items.map((item, idx) => (
                <div
                  key={`${item.name}-${idx}`}
                  className="d-flex justify-content-between align-items-center small py-1 border-bottom border-light-subtle"
                >
                  <div>
                    <strong className="text-dark">{item.name}</strong>{' '}
                    <span className="text-muted">× {item.qty}</span>
                  </div>
                  <strong className="text-dark">
                    TZS {(Number(item.qty) * Number(item.price)).toLocaleString()}
                  </strong>
                </div>
              ))}
            </div>

            <div className="p-3 rounded-3 bg-light border mb-3 small">
              <div className="d-flex justify-content-between py-1">
                <span className="fw-bold">{t.totalDue}:</span>
                <strong className="fs-6 text-dark">
                  TZS {pendingPayload.total.toLocaleString()}
                </strong>
              </div>
              <div className="d-flex justify-content-between py-1">
                <span className="text-success fw-semibold">{t.amountPaidLabel}:</span>
                <strong className="text-success">
                  TZS {pendingPayload.amountPaid.toLocaleString()}
                </strong>
              </div>
              <div className="d-flex justify-content-between py-1">
                <span className="text-danger fw-semibold">{t.balanceRemaining}:</span>
                <strong className="text-danger">
                  TZS {pendingPayload.balanceDue.toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary fw-semibold"
                disabled={saving}
                onClick={() => setPendingPayload(null)}
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                className="btn btn-success fw-bold px-3"
                disabled={saving}
                onClick={handleConfirmSave}
              >
                {saving ? t.processing : t.confirmSaveBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}