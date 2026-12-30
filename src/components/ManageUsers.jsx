import { useState } from 'react';

export default function ManageUsers({ users, onCreate, onDelete, onReset, onToggle, lang }) {
  const [form, setForm] = useState({ name: '', phone: '', password: '', role: 'staff' });
  const [loading, setLoading] = useState(false);
  const [isUsersOpen, setIsUsersOpen] = useState(false);

  const texts = {
    sw: {
      addStaff: 'Ongeza Mfanyakazi Mpya',
      fullName: 'Jina Kamili',
      namePlaceholder: 'Mfano: Juma Mfanyakazi',
      phone: 'Namba ya Simu (Username)',
      phonePlaceholder: 'Mfano: 0712345678',
      password: 'Nenosiri (Password)',
      pwdPlaceholder: 'Weka nenosiri',
      role: 'Wajibu (Role)',
      roleStaff: 'Mfanyakazi (Staff)',
      roleAdmin: 'Msimamizi (Admin)',
      creating: 'Inaunda...',
      createBtn: 'Unda Akaunti',
      fillAll: 'Jaza sehemu zote',
      systemUsers: 'Watumiaji wa Mfumo',
      hide: 'Ficha Jedwali ▲',
      show: 'Onyesha Jedwali ▼',
      colName: 'Jina',
      colPhone: 'Simu',
      colRole: 'Wajibu',
      colStatus: 'Hali',
      colActions: 'Vitendo',
      active: 'Inafanya kazi',
      deactivated: 'Imezimwa',
      deactivate: 'Zima',
      activate: 'Washa',
      resetPwd: 'Badili Pwd',
      delete: 'Futa',
    },
    en: {
      addStaff: 'Add New User',
      fullName: 'Full Name',
      namePlaceholder: 'e.g. Juma Staff',
      phone: 'Phone (Username)',
      phonePlaceholder: 'e.g. 0712345678',
      password: 'Password',
      pwdPlaceholder: 'Create password',
      role: 'Role',
      roleStaff: 'Staff',
      roleAdmin: 'Admin',
      creating: 'Creating...',
      createBtn: 'Create Account',
      fillAll: 'Fill all fields',
      systemUsers: 'System Users',
      hide: 'Hide Table ▲',
      show: 'Show Table ▼',
      colName: 'Name',
      colPhone: 'Phone',
      colRole: 'Role',
      colStatus: 'Status',
      colActions: 'Actions',
      active: 'Active',
      deactivated: 'Deactivated',
      deactivate: 'Deactivate',
      activate: 'Activate',
      resetPwd: 'Reset Pwd',
      delete: 'Delete',
    },
  };

  const t = texts[lang] || texts.en;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.phone || !form.password) return alert(t.fillAll);
    
    setLoading(true);
    await onCreate(form);
    setForm({ name: '', phone: '', password: '', role: 'staff' });
    setLoading(false);
  };

  return (
    <div className="row g-4 align-items-start">
      <div className="col-lg-4">
        <div className="custom-card">
          <h4 className="fw-bold mb-4">{t.addStaff}</h4>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label-custom">{t.fullName}</label>
              <input
                type="text"
                className="form-control-custom"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t.namePlaceholder}
              />
            </div>
            <div className="form-group">
              <label className="form-label-custom">{t.phone}</label>
              <input
                type="text"
                className="form-control-custom"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder={t.phonePlaceholder}
              />
            </div>
            <div className="form-group">
              <label className="form-label-custom">{t.password}</label>
              <input
                type="text"
                className="form-control-custom"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={t.pwdPlaceholder}
              />
            </div>
            
            {/* 👇 ADDED ROLE DROPDOWN HERE */}
            <div className="form-group">
              <label className="form-label-custom">{t.role}</label>
              <select
                className="form-control-custom"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="staff">{t.roleStaff}</option>
                <option value="admin">{t.roleAdmin}</option>
              </select>
            </div>

            <button type="submit" className="btn-primary-custom mt-3" disabled={loading}>
              {loading ? t.creating : t.createBtn}
            </button>
          </form>
        </div>
      </div>

      <div className="col-lg-8">
        <div className="custom-card">
          <div
            className={`d-flex justify-content-between align-items-center ${isUsersOpen ? 'mb-4' : 'mb-0'}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setIsUsersOpen(!isUsersOpen)}
          >
            <div className="d-flex align-items-center gap-3">
              <h4 className="fw-bold mb-0">{t.systemUsers}</h4>
              <span className="badge bg-light text-dark border">{users.length}</span>
            </div>
            <button type="button" className="btn btn-sm btn-outline-secondary">
              {isUsersOpen ? t.hide : t.show}
            </button>
          </div>

          {isUsersOpen && (
            <div className="table-responsive pt-3 border-top">
              <table className="table-custom mb-0">
                <thead>
                  <tr>
                    <th>{t.colName}</th>
                    <th>{t.colPhone}</th>
                    <th>{t.colRole}</th>
                    <th>{t.colStatus}</th>
                    <th className="text-end">{t.colActions}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} style={{ opacity: u.is_active ? 1 : 0.5 }}>
                      <td className="fw-bold">{u.name}</td>
                      <td>{u.phone}</td>
                      <td>
                        <span className={`badge-custom ${u.role === 'admin' ? 'badge-pending' : 'badge-collected'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td>
                        <span className={`badge-custom ${u.is_active ? 'bg-success bg-opacity-25 text-success' : 'bg-danger bg-opacity-25 text-danger'}`}>
                          {u.is_active ? t.active : t.deactivated}
                        </span>
                      </td>
                      <td className="text-end text-nowrap">
                        {u.role !== 'admin' && (
                          <>
                            <button
                              className={`btn btn-sm me-2 ${u.is_active ? 'btn-outline-warning' : 'btn-outline-success'}`}
                              onClick={() => onToggle(u.id, u.is_active)}
                            >
                              {u.is_active ? t.deactivate : t.activate}
                            </button>
                            <button className="btn btn-sm btn-outline-primary me-2" onClick={() => onReset(u.id)}>
                              {t.resetPwd}
                            </button>
                            <button className="btn btn-sm btn-outline-danger" onClick={() => onDelete(u.id)}>
                              {t.delete}
                            </button>
                          </>
                        )}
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