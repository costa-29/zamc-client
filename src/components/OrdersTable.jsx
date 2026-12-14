import { useState, useMemo } from 'react';
import { sendSms, personalize } from '../services/api';

export default function OrdersTable({ orders, onUpdate, onDelete, notify, lang }) {
  const [busyId, setBusyId] = useState(null);

  const [isOpen, setIsOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'ready' | 'collected'

  // --- TRANSLATIONS ---
  const texts = {
    sw: {
      title: 'Oda za Hivi Karibuni',
      total: 'Jumla',
      hide: 'Ficha Jedwali ▲',
      show: 'Onyesha Jedwali ▼',
      searchPlaceholder: 'Tafuta jina, simu, au namba ya oda...',
      filterAll: 'Zote',
      filterPending: 'Inasubiri',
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
      markReady: 'Weka Tayari & Tuma SMS',
      smsSent: '✓ SMS Imetumwa',
      collectedBtn: 'Chukuliwa',
      completed: 'Imekamilika',
      deleteConfirm: 'Futa oda hii?',
      showRecent: 'Onyesha 5 za Hivi Karibuni Tu',
      viewAll: 'Onyesha Oda Zote',
      printReceipt: 'Chapisha Risiti',

      // Status Badges
      stPending: 'Inasubiri',
      stReady: 'Tayari',
      stCollected: 'Imechukuliwa',

      // Payment Badges
      payPaid: 'Imelipwa Yote',
      payDeposit: 'Nusu',
      payUnpaid: 'Hajalipa',
      balanceShort: 'Baki',

      // Messages
      successMsg: (id, name) => `Oda ${id} imewekwa tayari. SMS imetumwa kwa ${name}.`,
      errorMsg: (err) => `Imeshindwa kuchakata oda: ${err}`,

      // SMS Templates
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
      markReady: 'Mark Ready & SMS',
      smsSent: '✓ SMS Sent',
      collectedBtn: 'Collected',
      completed: 'Completed',
      deleteConfirm: 'Delete order?',
      showRecent: 'Show Only Recent 5',
      viewAll: 'View All Orders',
      printReceipt: 'Print Receipt',

      // Status Badges
      stPending: 'pending',
      stReady: 'ready',
      stCollected: 'collected',

      // Payment Badges
      payPaid: 'Paid in Full',
      payDeposit: 'Deposit',
      payUnpaid: 'Unpaid',
      balanceShort: 'Balance',

      // Messages
      successMsg: (id, name) => `Order ${id} marked ready. SMS sent to ${name}.`,
      errorMsg: (err) => `Failed to process order: ${err}`,

      // SMS Templates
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

  // Filter by status pill and live search query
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

      // 1. Mark as ready
      await onUpdate(order.id, { status: 'ready' });

      // 2. Send SMS via NextSMS with payment/balance info
      await sendSms(order.phone, personalize(chosenTemplate, enrichedOrder));

      // 3. Mark SMS as sent
      await onUpdate(order.id, { smsSent: true });

      notify('success', t.successMsg(order.id, order.customerName));
    } catch (e) {
      notify('danger', t.errorMsg(e.message));
    } finally {
      setBusyId(null);
    }
  };

  // Helper to render the correct badge text based on status
  const getStatusBadge = (status) => {
    if (status === 'pending') return t.stPending;
    if (status === 'ready') return t.stReady;
    return t.stCollected;
  };

  // Helper to render payment status badge and remaining balance
  const renderPaymentBadge = (o) => {
    const balance = getOrderBalance(o);
    const pStatus = o.paymentStatus || (balance === 0 && Number(o.total) > 0 ? 'paid' : 'unpaid');

    if (pStatus === 'paid' || balance === 0) {
      return (
        <span className="badge bg-success bg-opacity-10 text-success border border-success-subtle">
          ✓ {t.payPaid}
        </span>
      );
    }
    if (pStatus === 'deposit') {
      return (
        <div>
          <span className="badge bg-warning bg-opacity-25 text-dark border border-warning-subtle">
            {t.payDeposit}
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
          {t.payUnpaid}
        </span>
        <div className="text-danger fw-semibold" style={{ fontSize: '0.72rem' }}>
          {t.balanceShort}: TZS {balance.toLocaleString()}
        </div>
      </div>
    );
  };

  // 🖨️ PRINT RECEIPT FUNCTION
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
            <p>Dar es Salaam, Tanzania</p>
            <p>Tel: +255 000 000 000</p>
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
            <p>Thank you for choosing Zamc Cleaners!</p>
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
        </div>
        <button type="button" className="btn btn-sm btn-outline-secondary">
          {isOpen ? t.hide : t.show}
        </button>
      </div>

      {isOpen && (
        <>
          {/* SEARCH BAR & STATUS FILTER PILLS */}
          <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3 pb-3 border-bottom">
            <input
              type="text"
              className="form-control-custom"
              style={{ maxWidth: '280px', fontSize: '0.85rem' }}
              placeholder={t.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />

            <div className="btn-group btn-group-sm" role="group">
              {[
                { key: 'all', label: t.filterAll },
                { key: 'pending', label: t.filterPending },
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
                    <td colSpan="6" className="text-center py-5 text-muted">
                      {t.noOrders}
                    </td>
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
                      {/* PENDING STATE */}
                      {o.status === 'pending' && (
                        <button
                          className="btn btn-sm btn-success fw-semibold"
                          style={{ borderRadius: '0.375rem' }}
                          disabled={busyId === o.id}
                          onClick={() => handleMarkReady(o)}
                        >
                          {busyId === o.id ? t.processing : t.markReady}
                        </button>
                      )}

                      {/* READY STATE */}
                      {o.status === 'ready' && (
                        <>
                          <span className="text-success small fw-semibold me-3 d-none d-md-inline">{t.smsSent}</span>

                          <button
                            className="btn btn-sm btn-outline-secondary fw-semibold"
                            style={{ borderRadius: '0.375rem' }}
                            onClick={() =>
                              onUpdate(o.id, {
                                status: 'collected',
                                paymentStatus: 'paid',
                                amountPaid: o.total, // Clears the balance
                              })
                            }
                          >
                            {t.collectedBtn}
                          </button>
                        </>
                      )}

                      {/* COLLECTED STATE */}
                      {o.status === 'collected' && (
                        <span className="text-muted small fw-semibold pe-3 d-none d-md-inline">{t.completed}</span>
                      )}

                      {/* 🖨️ PRINT BUTTON */}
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
    </div>
  );
}