import './Home.css';
import { useState } from 'react';

// Mock data
const properties = [
  {
    id: 1,
    name: 'شقق الغروب',
    owner: 'جون دو',
    units: 8,
    occupancy: '٪75',
    location: 'سبرينغفيلد',
  },
  {
    id: 2,
    name: 'برج النور',
    owner: 'سارة علي',
    units: 12,
    occupancy: '٪90',
    location: 'الرياض',
  },
];

const initialPayments = [
  { id: 1, property: 'شقق الغروب', unit: '101', tenant: 'أليس سميث', due: '2024-06-10', amount: 1200, paid: null },
  { id: 2, property: 'شقق الغروب', unit: '102', tenant: 'بوب جونسون', due: '2024-06-15', amount: 1200, paid: null },
  { id: 3, property: 'برج النور', unit: '201', tenant: 'سارة محمد', due: '2024-06-01', amount: 1500, paid: '2024-06-01' },
  { id: 4, property: 'برج النور', unit: '202', tenant: 'خالد أحمد', due: '2024-05-28', amount: 1500, paid: null },
  { id: 5, property: 'شقق الغروب', unit: '201', tenant: 'كارول لي', due: '2024-06-09', amount: 1200, paid: null },
];

function getPaymentStatus(payment) {
  const today = new Date().toISOString().slice(0, 10);
  if (payment.paid) return 'paid';
  if (payment.due === today) return 'due';
  if (payment.due > today) return 'upcoming';
  if (payment.due < today) return 'overdue';
  return '';
}

export default function Home() {
  const [payments, setPayments] = useState(initialPayments);
  const [propertyFilter, setPropertyFilter] = useState('all');
  const [tenantFilter, setTenantFilter] = useState('');

  const today = new Date().toISOString().slice(0, 10);

  // Filtered payments
  const filteredPayments = payments.filter(p =>
    (propertyFilter === 'all' || p.property === propertyFilter) &&
    (tenantFilter === '' || p.tenant.includes(tenantFilter))
  );

  const duePayments = filteredPayments.filter(p => getPaymentStatus(p) === 'due');
  const upcomingPayments = filteredPayments.filter(p => getPaymentStatus(p) === 'upcoming');
  const overduePayments = filteredPayments.filter(p => getPaymentStatus(p) === 'overdue');

  // Mark as paid handler
  const handleMarkAsPaid = (id) => {
    setPayments(prev => prev.map(p => p.id === id ? { ...p, paid: today } : p));
  };

  return (
    <div style={{ direction: 'rtl', textAlign: 'right', fontFamily: 'Cairo, Tajawal, Arial, sans-serif', padding: '2rem' }}>
      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{ color: '#2854C5', fontWeight: 800, fontSize: '2rem', marginBottom: '1rem' }}>العقارات</h2>
        <div className="properties-grid">
          {properties.map(p => (
            <div className="property-card" key={p.id}>
              <div className="property-title">{p.name}</div>
              <div className="property-owner">المالك: {p.owner}</div>
              <div className="property-units">عدد الوحدات: {p.units}</div>
              <div className="property-occupancy">الإشغال: {p.occupancy}</div>
              <div className="property-location">الموقع: {p.location}</div>
            </div>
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
              {properties.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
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
