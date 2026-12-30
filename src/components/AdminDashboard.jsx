import { useState, useMemo, useEffect } from 'react';

export default function AdminDashboard({
  orders = [],
  expenses = [],
  lang = 'en',
  isAdmin = true,
  onUpdateOrder,
  onDeleteOrder,
}) {
  const [filterStaff, setFilterStaff] = useState('All');
  const [filterDate, setFilterDate] = useState('This Month');

  const [activeSection, setActiveSection] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [editingOrder, setEditingOrder] = useState(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [editForm, setEditForm] = useState({
    customerName: '',
    phone: '',
    total: '',
    amountPaid: '',
    paymentStatus: 'unpaid',
  });

  const toggleSection = (section) => {
    setActiveSection((prev) => (prev === section ? null : section));
  };

  const isCashOpen = activeSection === 'cash';
  const isTrackerOpen = activeSection === 'tracker';
  const isReportOpen = activeSection === 'report';

  const texts = {
    sw: {
      todaySales: 'Mauzo ya Leo',
      thisMonth: 'Mwezi Huu',
      totalIncomeFilter: 'Jumla ya Mauzo (Filter)',
      monthlyNetProfit: 'Faida Halisi (Mwezi Uliochaguliwa)',
      profitLabel: 'Faida',
      lossLabel: 'Hasara',
      monthlyExpensesLabel: 'Matumizi ya Mwezi',
      monthlySalesLabel: 'Mauzo ya Mwezi',
      selectMonthLabel: 'Chagua Mwezi',
      paymentBreakdownTitle: 'Fedha Taslimu vs. Baki (Deni)',
      paymentBreakdownSub: 'Muhtasari wa malipo yaliyoingia na madeni yaliyobaki',
      collectedCash: 'Fedha Iliyopokelewa',
      pendingBalance: 'Baki Inayodaiwa (Deni)',
      totalExpensesAll: 'Matumizi (Filter)',
      monthlyTrackerTitle: 'Ufuatiliaji wa Faida Kila Mwezi',
      monthlyTrackerSub: 'Bofya mwezi wowote au tumia chaguo hapo juu kuukagua',
      colMonth: 'Mwezi',
      colOrdersCount: 'Oda',
      colMonthlySales: 'Mauzo ya Mwezi',
      colMonthlyExpenses: 'Matumizi',
      colMonthlyProfit: 'Faida / Hasara',
      noMonthlyData: 'Hakuna takwimu za kila mwezi bado.',
      salesReport: 'Ripoti ya Mauzo',
      allStaff: 'Wafanyakazi Wote',
      today: 'Leo',
      thisMonthFilter: 'Mwezi Huu',
      allTime: 'Wakati Wote',
      filteredSummaryOrders: 'Oda Zilizochujwa',
      filteredSummarySales: 'Jumla ya Mauzo',
      filteredSummaryPaid: 'Yaliyolipwa (Paid)',
      filteredSummaryBalance: 'Salio (Balance)',
      colOrderId: 'Namba ya Oda',
      colDate: 'Tarehe',
      colCustomer: 'Mteja',
      colProcessedBy: 'Aliyechakata',
      colAmount: 'Kiasi',
      colAction: 'Hatua',
      unknown: 'Haijulikani',
      noSales: 'Hakuna mauzo yaliyopatikana kwa kichujio hiki.',
      confirmDelete: (orderId, customer) =>
        `Una uhakika unataka kufuta oda #${orderId} (${customer || 'Mteja'})? Hatua hii haiwezi kutenduliwa.`,
      editTitle: 'Hariri oda',
      deleteTitle: 'Futa oda',
      modalTitle: 'Hariri Oda',
      customerNameLabel: 'Jina la Mteja',
      phoneLabel: 'Namba ya Simu',
      totalLabel: 'Jumla ya Kiasi (TZS)',
      paidLabel: 'Kiasi Kilicholipwa (TZS)',
      statusLabel: 'Hali ya Malipo',
      statusPaid: 'Imelipwa Yote (Paid)',
      statusPartial: 'Imelipwa Kiasi (Partial)',
      statusUnpaid: 'Haijalipwa (Unpaid)',
      cancel: 'Ghairi',
      saveChanges: 'Hifadhi Mabadiliko',
      saving: 'Inahifadhi…',
      printReport: 'Chapisha Ripoti',
    },
    en: {
      todaySales: "Today's Sales",
      thisMonth: 'This Month',
      totalIncomeFilter: 'Total Sales (Filter)',
      monthlyNetProfit: 'Net Profit (Selected Month)',
      profitLabel: 'Profit',
      lossLabel: 'Loss',
      monthlyExpensesLabel: 'Month Expenses',
      monthlySalesLabel: 'Month Sales',
      selectMonthLabel: 'Select Month',
      paymentBreakdownTitle: 'Collected Cash vs. Pending Balances',
      paymentBreakdownSub: 'Breakdown of cash received versus remaining balances due',
      collectedCash: 'Collected Cash',
      pendingBalance: 'Pending Balances',
      totalExpensesAll: 'Expenses (Filter)',
      monthlyTrackerTitle: 'Monthly Profit Tracker',
      monthlyTrackerSub: 'Click any month row or use the selector above to inspect it',
      colMonth: 'Month',
      colOrdersCount: 'Orders',
      colMonthlySales: 'Monthly Sales',
      colMonthlyExpenses: 'Expenses',
      colMonthlyProfit: 'Net Profit / Loss',
      noMonthlyData: 'No monthly profit data yet.',
      salesReport: 'Sales Report',
      allStaff: 'All Staff',
      today: 'Today',
      thisMonthFilter: 'This Month',
      allTime: 'All Time',
      filteredSummaryOrders: 'Filtered Orders',
      filteredSummarySales: 'Filtered Sales',
      filteredSummaryPaid: 'Collected Cash',
      filteredSummaryBalance: 'Pending Balance',
      colOrderId: 'Order ID',
      colDate: 'Date',
      colCustomer: 'Customer',
      colProcessedBy: 'Processed By',
      colAmount: 'Amount',
      colAction: 'Action',
      unknown: 'Unknown',
      noSales: 'No sales found for this filter.',
      confirmDelete: (orderId, customer) =>
        `Are you sure you want to delete order #${orderId} (${customer || 'Customer'})? This action cannot be undone.`,
      editTitle: 'Edit order',
      deleteTitle: 'Delete order',
      modalTitle: 'Edit Order',
      customerNameLabel: 'Customer Name',
      phoneLabel: 'Phone Number',
      totalLabel: 'Total Amount (TZS)',
      paidLabel: 'Amount Paid (TZS)',
      statusLabel: 'Payment Status',
      statusPaid: 'Paid',
      statusPartial: 'Partial',
      statusUnpaid: 'Unpaid',
      cancel: 'Cancel',
      saveChanges: 'Save Changes',
      saving: 'Saving…',
      printReport: 'Print Report',
    },
  };

  const t = texts[lang] || texts.en;

  const isSameDay = (dateInput, refDate = new Date()) => {
    const d = new Date(dateInput);
    return !Number.isNaN(d.getTime()) && d.toDateString() === refDate.toDateString();
  };

  const isSameMonth = (dateInput, refDate = new Date()) => {
    const d = new Date(dateInput);
    return (
      !Number.isNaN(d.getTime()) &&
      d.getMonth() === refDate.getMonth() &&
      d.getFullYear() === refDate.getFullYear()
    );
  };

  const getMonthKey = (dateInput) => {
    const d = new Date(dateInput);
    if (Number.isNaN(d.getTime())) return null;
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  };

  const formatMonthLabel = (monthKey) => {
    const [year, month] = monthKey.split('-').map(Number);
    const dateObj = new Date(year, month - 1, 1);
    return dateObj.toLocaleDateString(lang === 'sw' ? 'sw-TZ' : 'en-US', {
      month: 'short',
      year: 'numeric',
    });
  };

  // Amount actually received in cash for this order
  const getOrderCashPaid = (order) => {
    const totalVal = Number(order.total) || 0;
    if (order.paymentStatus === 'paid') return totalVal;
    return Math.min(totalVal, Math.max(0, Number(order.amountPaid) || 0));
  };

  // Also treat pending orders as non-revenue
  const getOrderRevenue = (order) => {
    if (order.status === 'pending') return 0;
    return getOrderCashPaid(order);
  };

  const monthlyRows = useMemo(() => {
    const map = new Map();

    const ensureMonth = (key) => {
      if (!map.has(key)) {
        map.set(key, {
          key,
          label: formatMonthLabel(key),
          orderCount: 0,
          sales: 0,
          expenses: 0,
          profit: 0,
        });
      }
      return map.get(key);
    };

    for (const o of orders) {
      const key = getMonthKey(o.createdAt);
      if (!key) continue;
      const entry = ensureMonth(key);
      entry.orderCount += 1;
      entry.sales += getOrderRevenue(o);
    }

    for (const e of expenses) {
      const key = getMonthKey(e.created_at || e.createdAt);
      if (!key) continue;
      const entry = ensureMonth(key);
      entry.expenses += Number(e.amount) || 0;
    }

    return Array.from(map.values())
      .map((item) => ({
        ...item,
        profit: item.sales - item.expenses,
      }))
      .sort((a, b) => b.key.localeCompare(a.key));
  }, [orders, expenses, lang]);

  const [selectedMonth, setSelectedMonth] = useState('');

  useEffect(() => {
    if (monthlyRows.length === 0) {
      if (selectedMonth !== '') setSelectedMonth('');
      return;
    }
    const exists = monthlyRows.some((m) => m.key === selectedMonth);
    if (!exists) {
      setSelectedMonth(monthlyRows[0].key);
    }
  }, [monthlyRows, selectedMonth]);

  const selectedMonthStats = useMemo(() => {
    const found = monthlyRows.find((m) => m.key === selectedMonth);
    if (found) return found;
    return {
      key: '',
      label: '-',
      orderCount: 0,
      sales: 0,
      expenses: 0,
      profit: 0,
    };
  }, [monthlyRows, selectedMonth]);

  const getOrderPaidAmount = (order) => {
    const totalVal = Number(order.total) || 0;
    if (order.paymentStatus === 'paid') return totalVal;
    return Math.min(totalVal, Math.max(0, Number(order.amountPaid) || 0));
  };

  const staffList = ['All', ...new Set(orders.map((o) => o.staffName || t.unknown))];

  const filteredOrders = useMemo(() => {
    const now = new Date();
    return orders.filter((o) => {
      const matchesStaff = filterStaff === 'All' || (o.staffName || t.unknown) === filterStaff;

      let matchesDate = true;
      if (filterDate === 'Today') {
        matchesDate = isSameDay(o.createdAt, now);
      } else if (filterDate === 'This Month') {
        matchesDate = isSameMonth(o.createdAt, now);
      }

      return matchesStaff && matchesDate;
    });
  }, [orders, filterStaff, filterDate, t.unknown]);

  // Total Sales (Filter) — cash actually received (excludes pending)
  const totalIncome = useMemo(
    () => filteredOrders.reduce((s, o) => s + getOrderRevenue(o), 0),
    [filteredOrders]
  );

  const filteredExpenses = useMemo(() => {
    const now = new Date();
    return expenses
      .filter((e) => {
        const rawDate = e.created_at || e.createdAt;
        if (filterDate === 'Today') return isSameDay(rawDate, now);
        if (filterDate === 'This Month') return isSameMonth(rawDate, now);
        return true;
      })
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
  }, [expenses, filterDate]);

  // Today's Sales & This Month — cash actually received
  const { todaySales, monthSales } = useMemo(() => {
    const now = new Date();

    const todayTotal = orders
      .filter((o) => isSameDay(o.createdAt, now))
      .reduce((s, o) => s + getOrderRevenue(o), 0);

    const monthTotal = orders
      .filter((o) => isSameMonth(o.createdAt, now))
      .reduce((s, o) => s + getOrderRevenue(o), 0);

    return {
      todaySales: todayTotal,
      monthSales: monthTotal,
    };
  }, [orders]);

  const { collectedCash, pendingBalance } = useMemo(() => {
    let cash = 0;
    let due = 0;
    for (const o of filteredOrders) {
      const totalVal = Number(o.total) || 0;
      const paidVal = getOrderPaidAmount(o);
      if (o.status !== 'pending') cash += paidVal;
      due += Math.max(0, totalVal - paidVal);
    }
    return { collectedCash: cash, pendingBalance: due };
  }, [filteredOrders]);

  const openEditModal = (order) => {
    const totalVal = Number(order.total) || 0;
    const paidVal = getOrderPaidAmount(order);
    const derivedStatus =
      order.paymentStatus ||
      (paidVal >= totalVal && totalVal > 0 ? 'paid' : paidVal > 0 ? 'partial' : 'unpaid');

    setEditingOrder(order);
    setEditForm({
      customerName: order.customerName || '',
      phone: order.phone || '',
      total: String(totalVal),
      amountPaid: String(paidVal),
      paymentStatus: derivedStatus,
    });
  };

  const closeEditModal = () => {
    setEditingOrder(null);
    setSavingOrder(false);
  };

  const handleStatusChange = (nextStatus) => {
    const totalNum = Math.max(0, Number(editForm.total) || 0);
    if (nextStatus === 'paid') {
      setEditForm((prev) => ({
        ...prev,
        paymentStatus: 'paid',
        amountPaid: String(totalNum),
      }));
    } else if (nextStatus === 'unpaid') {
      setEditForm((prev) => ({
        ...prev,
        paymentStatus: 'unpaid',
        amountPaid: '0',
      }));
    } else {
      setEditForm((prev) => ({
        ...prev,
        paymentStatus: 'partial',
      }));
    }
  };

  const handleSaveOrderEdit = async (e) => {
    e.preventDefault();
    if (!editingOrder || savingOrder) return;

    const totalNum = Math.max(0, Number(editForm.total) || 0);
    let paidNum = Math.max(0, Number(editForm.amountPaid) || 0);
    let status = editForm.paymentStatus;

    if (status === 'paid') {
      paidNum = totalNum;
    } else if (status === 'unpaid') {
      paidNum = 0;
    } else {
      paidNum = Math.min(totalNum, paidNum);
      status =
        paidNum >= totalNum && totalNum > 0
          ? 'paid'
          : paidNum > 0
          ? 'partial'
          : 'unpaid';
    }

    const balanceNum = Math.max(0, totalNum - paidNum);

    const patchPayload = {
      customerName: editForm.customerName.trim(),
      phone: editForm.phone.trim(),
      total: totalNum,
      amountPaid: paidNum,
      balance: balanceNum,
      paymentStatus: status,
    };

    if (typeof onUpdateOrder !== 'function') {
      closeEditModal();
      return;
    }

    setSavingOrder(true);
    try {
      await onUpdateOrder(editingOrder.id, patchPayload);
      closeEditModal();
    } catch (_err) {
      setSavingOrder(false);
    }
  };

  const handleDeleteClick = async (order) => {
    if (!isAdmin || !onDeleteOrder || deletingId) return;
    const confirmed = window.confirm(t.confirmDelete(order.id, order.customerName));
    if (!confirmed) return;

    setDeletingId(order.id);
    try {
      await onDeleteOrder(order.id);
    } finally {
      setDeletingId(null);
    }
  };

  const showActionColumn =
    isAdmin && (typeof onUpdateOrder === 'function' || typeof onDeleteOrder === 'function');

  const handlePrintReport = () => {
    const rowsHtml = filteredOrders
      .map(
        (o) => `
      <tr>
        <td>${o.id}</td>
        <td>${new Date(o.createdAt).toLocaleDateString()}</td>
        <td>${o.customerName}</td>
        <td>${o.staffName || t.unknown}</td>
        <td style="text-align:right;">TZS ${(Number(o.total) || 0).toLocaleString()}</td>
      </tr>
    `
      )
      .join('');

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Sales Report - ZAMC Dry Cleaners</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1, h2 { text-align: center; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            .summary { margin-top: 30px; font-size: 14px; }
            .summary div { margin-bottom: 5px; }
            @media print {
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <h1>ZAMC Dry Cleaners</h1>
          <h2>Sales Report</h2>
          <p style="text-align:center;">
            Filter: <strong>${filterStaff === 'All' ? t.allStaff : filterStaff}</strong> | 
            Date: <strong>${filterDate === 'Today' ? t.today : filterDate === 'This Month' ? t.thisMonthFilter : t.allTime}</strong>
          </p>
          <table>
            <thead>
              <tr>
                <th>${t.colOrderId}</th>
                <th>${t.colDate}</th>
                <th>${t.colCustomer}</th>
                <th>${t.colProcessedBy}</th>
                <th style="text-align:right;">${t.colAmount}</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
          
          <div class="summary">
            <h3>Summary</h3>
            <div><strong>${t.filteredSummaryOrders}:</strong> ${filteredOrders.length}</div>
            <div><strong>${t.filteredSummarySales}:</strong> TZS ${totalIncome.toLocaleString()}</div>
            <div><strong>${t.filteredSummaryPaid}:</strong> TZS ${collectedCash.toLocaleString()}</div>
            <div><strong>${t.filteredSummaryBalance}:</strong> TZS ${pendingBalance.toLocaleString()}</div>
          </div>
          
          <p style="text-align: center; margin-top: 40px; font-size: 12px; color: #555;">
            Generated on ${new Date().toLocaleString()}
          </p>

          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div>
      <div className="row g-4 mb-4">
        <div className="col-12 col-sm-6 col-md-3">
          <div className="custom-card h-100 d-flex align-items-center justify-content-between p-3">
            <div>
              <p className="text-muted fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>{t.todaySales}</p>
              <h2 className="mb-0 fw-bold">TZS {todaySales.toLocaleString()}</h2>
            </div>
            <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-md-3">
          <div className="custom-card h-100 d-flex align-items-center justify-content-between p-3">
            <div>
              <p className="text-muted fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>{t.thisMonth}</p>
              <h2 className="mb-0 fw-bold">TZS {monthSales.toLocaleString()}</h2>
            </div>
            <div className="bg-info bg-opacity-10 text-info rounded-circle d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
              </svg>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-md-3">
          <div className="custom-card h-100 d-flex align-items-center justify-content-between p-3">
            <div>
              <p className="text-muted fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>{t.totalIncomeFilter}</p>
              <h2 className="mb-0 fw-bold text-success">+ TZS {totalIncome.toLocaleString()}</h2>
            </div>
            <div className="bg-success bg-opacity-10 text-success rounded-circle d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                <polyline points="17 6 23 6 23 12"></polyline>
              </svg>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-md-3">
          <div className="custom-card h-100 d-flex align-items-center justify-content-between p-3">
            <div className="flex-grow-1">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <p className="text-muted fw-semibold mb-0" style={{ fontSize: '0.85rem' }}>{t.monthlyNetProfit}</p>
              </div>
              <h2 className={`mb-0 fw-bold ${selectedMonthStats.profit >= 0 ? 'text-success' : 'text-danger'}`}>
                TZS {selectedMonthStats.profit.toLocaleString()}
              </h2>
              <div className="text-muted mt-1" style={{ fontSize: '0.7rem' }}>
                {t.monthlySalesLabel}: TZS {selectedMonthStats.sales.toLocaleString()} • {t.monthlyExpensesLabel}: TZS {selectedMonthStats.expenses.toLocaleString()}
              </div>
            </div>
            <div className="bg-warning bg-opacity-10 text-warning rounded-circle d-flex align-items-center justify-content-center ms-2" style={{ width: '48px', height: '48px', flexShrink: 0 }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="16"></line>
                <line x1="8" y1="12" x2="16" y2="12"></line>
              </svg>
            </div>
          </div>
        </div>
      </div>

      <div className="custom-card mb-4">
        <div
          className={isCashOpen ? 'mb-3 pb-2 border-bottom' : 'mb-0'}
          style={{ cursor: 'pointer', userSelect: 'none' }}
          onClick={() => toggleSection('cash')}
        >
          <h6 className="fw-bold mb-0">
            {t.paymentBreakdownTitle}{' '}
            <span className="ms-1 text-muted">{isCashOpen ? '▾' : '▸'}</span>
          </h6>
          <p className="text-muted small mb-0">{t.paymentBreakdownSub}</p>
        </div>

        {isCashOpen && (
          <div className="row g-3">
            <div className="col-4">
              <div className="p-3 rounded-3 border bg-success bg-opacity-10 border-success-subtle h-100">
                <div className="small fw-semibold text-muted">{t.collectedCash}</div>
                <div className="fs-5 fw-bold text-success mt-1">
                  TZS {collectedCash.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="col-4">
              <div className="p-3 rounded-3 border bg-danger bg-opacity-10 border-danger-subtle h-100">
                <div className="small fw-semibold text-muted">{t.pendingBalance}</div>
                <div className="fs-5 fw-bold text-danger mt-1">
                  TZS {pendingBalance.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="col-4">
              <div className="p-3 rounded-3 border bg-warning bg-opacity-10 border-warning-subtle h-100">
                <div className="small fw-semibold text-muted">{t.totalExpensesAll}</div>
                <div className="fs-5 fw-bold text-warning-emphasis mt-1">
                  TZS {filteredExpenses.toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="custom-card mb-4">
        <div
          className={`d-flex flex-wrap justify-content-between align-items-center gap-2 ${
            isTrackerOpen ? 'mb-3' : 'mb-0'
          }`}
        >
          <div
            style={{ cursor: 'pointer', userSelect: 'none' }}
            onClick={() => toggleSection('tracker')}
          >
            <h5 className="fw-bold mb-0">
              {t.monthlyTrackerTitle}{' '}
              <span className="ms-1 text-muted">{isTrackerOpen ? '▾' : '▸'}</span>
            </h5>
            <p className="text-muted small mb-0">{t.monthlyTrackerSub}</p>
          </div>

          {isTrackerOpen && monthlyRows.length > 0 && (
            <div className="d-flex align-items-center gap-2">
              <label className="small fw-semibold text-muted mb-0">{t.selectMonthLabel}:</label>
              <select
                className="form-control-custom w-auto py-1 fw-semibold"
                style={{ fontSize: '0.85rem' }}
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              >
                {monthlyRows.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {isTrackerOpen && (
          <div className="table-responsive" style={{ maxHeight: '300px', overflowY: 'auto' }}>
            <table className="table-custom">
              <thead>
                <tr>
                  <th>{t.colMonth}</th>
                  <th className="text-center">{t.colOrdersCount}</th>
                  <th className="text-end">{t.colMonthlySales}</th>
                  <th className="text-end">{t.colMonthlyExpenses}</th>
                  <th className="text-end">{t.colMonthlyProfit}</th>
                </tr>
              </thead>
              <tbody>
                {monthlyRows.map((m) => {
                  const isProfit = m.profit >= 0;
                  const isSelected = m.key === selectedMonth;
                  return (
                    <tr
                      key={m.key}
                      onClick={() => setSelectedMonth(m.key)}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: isSelected ? 'rgba(13, 110, 253, 0.06)' : undefined,
                      }}
                    >
                      <td className="fw-bold">
                        {m.label}{' '}
                        {isSelected && (
                          <span className="badge bg-primary bg-opacity-10 text-primary ms-1">
                            ✓
                          </span>
                        )}
                      </td>
                      <td className="text-center">
                        <span className="badge bg-light text-dark border">{m.orderCount}</span>
                      </td>
                      <td className="text-end fw-semibold">TZS {m.sales.toLocaleString()}</td>
                      <td className="text-end text-warning-emphasis fw-semibold">
                        TZS {m.expenses.toLocaleString()}
                      </td>
                      <td className={`text-end fw-bold ${isProfit ? 'text-success' : 'text-danger'}`}>
                        {isProfit ? '+' : ''}TZS {m.profit.toLocaleString()}{' '}
                        <span
                          className={`badge ms-1 ${
                            isProfit
                              ? 'bg-success bg-opacity-10 text-success'
                              : 'bg-danger bg-opacity-10 text-danger'
                          }`}
                        >
                          {isProfit ? t.profitLabel : t.lossLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {monthlyRows.length === 0 && (
                  <tr>
                    <td colSpan="5" className="text-center py-4 text-muted">
                      {t.noMonthlyData}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="custom-card mb-4">
        <div
          className={`d-flex flex-wrap justify-content-between align-items-center gap-2 ${
            isReportOpen ? 'mb-3' : 'mb-0'
          }`}
        >
          <h5
            className="fw-bold mb-0"
            style={{ cursor: 'pointer', userSelect: 'none' }}
            onClick={() => toggleSection('report')}
          >
            {t.salesReport} <span className="ms-1 text-muted">{isReportOpen ? '▾' : '▸'}</span>
          </h5>

          <div className="d-flex flex-wrap gap-2 gap-sm-3 align-items-center">
            <select
              className="form-control-custom w-auto"
              value={filterStaff}
              onChange={(e) => setFilterStaff(e.target.value)}
            >
              {staffList.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? t.allStaff : s}
                </option>
              ))}
            </select>
            <select
              className="form-control-custom w-auto"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
            >
              <option value="Today">{t.today}</option>
              <option value="This Month">{t.thisMonthFilter}</option>
              <option value="All Time">{t.allTime}</option>
            </select>
            {isReportOpen && (
              <button 
                className="btn btn-sm btn-outline-dark fw-bold" 
                onClick={handlePrintReport}
              >
                🖨️ {t.printReport}
              </button>
            )}
          </div>
        </div>

        {isReportOpen && (
          <>
            <div className="row g-2 p-3 mb-3 bg-light rounded border">
              <div className="col-6 col-md-3">
                <div className="text-muted small">{t.filteredSummaryOrders}</div>
                <div className="fw-bold text-dark">{filteredOrders.length}</div>
              </div>
              <div className="col-6 col-md-3">
                <div className="text-muted small">{t.filteredSummarySales}</div>
                <div className="fw-bold text-primary">TZS {totalIncome.toLocaleString()}</div>
              </div>
              <div className="col-6 col-md-3">
                <div className="text-muted small">{t.filteredSummaryPaid}</div>
                <div className="fw-bold text-success">TZS {collectedCash.toLocaleString()}</div>
              </div>
              <div className="col-6 col-md-3">
                <div className="text-muted small">{t.filteredSummaryBalance}</div>
                <div className="fw-bold text-danger">TZS {pendingBalance.toLocaleString()}</div>
              </div>
            </div>

            <div className="table-responsive" style={{ maxHeight: '340px', overflowY: 'auto' }}>
              <table className="table-custom">
                <thead>
                  <tr>
                    <th>{t.colOrderId}</th>
                    <th>{t.colDate}</th>
                    <th>{t.colCustomer}</th>
                    <th>{t.colProcessedBy}</th>
                    <th className="text-end">{t.colAmount}</th>
                    {showActionColumn && <th className="text-end">{t.colAction}</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="fw-bold text-primary">{o.id}</td>
                      <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                      <td>{o.customerName}</td>
                      <td>
                        <span className="badge bg-light text-dark border">
                          {o.staffName || t.unknown}
                        </span>
                      </td>
                      <td className="text-end fw-bold">
                        TZS {(Number(o.total) || 0).toLocaleString()}
                      </td>
                      {showActionColumn && (
                        <td className="text-end">
                          <div className="d-inline-flex gap-1">
                            {typeof onUpdateOrder === 'function' && (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-primary py-0 px-2"
                                title={t.editTitle}
                                disabled={deletingId === o.id}
                                onClick={() => openEditModal(o)}
                              >
                                ✏️
                              </button>
                            )}
                            {typeof onDeleteOrder === 'function' && (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger py-0 px-2"
                                title={t.deleteTitle}
                                disabled={deletingId === o.id}
                                onClick={() => handleDeleteClick(o)}
                              >
                                {deletingId === o.id ? '…' : '🗑️'}
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan={showActionColumn ? '6' : '5'} className="text-center py-4 text-muted">
                        {t.noSales}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {editingOrder && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.45)', zIndex: 3000, overflowY: 'auto' }}
        >
          <div className="bg-white rounded-3 shadow-lg p-4 w-100 my-auto" style={{ maxWidth: '460px' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">
                {t.modalTitle} #{editingOrder.id}
              </h5>
              <button
                type="button"
                className="btn-close"
                onClick={closeEditModal}
                disabled={savingOrder}
              />
            </div>

            <form onSubmit={handleSaveOrderEdit}>
              <div className="mb-3">
                <label className="form-label small fw-semibold">{t.customerNameLabel}</label>
                <input
                  type="text"
                  className="form-control"
                  value={editForm.customerName}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, customerName: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label small fw-semibold">{t.phoneLabel}</label>
                <input
                  type="text"
                  className="form-control"
                  value={editForm.phone}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, phone: e.target.value }))
                  }
                />
              </div>

              <div className="row g-2 mb-3">
                <div className="col-6">
                  <label className="form-label small fw-semibold">{t.totalLabel}</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={editForm.total}
                    onChange={(e) => {
                      const nextTotal = e.target.value;
                      setEditForm((prev) => ({
                        ...prev,
                        total: nextTotal,
                        amountPaid:
                          prev.paymentStatus === 'paid'
                            ? String(Math.max(0, Number(nextTotal) || 0))
                            : prev.amountPaid,
                      }));
                    }}
                    required
                  />
                </div>

                <div className="col-6">
                  <label className="form-label small fw-semibold">{t.paidLabel}</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={editForm.amountPaid}
                    disabled={editForm.paymentStatus === 'paid'}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        amountPaid: e.target.value,
                        paymentStatus: 'partial',
                      }))
                    }
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label small fw-semibold">{t.statusLabel}</label>
                <select
                  className="form-select"
                  value={editForm.paymentStatus}
                  onChange={(e) => handleStatusChange(e.target.value)}
                >
                  <option value="paid">{t.statusPaid}</option>
                  <option value="partial">{t.statusPartial}</option>
                  <option value="unpaid">{t.statusUnpaid}</option>
                </select>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={closeEditModal}
                  disabled={savingOrder}
                >
                  {t.cancel}
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingOrder}>
                  {savingOrder ? t.saving : t.saveChanges}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}