import { useState, useMemo } from 'react';
import { sendSms, personalize } from '../services/api';

export default function OrdersTable({ orders, onUpdate, onDelete, notify, lang }) {
  const [busyId, setBusyId] = useState(null);

  const [isOpen, setIsOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [confirmOrder, setConfirmOrder] = useState(null);
  const [payChoice, setPayChoice] = useState('unpaid');
  const [depositInput, setDepositInput] = useState('');

  const texts = {
    sw: {
      title: 'Oda za Hivi Karibuni',
      total: 'Jumla',
      hide: 'Ficha Jedwali ▲',
      show: 'Onyesha Jedwali ▼',
      searchPlaceholder: 'Tafuta jina, simu, au namba ya oda...',
      filterAll: 'Zote',
      filterPending: 'Inasubiri',
      filterConfirmed: 'Imekubaliwa',
      filterReady: 'Tayari',
      filterCollected: 'Imechukuliwa',
      orderId: 'Namba ya Oda',
      customer: 'Mteja',
      status: 'Hali',
      payment: 'Malipo',
      totalCol: 'Jumla',
      actions: 'Vitendo',
      noOrders: 'Hakuna oda zilizopatikana.',
      processing: 'Inachakata…',

      confirmBtn: 'Kubali Oda',
      confirmTitle: 'Kubali Oda na Malipo',
      confirmSub: 'Chagua kiasi alicholipa mteja kabla ya kukubali oda. Mteja hajalipa mpaka alete nguo dukani. SMS itatumwa kwa mteja.',
      payUnpaid: 'Hajalipa',
      payDeposit: 'Nusu / Deposit (50%)',
      payPaid: 'Amelipa Yote',
      depositLabel: 'Kiasi Alicholipa (TZS)',
      confirmSubmit: 'Kubali & Tuma SMS',
      cancelBtn: 'Ghairi',

      markReady: 'Weka Tayari & Tuma SMS',
      smsSent: '✓ SMS Imetumwa',
      collectedBtn: 'Chukuliwa',
      completed: 'Imekamilika',
      deleteConfirm: 'Futa oda hii?',
      showRecent: 'Onyesha 5 za Hivi Karibuni Tu',
      viewAll: 'Onyesha Oda Zote',
      printReceipt: 'Chapisha Risiti',

      stPending: 'Inasubiri',
      stConfirmed: 'Imekubaliwa',
      stReady: 'Tayari',
      stCollected: 'Imechukuliwa',

      payPaidBadge: 'Imelipwa Yote',
      payDepositBadge: 'Nusu',
      payUnpaidBadge: 'Hajalipa',
      balanceShort: 'Baki',

      successConfirm: (id, name) => `Oda ${id} imekubaliwa. SMS imetumwa kwa ${name}.`,
      successReady: (id, name) => `Oda ${id} imewekwa tayari. SMS imetumwa kwa ${name}.`,
      errorMsg: (err) => `Imeshindwa kuchakata oda: ${err}`,

      smsConfirmed:
        'Habari {name}, oda yako {id} imepokelewa na kuthibitishwa Zamc Dry Cleaners. Jumla TZS {total}. Unaweza kulipa 50% (TZS {half}) kabla ya huduma na 50% (TZS {half}) baada ya huduma, AU kulipa yote (TZS {total}) kwa pamoja. Asante!',
      smsPaidAll:
        'Habari {name}, nguo zako ziko tayari kuchukuliwa Zamc Dry Cleaners. Oda {id} (Jumla TZS {total}) imelipwa yote. Tunafungua Jumatatu-Jumamosi 8am-7pm.',
      smsWithBalance:
        'Habari {name}, nguo zako ziko tayari kuchukuliwa Zamc Dry Cleaners. Oda {id}, jumla TZS {total}, baki inayotakiwa kulipwa ni TZS {balance}. Tunafungua Jumatatu-Jumamosi 8am-7pm.',
    },
    en: {
      title: 'Recent Orders',
      total: 'Total',
      hide: 'Hide Table ▲',
      show: 'Show Table ▼',
      searchPlaceholder: 'Search name, phone, or Order ID...',
      filterAll: 'All',
      filterPending: 'Pending',
      filterConfirmed: 'Confirmed',
      filterReady: 'Ready',
      filterCollected: 'Collected',
      orderId: 'Order ID',
      customer: 'Customer',
      status: 'Status',
      payment: 'Payment',
      totalCol: 'Total',
      actions: 'Actions',
      noOrders: 'No orders found.',
      processing: 'Processing…',

      confirmBtn: 'Confirm Order',
      confirmTitle: 'Confirm Order & Payment',
      confirmSub: 'Choose what the customer actually paid. The customer has not paid until they bring the clothes to the shop. An SMS will be sent.',
      payUnpaid: 'Unpaid',
      payDeposit: 'Deposit (50%)',
      payPaid: 'Paid in Full',
      depositLabel: 'Amount Paid (TZS)',
      confirmSubmit: 'Confirm & Send SMS',
      cancelBtn: 'Cancel',

      markReady: 'Mark Ready & SMS',
      smsSent: '✓ SMS Sent',
      collectedBtn: 'Collected',
      completed: 'Completed',
      deleteConfirm: 'Delete order?',
      showRecent: 'Show Only Recent 5',
      viewAll: 'View All Orders',
      printReceipt: 'Print Receipt',

      stPending: 'Pending',
      stConfirmed: 'Confirmed',
      stReady: 'Ready',
      stCollected: 'Collected',

      payPaidBadge: 'Paid in Full',
      payDepositBadge: 'Deposit',
      payUnpaidBadge: 'Unpaid',
      balanceShort: 'Balance',

      successConfirm: (id, name) => `Order ${id} confirmed. SMS sent to ${name}.`,
      successReady: (id, name) => `Order ${id} marked ready. SMS sent to ${name}.`,
      errorMsg: (err) => `Failed to process order: ${err}`,

      smsConfirmed:
        'Hi {name}, your order {id} has been received and confirmed at Zamc Dry Cleaners. Total TZS {total}. You can pay 50% (TZS {half}) before service and 50% (TZS {half}) after service, OR pay the full amount (TZS {total}) at once. Thank you!',
      smsPaidAll:
        'Hi {name}, your clothes are ready for pickup at Zamc Dry Cleaners. Order {id} (Total TZS {total}) is paid in full. Open Mon-Sat 8am-7pm.',
      smsWithBalance:
        'Hi {name}, your clothes are ready for pickup at Zamc Dry Cleaners. Order {id}, total TZS {total}, remaining balance due is TZS {balance}. Open Mon-Sat 8am-7pm.',
    },
  };

  const t = texts[lang] || texts.en;

  const getOrderBalance = (order) => {
    const totalVal = Number(order.total) || 0;
    if (order.paymentStatus === 'paid') return 0;
    const paidVal = Number(order.amountPaid) || 0;
    return Math.max(0, totalVal - paidVal);
  };

  const pendingCount = orders.filter((o) => o.status === 'pending').length;

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        String(o.id).toLowerCase().includes(q) ||
        (o.customerName || '').toLowerCase().includes(q) ||
        (o.phone || '').toLowerCase().includes(q)
      );
    });
  }, [orders, searchQuery, statusFilter]);

  const isFiltering = searchQuery.trim() !== '' || statusFilter !== 'all';
  const displayedOrders = showAll || isFiltering ? filteredOrders : filteredOrders.slice(0, 5);

  const openConfirmModal = (order) => {
    setConfirmOrder(order);
    setPayChoice('unpaid');
    setDepositInput(String(Math.floor(Number(order.total) / 2)));
  };

  const handleConfirmOrder = async () => {
    if (!confirmOrder) return;
    const order = confirmOrder;
    const total = Number(order.total) || 0;

    let amountPaid = 0;
    let paymentStatus = 'unpaid';

    if (payChoice === 'paid') {
      amountPaid = total;
      paymentStatus = 'paid';
    } else if (payChoice === 'deposit') {
      amountPaid = Number(depositInput) || 0;
      if (amountPaid <= 0 || amountPaid >= total) {
        notify('danger', lang === 'sw' ? 'Kiasi cha deposit si sahihi.' : 'Invalid deposit amount.');
        return;
      }
      paymentStatus = 'deposit';
    }

    setBusyId(order.id);
    try {
      await onUpdate(order.id, {
        status: 'confirmed',
        paymentStatus,
        amountPaid,
      });

      const half = Math.floor(total / 2);
      const smsOrder = {
        ...order,
        total: total.toLocaleString(),
        half: half.toLocaleString(),
      };
      await sendSms(order.phone, personalize(t.smsConfirmed, smsOrder));
      await onUpdate(order.id, { smsSent: true });

      notify('success', t.successConfirm(order.id, order.customerName));
      setConfirmOrder(null);
    } catch (e) {
      notify('danger', t.errorMsg(e.message));
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkReady = async (order) => {
    setBusyId(order.id);
    try {
      const balance = getOrderBalance(order);
      const isPaidInFull = balance <= 0;
      const chosenTemplate = isPaidInFull ? t.smsPaidAll : t.smsWithBalance;

      const enrichedOrder = {
        ...order,
        total: Number(order.total || 0).toLocaleString(),
        balance: balance.toLocaleString(),
      };

      await onUpdate(order.id, { status: 'ready' });
      await sendSms(order.phone, personalize(chosenTemplate, enrichedOrder));
      await onUpdate(order.id, { smsSent: true });

      notify('success', t.successReady(order.id, order.customerName));
    } catch (e) {
      notify('danger', t.errorMsg(e.message));
    } finally {
      setBusyId(null);
    }
  };

  const handleCollected = async (order) => {
    setBusyId(order.id);
    try {
      await onUpdate(order.id, {
        status: 'collected',
        paymentStatus: 'paid',
        amountPaid: Number(order.total) || 0,
      });
      notify('success', lang === 'sw' ? `Oda ${order.id} imechukuliwa.` : `Order ${order.id} collected.`);
    } catch (e) {
      notify('danger', t.errorMsg(e.message));
    } finally {
      setBusyId(null);
    }
  };

  const getStatusBadge = (status) => {
    if (status === 'pending') return t.stPending;
    if (status === 'confirmed') return t.stConfirmed;
    if (status === 'ready') return t.stReady;
    return t.stCollected;
  };

  const renderPaymentBadge = (o) => {
    const balance = getOrderBalance(o);
    const pStatus = o.paymentStatus || (balance === 0 && Number(o.total) > 0 ? 'paid' : 'unpaid');

    if (pStatus === 'paid' || balance === 0) {
      return (
        <span className="badge bg-success bg-opacity-10 text-success border border-success-subtle">
          ✓ {t.payPaidBadge}
        </span>
      );
    }
    if (pStatus === 'deposit') {
      return (
        <div>
          <span className="badge bg-warning bg-opacity-25 text-dark border border-warning-subtle">
            {t.payDepositBadge}
          </span>
          <div className="text-danger fw-semibold" style={{ fontSize: '0.72rem' }}>
            {t.balanceShort}: TZS {balance.toLocaleString()}
          </div>
        </div>
      );
    }
    return (
      <div>
        <span className="badge bg-danger bg-opacity-10 text-danger border border-danger-subtle">
          {t.payUnpaidBadge}
        </span>
        <div className="text-danger fw-semibold" style={{ fontSize: '0.72rem' }}>
          {t.balanceShort}: TZS {balance.toLocaleString()}
        </div>
      </div>
    );
  };

  const handlePrint = (order) => {
    const balance = getOrderBalance(order);
    const itemsHtml = order.items && Array.isArray(order.items)
      ? order.items.map(i => `<tr><td>${i.qty}x ${i.name}</td><td style="text-align:right;">TZS ${(i.qty * i.price).toLocaleString()}</td></tr>`).join('')
      : '<tr><td colspan="2">No items listed</td></tr>';

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Receipt - ${order.id}</title>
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
            <div><strong>Order ID:</strong> ${order.id}</div>
            <div><strong>Date:</strong> ${new Date(order.createdAt).toLocaleString()}</div>
            <div><strong>Customer:</strong> ${order.customerName}</div>
            <div><strong>Phone:</strong> ${order.phone}</div>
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
            <div>Total: TZS ${Number(order.total).toLocaleString()}</div>
            <div>Paid: TZS ${(Number(order.total) - balance).toLocaleString()}</div>
            <div>Balance: TZS ${balance.toLocaleString()}</div>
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

  return (
    <div className="custom-card d-flex flex-column">
      <div
        className={`d-flex justify-content-between align-items-center ${isOpen ? 'mb-3' : 'mb-0'}`}
        style={{ cursor: 'pointer' }}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="d-flex align-items-center gap-3">
          <h3 className="h5 fw-bold mb-0">{t.title}</h3>
          <span className="badge bg-light text-dark border">
            {orders.length} {t.total}
          </span>
          {pendingCount > 0 && (
            <span className="badge bg-danger">
              🔔 {pendingCount} {lang === 'sw' ? 'Mpya' : 'New'}
            </span>
          )}
        </div>
        <button type="button" className="btn btn-sm btn-outline-secondary">
          {isOpen ? t.hide : t.show}
        </button>
      </div>

      {isOpen && (
        <>
          <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3 pb-3 border-bottom">
            <input
              type="text"
              className="form-control-custom"
              style={{ maxWidth: '280px', fontSize: '0.85rem' }}
              placeholder={t.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />

            <div className="btn-group btn-group-sm flex-wrap" role="group">
              {[
                { key: 'all', label: t.filterAll },
                { key: 'pending', label: t.filterPending },
                { key: 'confirmed', label: t.filterConfirmed },
                { key: 'ready', label: t.filterReady },
                { key: 'collected', label: t.filterCollected },
              ].map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  className={`btn fw-semibold ${statusFilter === pill.key ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setStatusFilter(pill.key)}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          <div className="table-responsive" style={{ maxHeight: '450px', overflowY: 'auto' }}>
            <table className="table-custom mb-0">
              <thead style={{ position: 'sticky', top: 0, backgroundColor: 'white', zIndex: 1 }}>
                <tr>
                  <th className="text-nowrap">{t.orderId}</th>
                  <th className="text-nowrap">{t.customer}</th>
                  <th className="text-nowrap d-none d-md-table-cell">{t.status}</th>
                  <th className="text-nowrap d-none d-md-table-cell">{t.payment}</th>
                  <th className="text-end text-nowrap">{t.totalCol}</th>
                  <th className="text-end text-nowrap">{t.actions}</th>
                </tr>
              </thead>
              <tbody>
                {displayedOrders.length === 0 && (
                  <tr>
                    <td colSpan="6" className="text-center py-5 text-muted">{t.noOrders}</td>
                  </tr>
                )}
                {displayedOrders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <span className="fw-bold text-primary">{o.id}</span>
                      <div className="text-muted d-none d-md-block" style={{ fontSize: '0.7rem' }}>
                        {new Date(o.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td>
                      <div className="fw-semibold text-dark">{o.customerName}</div>
                      <div className="text-muted small d-none d-md-block">{o.phone}</div>
                    </td>
                    <td className="d-none d-md-table-cell">
                      <span
                        className={`badge-custom ${
                          o.status === 'pending'
                            ? 'badge-pending'
                            : o.status === 'confirmed'
                            ? 'badge-confirmed'
                            : o.status === 'ready'
                            ? 'badge-ready'
                            : 'badge-collected'
                        }`}
                      >
                        {getStatusBadge(o.status)}
                      </span>
                    </td>
                    <td className="text-nowrap d-none d-md-table-cell">{renderPaymentBadge(o)}</td>
                    <td className="text-end fw-bold text-nowrap">
                      TZS {Number(o.total).toLocaleString()}
                    </td>
                    <td className="text-end text-nowrap">
                      {o.status === 'pending' && (
                        <button
                          className="btn btn-sm btn-success fw-semibold"
                          disabled={busyId === o.id}
                          onClick={() => openConfirmModal(o)}
                        >
                          {t.confirmBtn}
                        </button>
                      )}

                      {o.status === 'confirmed' && (
                        <button
                          className="btn btn-sm btn-primary fw-semibold"
                          disabled={busyId === o.id}
                          onClick={() => handleMarkReady(o)}
                        >
                          {busyId === o.id ? t.processing : t.markReady}
                        </button>
                      )}

                      {o.status === 'ready' && (
                        <>
                          <span className="text-success small fw-semibold me-3 d-none d-md-inline">
                            {t.smsSent}
                          </span>
                          <button
                            className="btn btn-sm btn-outline-secondary fw-semibold"
                            disabled={busyId === o.id}
                            onClick={() => handleCollected(o)}
                          >
                            {t.collectedBtn}
                          </button>
                        </>
                      )}

                      {o.status === 'collected' && (
                        <span className="text-muted small fw-semibold pe-3 d-none d-md-inline">
                          {t.completed}
                        </span>
                      )}

                      <button
                        className="btn btn-sm btn-outline-dark ms-2"
                        title={t.printReceipt}
                        onClick={() => handlePrint(o)}
                      >
                        🖨️
                      </button>

                      <button
                        className="btn btn-link text-danger p-0 ms-2"
                        onClick={() => {
                          if (window.confirm(t.deleteConfirm)) onDelete(o.id);
                        }}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!isFiltering && filteredOrders.length > 5 && (
            <div className="text-center mt-3 border-top pt-3">
              <button className="btn btn-sm btn-outline-secondary" onClick={() => setShowAll(!showAll)}>
                {showAll ? t.showRecent : `${t.viewAll} (${filteredOrders.length})`}
              </button>
            </div>
          )}
        </>
      )}

      {confirmOrder && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)', zIndex: 1060 }}
          onClick={() => !busyId && setConfirmOrder(null)}
        >
          <div
            className="bg-white rounded-3 shadow-lg p-4 w-100 border"
            style={{ maxWidth: '440px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h5 className="fw-bold mb-1">{t.confirmTitle}</h5>
            <p className="text-muted small mb-3">{t.confirmSub}</p>

            <div className="mb-3 small">
              <div className="d-flex justify-content-between py-1">
                <span className="text-muted">{t.customer}:</span>
                <strong>{confirmOrder.customerName}</strong>
              </div>
              <div className="d-flex justify-content-between py-1">
                <span className="text-muted">{t.totalCol}:</span>
                <strong>TZS {Number(confirmOrder.total).toLocaleString()}</strong>
              </div>
            </div>

            <div className="row g-2 mb-3">
              {[
                { key: 'unpaid', title: t.payUnpaid },
                { key: 'deposit', title: t.payDeposit },
                { key: 'paid', title: t.payPaid },
              ].map((opt) => (
                <div className="col-4" key={opt.key}>
                  <button
                    type="button"
                    className={`w-100 py-2 rounded-3 border fw-semibold ${
                      payChoice === opt.key ? 'bg-primary text-white' : 'bg-white text-dark'
                    }`}
                    style={{ fontSize: '0.78rem' }}
                    onClick={() => {
                      setPayChoice(opt.key);
                      if (opt.key === 'deposit') {
                        setDepositInput(String(Math.floor(Number(confirmOrder.total) / 2)));
                      }
                    }}
                  >
                    {opt.title}
                  </button>
                </div>
              ))}
            </div>

            {payChoice === 'deposit' && (
              <div className="mb-3">
                <label className="form-label small fw-semibold">{t.depositLabel}</label>
                <input
                  type="number"
                  min="1"
                  max={Number(confirmOrder.total) - 1}
                  className="form-control-custom w-100 fw-bold"
                  value={depositInput}
                  onChange={(e) => setDepositInput(e.target.value)}
                />
                <div className="small text-danger fw-semibold mt-1">
                  {t.balanceShort}: TZS{' '}
                  {Math.max(
                    0,
                    Number(confirmOrder.total) - (Number(depositInput) || 0)
                  ).toLocaleString()}
                </div>
              </div>
            )}

            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary fw-semibold"
                disabled={busyId}
                onClick={() => setConfirmOrder(null)}
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                className="btn btn-success fw-bold px-3"
                disabled={busyId}
                onClick={handleConfirmOrder}
              >
                {busyId ? t.processing : t.confirmSubmit}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}