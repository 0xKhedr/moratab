import './Home.css';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router';

export default function Home() {
  const [properties, setProperties] = useState([]);
  const [payments, setPayments] = useState([]); // TODO: fetch real payments
  const [propertyFilter, setPropertyFilter] = useState('all');
  const [tenantFilter, setTenantFilter] = useState('');
  const [newProperty, setNewProperty] = useState({ name: '', occupancy: '', purpose: 'سكني' });
  const [editId, setEditId] = useState(null);
  const [editProperty, setEditProperty] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    axios.get('/api/properties').then(res => setProperties(res.data));
    // TODO: fetch payments from /api/payments
  }, []);

  const refreshProperties = () => {
    axios.get('/api/properties').then(res => setProperties(res.data));
  };

  const handleCreate = (e) => {
    e.preventDefault();
    axios.post('/api/properties', newProperty).then(() => {
      setNewProperty({ name: '', occupancy: '', purpose: 'سكني' });
      refreshProperties();
    });
  };

  const handleEdit = (property) => {
    setEditId(property._id);
    setEditProperty({ ...property });
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditProperty(prev => ({ ...prev, [name]: value }));
  };

  const handleEditSave = (id) => {
    axios.put(`/api/properties/${id}`, editProperty).then(() => {
      setEditId(null);
      setEditProperty({});
      refreshProperties();
    });
  };

  const handleEditCancel = () => {
    setEditId(null);
    setEditProperty({});
  };

  const handleDelete = (id) => {
    if (window.confirm('هل أنت متأكد من حذف العقار؟')) {
      axios.delete(`/api/properties/${id}`).then(refreshProperties);
    }
  };

  const today = new Date().toISOString().slice(0, 10);

  // Filtered payments (mock logic, replace with real payments)
  const filteredPayments = payments.filter(p =>
    (propertyFilter === 'all' || p.property === propertyFilter) &&
    (tenantFilter === '' || p.tenant.includes(tenantFilter))
  );

  const duePayments = filteredPayments.filter(p => getPaymentStatus(p) === 'due');
  const upcomingPayments = filteredPayments.filter(p => getPaymentStatus(p) === 'upcoming');
  const overduePayments = filteredPayments.filter(p => getPaymentStatus(p) === 'overdue');

  // Mark as paid handler (mock)
  const handleMarkAsPaid = (id) => {
    setPayments(prev => prev.map(p => p.id === id ? { ...p, paid: today } : p));
  };

  return (
    <div style={{ direction: 'rtl', textAlign: 'right', fontFamily: 'Cairo, Tajawal, Arial, sans-serif', padding: '2rem' }}>
      <section style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1rem', gap: '1rem' }}>
          <h2 style={{ color: '#2854C5', fontWeight: 800, fontSize: '2rem', margin: 0 }}>العقارات</h2>
          <button
            style={{ fontSize: '2rem', fontWeight: 700, border: 'none', background: 'none', cursor: 'pointer', color: '#2854C5', lineHeight: 1 }}
            title="إضافة عقار"
            onClick={() => setShowAddForm(f => !f)}
          >
            {showAddForm ? '×' : '+'}
          </button>
        </div>
        {showAddForm && (
          <form onSubmit={handleCreate} style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', background: '#f8f8f8', padding: '1rem', borderRadius: '0.7rem' }}>
            <input required placeholder="اسم العقار" value={newProperty.name} onChange={e => setNewProperty({ ...newProperty, name: e.target.value })} />
            <select value={newProperty.purpose} onChange={e => setNewProperty({ ...newProperty, purpose: e.target.value })}>
              <option value="سكني">سكني</option>
              <option value="تجاري">تجاري</option>
              <option value="مكتبي">مكتبي</option>
              <option value="أخرى">أخرى</option>
            </select>
            <button type="submit">إضافة عقار</button>
          </form>
        )}
        <div className="properties-grid">
          {properties.map(p => (
            editId === p._id ? (
              <div className="property-card" key={p._id}>
                <input name="name" value={editProperty.name} onChange={handleEditChange} placeholder="اسم العقار" />
                <select name="purpose" value={editProperty.purpose} onChange={handleEditChange}>
                  <option value="سكني">سكني</option>
                  <option value="تجاري">تجاري</option>
                  <option value="مكتبي">مكتبي</option>
                  <option value="أخرى">أخرى</option>
                </select>
                <button onClick={() => handleEditSave(p._id)}>حفظ</button>
                <button onClick={handleEditCancel}>إلغاء</button>
              </div>
            ) : (
              <div
                className="property-card"
                key={p._id}
                style={{
                  boxShadow: '0 2px 12px #0001',
                  borderRadius: '1rem',
                  padding: '1.5rem 1.2rem',
                  background: '#fff',
                  marginBottom: '1.2rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.7rem',
                  minWidth: 240,
                  maxWidth: 320,
                  position: 'relative',
                  borderRight: '5px solid #2854C5',
                  transition: 'box-shadow 0.2s',
                }}
              >
                <Link to={`/properties/${p._id}`} style={{ textDecoration: 'none', color: 'inherit', flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div className="property-title" style={{ fontSize: '1.3rem', fontWeight: 800, color: '#2854C5' }}>{p.name}</div>
                    <span style={{ background: '#2854C5', color: '#fff', borderRadius: '1rem', padding: '0.2rem 0.9rem', fontWeight: 700, fontSize: '1rem', marginRight: 8 }}>
                      {Array.isArray(p.units) ? p.units.length : 0} وحدة
                    </span>
                  </div>
                  <div className="property-purpose" style={{ color: '#A96424', fontWeight: 600, fontSize: '1.1rem', marginBottom: 4 }}>الغرض: {p.purpose}</div>
                </Link>
                <div style={{ marginTop: '0.7rem', display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => handleEdit(p)} style={{ borderRadius: '0.7rem', border: 'none', background: '#2854C5', color: '#fff', padding: '0.3rem 1.1rem', fontWeight: 600, cursor: 'pointer' }}>تعديل</button>
                  <button onClick={() => handleDelete(p._id)} style={{ borderRadius: '0.7rem', border: 'none', background: '#c00', color: '#fff', padding: '0.3rem 1.1rem', fontWeight: 600, cursor: 'pointer' }}>حذف</button>
                </div>
              </div>
            )
          ))}
        </div>
      </section>
      <section className="payments-section">
        <div className="payments-header">المدفوعات</div>
        <div className="payments-controls">
          <div>
            <label style={{ marginLeft: '0.5rem', fontWeight: 600 }}>العقار:</label>
            <select value={propertyFilter} onChange={e => setPropertyFilter(e.target.value)} style={{ fontSize: '1rem', padding: '0.2rem 0.7rem', borderRadius: '0.4rem', border: '1px solid #bbb', background: '#f8f8f8', direction: 'rtl' }}>
              <option value="all">الكل</option>
              {properties.map(p => <option key={p._id} value={p.name}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label style={{ marginLeft: '0.5rem', fontWeight: 600 }}>المستأجر:</label>
            <input
              type="text"
              value={tenantFilter}
              onChange={e => setTenantFilter(e.target.value)}
              placeholder="ابحث باسم المستأجر"
              style={{ fontSize: '1rem', padding: '0.2rem 0.7rem', borderRadius: '0.4rem', border: '1px solid #bbb', background: '#f8f8f8', direction: 'rtl' }}
            />
          </div>
        </div>
        <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '300px' }}>
            <h3 style={{ color: '#2854C5', fontWeight: 700, fontSize: '1.2rem' }}>المدفوعات المستحقة اليوم</h3>
            <PaymentsTable payments={duePayments} onMarkAsPaid={handleMarkAsPaid} />
          </div>
          <div style={{ flex: 1, minWidth: '300px' }}>
            <h3 style={{ color: '#A96424', fontWeight: 700, fontSize: '1.2rem' }}>المدفوعات القادمة</h3>
            <PaymentsTable payments={upcomingPayments} onMarkAsPaid={handleMarkAsPaid} />
          </div>
          <div style={{ flex: 1, minWidth: '300px' }}>
            <h3 style={{ color: '#c00', fontWeight: 700, fontSize: '1.2rem' }}>المدفوعات المتأخرة</h3>
            <PaymentsTable payments={overduePayments} onMarkAsPaid={handleMarkAsPaid} />
          </div>
        </div>
      </section>
    </div>
  );
}

function getPaymentStatus(payment) {
  const today = new Date().toISOString().slice(0, 10);
  if (payment.paid) return 'paid';
  if (payment.due === today) return 'due';
  if (payment.due > today) return 'upcoming';
  if (payment.due < today) return 'overdue';
  return '';
}

function PaymentsTable({ payments, onMarkAsPaid }) {
  if (!payments.length) return <div style={{ color: '#888', margin: '0.7rem 0' }}>لا يوجد مدفوعات</div>;
  const today = new Date().toISOString().slice(0, 10);
  return (
    <table className="payments-table">
      <thead>
        <tr>
          <th>العقار</th>
          <th>الوحدة</th>
          <th>المستأجر</th>
          <th>تاريخ الاستحقاق</th>
          <th>المبلغ</th>
          <th>إجراء</th>
        </tr>
      </thead>
      <tbody>
        {payments.map(p => (
          <tr key={p.id} className={p.paid ? 'paid' : (!p.paid && (p.due <= today)) ? 'unpaid' : ''}>
            <td>{p.property}</td>
            <td>{p.unit}</td>
            <td>{p.tenant}</td>
            <td>{p.due}</td>
            <td>{p.amount} ر.س</td>
            <td>
              {(!p.paid && (p.due <= today)) && (
                <button
                  className="mark-paid-btn"
                  onClick={() => onMarkAsPaid(p.id)}
                >
                  تم الدفع
                </button>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
