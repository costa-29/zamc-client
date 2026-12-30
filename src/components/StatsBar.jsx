export default function StatsBar({ orders, lang }) {
  const pending = orders.filter((o) => o.status === 'pending').length;
  const ready = orders.filter((o) => o.status === 'ready').length;
  const revenue = orders.reduce((s, o) => s + o.total, 0);

  // --- TRANSLATIONS ---
  const texts = {
    sw: {
      pendingOrders: "Oda Zinazosubiri",
      readyPickup: "Tayari Kuchukuliwa",
      totalRevenue: "Jumla ya Mapato",
    },
    en: {
      pendingOrders: "Pending Orders",
      readyPickup: "Ready for Pickup",
      totalRevenue: "Total Revenue",
    }
  };

  const t = texts[lang] || texts.en;

  return (
    <div className="row g-3 mb-4">
      <div className="col-md-4">
        <div className="custom-card h-100 d-flex align-items-center justify-content-between">
          <div>
            <p className="text-muted fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>{t.pendingOrders}</p>
            <h2 className="mb-0 fw-bold">{pending}</h2>
          </div>
          <div className="bg-warning bg-opacity-10 text-warning rounded-circle d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          </div>
        </div>
      </div>
      
      <div className="col-md-4">
        <div className="custom-card h-100 d-flex align-items-center justify-content-between">
          <div>
            <p className="text-muted fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>{t.readyPickup}</p>
            <h2 className="mb-0 fw-bold">{ready}</h2>
          </div>
          <div className="bg-success bg-opacity-10 text-success rounded-circle d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          </div>
        </div>
      </div>
      
      <div className="col-md-4">
        <div className="custom-card h-100 d-flex align-items-center justify-content-between">
          <div>
            <p className="text-muted fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>{t.totalRevenue}</p>
            <h2 className="mb-0 fw-bold">TZS {revenue.toLocaleString()}</h2>
          </div>
          <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
          </div>
        </div>
      </div>
    </div>
  );
}