import { useMemo } from 'react';

export default function PaymentBreakdownCard({ orders = [], expenses = [], lang = 'en' }) {
  const texts = {
    sw: {
      title: 'Muhtasari wa Fedha na Malipo',
      subtitle: 'Fedha iliyopokelewa taslimu dhidi ya baki inayodaiwa',
      collectedCash: 'Fedha Iliyopokelewa',
      collectedSub: 'Jumla ya malipo yaliyoingia',
      pendingBalance: 'Baki Inayodaiwa (Deni)',
      pendingSub: 'Kiasi kitakacholipwa wakati wa kuchukua',
      totalExpenses: 'Matumizi',
      expensesSub: 'Gharama zilizorekodiwa',
      netCash: 'Salio Halisi la Fedha',
      netCashSub: 'Fedha iliyopokelewa ukitoa matumizi',
    },
    en: {
      title: 'Cash vs. Unpaid Balance',
      subtitle: 'Actual cash collected vs. remaining pickup balances & expenses',
      collectedCash: 'Collected Cash',
      collectedSub: 'Payments received so far',
      pendingBalance: 'Pending Balances',
      pendingSub: 'Still owed at pickup',
      totalExpenses: 'Total Expenses',
      expensesSub: 'Recorded operating costs',
      netCash: 'Net Cash on Hand',
      netCashSub: 'Collected cash minus expenses',
    },
  };

  const t = texts[lang] || texts.en;

  const summary = useMemo(() => {
    let collected = 0;
    let pending = 0;

    for (const o of orders) {
      const total = Number(o.total) || 0;
      const paid =
        o.paymentStatus === 'paid'
          ? total
          : Math.min(total, Math.max(0, Number(o.amountPaid) || 0));
      const balance = Math.max(0, total - paid);

      collected += paid;
      pending += balance;
    }

    const expenseTotal = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const netCash = collected - expenseTotal;

    return { collected, pending, expenseTotal, netCash };
  }, [orders, expenses]);

  const cards = [
    {
      label: t.collectedCash,
      value: summary.collected,
      sub: t.collectedSub,
      colorClass: 'text-success',
      bgClass: 'bg-success bg-opacity-10 border-success-subtle',
    },
    {
      label: t.pendingBalance,
      value: summary.pending,
      sub: t.pendingSub,
      colorClass: 'text-danger',
      bgClass: 'bg-danger bg-opacity-10 border-danger-subtle',
    },
    {
      label: t.totalExpenses,
      value: summary.expenseTotal,
      sub: t.expensesSub,
      colorClass: 'text-warning-emphasis',
      bgClass: 'bg-warning bg-opacity-10 border-warning-subtle',
    },
    {
      label: t.netCash,
      value: summary.netCash,
      sub: t.netCashSub,
      colorClass: summary.netCash >= 0 ? 'text-primary' : 'text-danger',
      bgClass: 'bg-primary bg-opacity-10 border-primary-subtle',
    },
  ];

  return (
    <div className="custom-card p-3 p-md-4 mb-4">
      <div className="mb-3 pb-2 border-bottom">
        <h3 className="h6 fw-bold mb-0">{t.title}</h3>
        <p className="text-muted small mb-0">{t.subtitle}</p>
      </div>

      <div className="row g-3">
        {cards.map((item) => (
          <div className="col-sm-6 col-xl-3" key={item.label}>
            <div className={`p-3 rounded-3 border h-100 ${item.bgClass}`}>
              <div className="small fw-semibold text-muted">{item.label}</div>
              <div className={`fs-5 fw-bold mt-1 ${item.colorClass}`}>
                TZS {item.value.toLocaleString()}
              </div>
              <div className="text-muted mt-1" style={{ fontSize: '0.74rem' }}>
                {item.sub}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}