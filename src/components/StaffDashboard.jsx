export default function StaffDashboard({ orders, user, lang }) {
  // Filter orders to only show this staff member's sales
  const myOrders = orders.filter(o => o.staffName === user.name);

  // Calculate stats
  const todaySales = myOrders
    .filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString())
    .reduce((s, o) => s + o.total, 0);

  const monthSales = myOrders
    .filter(o => {
      const d = new Date(o.createdAt);
      const t = new Date();
      return d.getMonth() === t.getMonth() && d.getFullYear() === t.getFullYear();
    })
    .reduce((s, o) => s + o.total, 0);

  const totalOrders = myOrders.length;

  // --- TRANSLATIONS ---
  const texts = {
    sw: {
      mySalesToday: "Mauzo Yangu Leo",
      mySalesMonth: "Mauzo Yangu Mwezi Huu",
      totalProcessed: "Jumla ya Oda Zilizochakatwa",
    },
    en: {
      mySalesToday: "My Sales Today",
      mySalesMonth: "My Sales This Month",
      totalProcessed: "Total Orders Processed",
    }
  };

  const t = texts[lang] || texts.en;

  return (
    <div className="row g-4 mb-4">
      {/* Card 1 - Today Sales */}
      <div className="col-12 col-sm-6 col-md-4">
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

      {/* Card 2 - Month Sales */}
      <div className="col-12 col-sm-6 col-md-4">
        <div className="custom-card h-100 d-flex align-items-center justify-content-between p-3">
          <div>
            <p className="text-muted fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>{t.mySalesMonth}</p>
            <h2 className="mb-0 fw-bold">TZS {monthSales.toLocaleString()}</h2>
          </div>
          <div className="bg-info bg-opacity-10 text-info rounded-circle d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
            </svg>
          </div>
        </div>
      </div>

      {/* Card 3 - Total Orders */}
      <div className="col-12 col-sm-6 col-md-4">
        <div className="custom-card h-100 d-flex align-items-center justify-content-between p-3">
          <div>
            <p className="text-muted fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>{t.totalProcessed}</p>
            <h2 className="mb-0 fw-bold">{totalOrders}</h2>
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