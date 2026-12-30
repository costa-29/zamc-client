import { useState, useMemo } from 'react';
import { PRICE_LIST } from '../data/pricing';

const HOUSEHOLD_IDS = new Set([
  'blanket_kubwa', 'blanket_dogo', 'comforter_duvet', 'towel', 'pazia',
  'baby_shawl', 'viatu_pair', 'bag_mkoba', 'seat_cover', 'midoli',
  'mito', 'chandarua_net', 'bedsheet', 'doormat_small', 'carpet',
  'sleeping_bag', 'tent', 'sofa_set',
]);

const isHousehold = (id) => HOUSEHOLD_IDS.has(id);
const isClothes = (id) => id !== 'custom' && !HOUSEHOLD_IDS.has(id);

export default function CustomerPortal({ user, orders = [], onCreateOrder, notify, lang }) {
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const texts = {
    sw: {
      title: 'Weka Oda Mpya',
      subtitle: 'Chagua vitu vyako kwenye orodha au ongeza kipya kwa mkono',
      pickItem: 'Chagua Nguo / Kitu',
      pickPlaceholder: '-- Chagua kitu --',
      addSelected: '+ Ongeza Kwenye Oda',
      addCustom: '+ Ongeza Kitu Kisicho Kwenye Orodha',
      yourItems: 'Vitu Vilivyochaguliwa',
      emptyItems: 'Bado hujachagua kitu. Tumia dropdown hapo juu.',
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
      date: 'Tarehe',
      status: 'Hali ya Oda',
      totalCol: 'Jumla',
      errItems: 'Chagua angalau kitu kimoja.',
      customItem: 'Andika jina la kitu (Mfano: Kanzu, Suti...)',
      customPrice: 'Weka bei',
      remove: 'Ondoa',
      stPending: 'Inasubiri Kukubaliwa',
      stConfirmed: 'Imekubaliwa',
      stReady: 'Tayari Kuchukuliwa',
      stCollected: 'Imechukuliwa',
    },
    en: {
      title: 'Place New Order',
      subtitle: 'Pick items from the list or add custom ones manually',
      pickItem: 'Select Garment / Item',
      pickPlaceholder: '-- Select item --',
      addSelected: '+ Add to Order',
      addCustom: '+ Add Custom Item (not on list)',
      yourItems: 'Selected Items',
      emptyItems: 'No items selected yet. Use the dropdown above.',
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
      date: 'Date',
      status: 'Order Status',
      totalCol: 'Total',
      errItems: 'Select at least one item.',
      customItem: 'Enter item name (e.g. Kanzu, Suit...)',
      customPrice: 'Enter price',
      remove: 'Remove',
      stPending: 'Pending Confirmation',
      stConfirmed: 'Confirmed',
      stReady: 'Ready for Pickup',
      stCollected: 'Collected',
    },
  };

  const t = texts[lang] || texts.en;

  const total = items.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.price) || 0), 0);
  const halfNow = Math.floor(total / 2);
  const balanceLater = total - halfNow;

  const handleAddSelected = () => {
    if (!selectedId) return;
    setError('');

    if (selectedId === 'custom') {
      setItems((prev) => [
        ...prev,
        {
          key: crypto.randomUUID(),
          garmentId: 'custom',
          name: '',
          qty: 1,
          price: 0,
          isCustom: true,
        },
      ]);
      setSelectedId('');
      return;
    }

    const g = PRICE_LIST.find((p) => p.id === selectedId);
    if (!g) return;

    setItems((prev) => {
      const existing = prev.find((i) => i.garmentId === g.id && !i.isCustom);
      if (existing) {
        return prev.map((i) =>
          i.key === existing.key ? { ...i, qty: Number(i.qty) + 1 } : i
        );
      }
      return [
        ...prev,
        {
          key: crypto.randomUUID(),
          garmentId: g.id,
          name: g.name,
          qty: 1,
          price: g.price,
          isCustom: false,
        },
      ];
    });
    setSelectedId('');
  };

  const patchItem = (key, patch) =>
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  const removeItem = (key) =>
    setItems((prev) => prev.filter((i) => i.key !== key));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (saving) return;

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
        customerName: user.name,
        phone: user.phone,
        items: validItems,
        paymentStatus: 'unpaid',
        amountPaid: 0,
        status: 'pending',
        staffName: 'Customer Portal',
      });
      setItems([]);
      setSuccessMsg(t.successMsg);
      notify?.('success', t.successMsg);
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err) {
      setError(err.message || 'Failed to submit order');
    } finally {
      setSaving(false);
    }
  };

  const myOrders = useMemo(() => {
    const userDigits = String(user.phone || '').replace(/\D/g, '').slice(-9);
    return orders.filter(
      (o) => String(o.phone || '').replace(/\D/g, '').slice(-9) === userDigits
    );
  }, [orders, user.phone]);

  const renderStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <span className="badge bg-warning text-dark">{t.stPending}</span>;
      case 'confirmed':
        return <span className="badge bg-info text-dark">{t.stConfirmed}</span>;
      case 'ready':
        return <span className="badge bg-primary">{t.stReady}</span>;
      case 'collected':
        return <span className="badge bg-success">{t.stCollected}</span>;
      default:
        return <span className="badge bg-secondary">{status || 'pending'}</span>;
    }
  };

  return (
    <div className="row g-4">
      <div className="col-xl-6">
        <div
          className="custom-card p-3 p-md-4"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.85)',
            backdropFilter: 'blur(10px)',
          }}
        >
          <div className="mb-3 pb-2 border-bottom">
            <h3 className="h5 fw-bold mb-1">{t.title}</h3>
            <p className="text-muted small mb-0">{t.subtitle}</p>
          </div>

          {successMsg && <div className="alert alert-success py-2 small">{successMsg}</div>}
          {error && <div className="alert alert-danger py-2 small">{error}</div>}

          <form onSubmit={submit}>
            <div className="mb-3">
              <label className="form-label-custom">{t.pickItem}</label>
              <div className="d-flex gap-2">
                <select
                  className="form-control-custom flex-grow-1 fw-semibold"
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                >
                  <option value="">{t.pickPlaceholder}</option>
                  <optgroup label="NGUO">
                    {PRICE_LIST.filter((g) => isClothes(g.id)).map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} — TZS {g.price.toLocaleString()}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="VITU VYA NYUMBANI">
                    {PRICE_LIST.filter((g) => isHousehold(g.id)).map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} — TZS {g.price.toLocaleString()}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Custom">
                    <option value="custom">{t.addCustom}</option>
                  </optgroup>
                </select>
                <button
                  type="button"
                  className="btn btn-primary fw-semibold text-nowrap"
                  onClick={handleAddSelected}
                  disabled={!selectedId}
                >
                  {t.addSelected}
                </button>
              </div>
            </div>

            <div className="mb-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <label className="form-label-custom mb-0">{t.yourItems}</label>
                <span className="text-muted small">
                  {items.length} {items.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              {items.length === 0 && (
                <div
                  className="text-center text-muted small py-4 rounded-3 border"
                  style={{ backgroundColor: 'rgba(248, 249, 250, 0.72)' }}
                >
                  {t.emptyItems}
                </div>
              )}

              {items.map((r) => {
                const lineTotal = (Number(r.qty) || 0) * (Number(r.price) || 0);
                return (
                  <div
                    key={r.key}
                    className="mb-2 p-2 p-md-3 rounded-3 border"
                    style={{
                      backgroundColor: 'rgba(248, 249, 250, 0.72)',
                      borderColor: 'rgba(222, 226, 230, 0.85)',
                    }}
                  >
                    {r.isCustom ? (
                      <div className="mb-2">
                        <input
                          type="text"
                          autoFocus
                          className="form-control-custom w-100 fw-semibold border-primary"
                          placeholder={t.customItem}
                          value={r.name}
                          onChange={(e) => patchItem(r.key, { name: e.target.value })}
                        />
                      </div>
                    ) : (
                      <div className="fw-bold mb-2">{r.name}</div>
                    )}

                    <div className="d-flex gap-2 align-items-center">
                      <div style={{ width: '72px' }}>
                        <input
                          type="number"
                          min="1"
                          className="form-control-custom text-center fw-semibold"
                          value={r.qty}
                          onChange={(e) =>
                            patchItem(r.key, { qty: Math.max(1, Number(e.target.value) || 1) })
                          }
                        />
                      </div>

                      <div className="flex-grow-1" style={{ minWidth: '90px' }}>
                        <input
                          type="number"
                          min="0"
                          className="form-control-custom text-end fw-bold"
                          value={r.price || ''}
                          onChange={(e) =>
                            patchItem(r.key, { price: Number(e.target.value) || 0 })
                          }
                          placeholder={t.customPrice}
                          disabled={!r.isCustom}
                        />
                      </div>

                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => removeItem(r.key)}
                      >
                        {t.remove}
                      </button>
                    </div>

                    <div className="d-flex justify-content-between align-items-center mt-2 pt-1 border-top border-light-subtle small text-muted">
                      <span>
                        {t.qty}: <strong className="text-dark">{r.qty}</strong> ×{' '}
                        <strong className="text-dark">
                          TZS {(Number(r.price) || 0).toLocaleString()}
                        </strong>
                      </span>
                      <span>
                        {t.subtotal}:{' '}
                        <strong className="text-dark">TZS {lineTotal.toLocaleString()}</strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {total > 0 && (
              <div
                className="mb-3 p-3 rounded-3 border"
                style={{
                  backgroundColor: 'rgba(255, 248, 225, 0.85)',
                  borderColor: '#ffe69c',
                }}
              >
                <div className="d-flex justify-content-between align-items-center">
                  <span className="fw-bold text-dark small">{t.depositNow}</span>
                  <strong className="text-success">TZS {halfNow.toLocaleString()}</strong>
                </div>
                <div className="d-flex justify-content-between align-items-center mt-1">
                  <span className="fw-bold text-dark small">{t.balanceLater}</span>
                  <strong className="text-danger">TZS {balanceLater.toLocaleString()}</strong>
                </div>
                <div className="small text-muted mt-2" style={{ fontSize: '0.78rem' }}>
                  ℹ️ {t.halfNote}
                </div>
              </div>
            )}

            <div
              className="text-white px-3 py-2 rounded-3"
              style={{ backgroundColor: 'rgba(24, 28, 32, 0.92)' }}
            >
              <div className="d-flex justify-content-between align-items-center gap-2">
                <div>
                  <span className="text-light opacity-75 small fw-bold d-block text-uppercase">
                    {t.total}
                  </span>
                  <span className="fs-4 fw-bold lh-1">TZS {total.toLocaleString()}</span>
                </div>
                <button
                  type="submit"
                  className="btn btn-success px-3 py-2 fw-bold text-nowrap"
                  disabled={saving || items.length === 0}
                >
                  {saving ? t.processing : t.submit}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div className="col-xl-6">
        <div className="custom-card p-3 p-md-4">
          <h4 className="fw-bold mb-3">{t.myOrders}</h4>
          {myOrders.length === 0 ? (
            <p className="text-muted mb-0">{t.noOrders}</p>
          ) : (
            <div className="table-responsive">
              <table className="table-custom mb-0">
                <thead>
                  <tr>
                    <th>{t.date}</th>
                    <th>{t.status}</th>
                    <th className="text-end">{t.totalCol}</th>
                  </tr>
                </thead>
                <tbody>
                  {myOrders.map((o) => (
                    <tr key={o.id}>
                      <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                      <td>{renderStatusBadge(o.status)}</td>
                      <td className="text-end fw-bold">
                        TZS {Number(o.total).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}