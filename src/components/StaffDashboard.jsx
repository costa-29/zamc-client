export default function StaffDashboard({ orders, user, lang }) {
  // Filter orders to only show this staff member's sales
  const myOrders = orders.filter(o => o.staffName === user.name);

  // Today's date string for comparison
  const todayStr = new Date().toDateString();

  // Only today's orders for this staff member
  const todayOrders = myOrders.filter(
    o => new Date(o.createdAt).toDateString() === todayStr
  );

  // Today's sales total
  const todaySales = todayOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);

  // Today's order count (instead of all-time)
  const totalOrdersToday = todayOrders.length;

  // --- TRANSLATIONS ---
  const texts = {
    sw: {
      mySalesToday: "Mauzo Yangu Leo",
      totalProcessedToday: "Oda Zangu Leo",
    },
    en: {
      mySalesToday: "My Sales Today",
      totalProcessedToday: "My Orders Today",
    }
  };

  const t = texts[lang] || texts.en;

  return (
    <div className="row g-4 mb-4">
      {/* Card 1 - Today Sales */}
      <div className="col-12 col-sm-6">
        <div className="custom-card h-100 d-flex align-items-center justify-content-between p-3">
          <div>
            <p className="text-muted fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>{t.mySalesToday}</p>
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

      {/* Card 2 - Today Orders Count */}
      <div className="col-12 col-sm-6">
        <div className="custom-card h-100 d-flex align-items-center justify-content-between p-3">
          <div>
            <p className="text-muted fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>{t.totalProcessedToday}</p>
            <h2 className="mb-0 fw-bold">{totalOrdersToday}</h2>
          </div>
          <div className="bg-success bg-opacity-10 text-success rounded-circle d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}