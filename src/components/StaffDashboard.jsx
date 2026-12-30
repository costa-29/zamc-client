export default function StaffDashboard({ orders, user, lang }) {
  // Only this staff member's orders
  const myOrders = orders.filter((o) => o.staffName === user.name);

  const todayStr = new Date().toDateString();

  // Only today's orders for this staff member
  const todayOrders = myOrders.filter(
    (o) => new Date(o.createdAt).toDateString() === todayStr
  );

  // Cash actually received (exclude pending orders; count amountPaid or full total if paid)
  const getRevenue = (o) => {
    if (o.status === 'pending') return 0;
    const totalVal = Number(o.total) || 0;
    if (o.paymentStatus === 'paid') return totalVal;
    return Math.min(totalVal, Math.max(0, Number(o.amountPaid) || 0));
  };

  const todaySales = todayOrders.reduce((s, o) => s + getRevenue(o), 0);
  const totalOrdersToday = todayOrders.length;

  const texts = {
    sw: {
      mySalesToday: 'Mauzo Yangu Leo',
      totalProcessedToday: 'Oda Zangu Leo',
    },
    en: {
      mySalesToday: 'My Sales Today',
      totalProcessedToday: 'My Orders Today',
    },
  };

  const t = texts[lang] || texts.en;

  return (
    <div className="row g-4 mb-4">
      <div className="col-12 col-sm-6">
        <div className="custom-card h-100 d-flex align-items-center justify-content-between p-3">
          <div>
            <p className="text-muted fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>
              {t.mySalesToday}
            </p>
            <h2 className="mb-0 fw-bold">TZS {todaySales.toLocaleString()}</h2>
          </div>
          <div
            className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: '48px', height: '48px' }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
          </div>
        </div>
      </div>

      <div className="col-12 col-sm-6">
        <div className="custom-card h-100 d-flex align-items-center justify-content-between p-3">
          <div>
            <p className="text-muted fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>
              {t.totalProcessedToday}
            </p>
            <h2 className="mb-0 fw-bold">{totalOrdersToday}</h2>
          </div>
          <div
            className="bg-success bg-opacity-10 text-success rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: '48px', height: '48px' }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}