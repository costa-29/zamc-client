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
      {/* Changed col-md-4 to col-4 to keep them side-by-side on mobile */}
      <div className="col-4">
        <div className="custom-card border-start border-4 border-primary h-100">
          <h6 className="text-muted fw-bold text-uppercase mb-2" style={{ fontSize: '0.75rem' }}>{t.mySalesToday}</h6>
          <h3 className="fw-bold mb-0">TZS {todaySales.toLocaleString()}</h3>
        </div>
      </div>
      <div className="col-4">
        <div className="custom-card border-start border-4 border-info h-100">
          <h6 className="text-muted fw-bold text-uppercase mb-2" style={{ fontSize: '0.75rem' }}>{t.mySalesMonth}</h6>
          <h3 className="fw-bold mb-0">TZS {monthSales.toLocaleString()}</h3>
        </div>
      </div>
      <div className="col-4">
        <div className="custom-card border-start border-4 border-success h-100">
          <h6 className="text-muted fw-bold text-uppercase mb-2" style={{ fontSize: '0.75rem' }}>{t.totalProcessed}</h6>
          <h3 className="fw-bold mb-0">{totalOrders}</h3>
        </div>
      </div>
    </div>
  );
}