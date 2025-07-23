import './Home.css';
import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Link } from 'react-router';

export default function Home() {
  const [properties, setProperties] = useState([]);
  const [payments, setPayments] = useState([]); // Payments from orders
  const [orders, setOrders] = useState([]); // Orders from API
  const [propertyFilter, setPropertyFilter] = useState('all');
  const [tenantFilter, setTenantFilter] = useState('');
  const [newProperty, setNewProperty] = useState({ name: '', occupancy: '', purpose: 'سكني' });
  const [editId, setEditId] = useState(null);
  const [editProperty, setEditProperty] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);

  const refreshProperties = useCallback(async () => {
    try {
      const response = await axios.get('/api/properties');
      setProperties(response.data);
    } catch (error) {
      console.error('Error fetching properties:', error);
      alert('حدث خطأ أثناء تحميل العقارات');
    }
  }, []);

  // Fetch orders from API
  const fetchOrders = useCallback(async () => {
    try {
      const response = await axios.get('/api/orders');
      setOrders(response.data);
      
      // Transform orders into payment objects for display
      const paymentData = response.data.map(order => {
        const payment = order.payment;
        if (!payment) return null;
        
        // Get property name from the populated data
        let propertyName = 'غير معروف';
        let unitNumber = '';
        let clientName = 'غير معروف';
        
        if (payment.contract) {
          if (payment.contract.unit && payment.contract.unit.property) {
            propertyName = payment.contract.unit.property.name || 'غير معروف';
          }
          
          if (payment.contract.unit && payment.contract.unit.position) {
            unitNumber = payment.contract.unit.position.number || '';
          }
          
          clientName = payment.contract.client || 'غير معروف';
        }
        
        return {
          id: payment._id,
          orderId: order._id,
          property: propertyName,
          unit: `وحدة ${unitNumber}`,
          tenant: clientName,
          due: payment.due?.date ? new Date(payment.due.date).toISOString().slice(0, 10) : '',
          amount: payment.due?.amount || 0,
          paid: payment.paid?.date ? new Date(payment.paid.date).toISOString().slice(0, 10) : null
        };
      }).filter(item => item !== null); // Remove any null items
      
      setPayments(paymentData);
    } catch (error) {
      console.error('Error fetching orders:', error);
    }
  }, []);
  
  // Poll for new orders
  const pollOrders = useCallback(async () => {
    try {
      await axios.get('/api/orders/poll');
      // After polling, refresh the orders list
      fetchOrders();
    } catch (error) {
      console.error('Error polling orders:', error);
    }
  }, [fetchOrders]);
  
  useEffect(() => {
    refreshProperties();
    fetchOrders();
    
    // Poll for orders when the component mounts
    pollOrders();
    
    // Set up polling interval (every hour)
    const pollingInterval = setInterval(pollOrders, 60 * 60 * 1000);
    
    return () => clearInterval(pollingInterval);
  }, [refreshProperties, fetchOrders, pollOrders]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/properties', newProperty);
      setNewProperty({ name: '', occupancy: '', purpose: 'سكني' });
      setShowAddForm(false);
      await refreshProperties();
    } catch (error) {
      console.error('Error creating property:', error);
      alert('حدث خطأ أثناء إضافة العقار');
    }
  };

  const handleEdit = (property) => {
    setEditId(property._id);
    setEditProperty({ ...property });
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditProperty(prev => ({ ...prev, [name]: value }));
  };

  const handleEditSave = async (id) => {
    try {
      await axios.put(`/api/properties/${id}`, editProperty);
      setEditId(null);
      setEditProperty({});
      await refreshProperties();
    } catch (error) {
      console.error('Error updating property:', error);
      alert('حدث خطأ أثناء تحديث العقار');
    }
  };

  const handleEditCancel = () => {
    setEditId(null);
    setEditProperty({});
  };

  const handleDelete = async (id) => {
    if (window.confirm('هل أنت متأكد من حذف العقار؟')) {
      try {
        await axios.delete(`/api/properties/${id}`);
        await refreshProperties();
      } catch (error) {
        console.error('Error deleting property:', error);
        alert('حدث خطأ أثناء حذف العقار');
      }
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

  const handleMarkAsPaid = async (id) => {
    try {
      // Call API to mark payment as paid
      await axios.patch(`/api/payments/${id}/paid`, {
        date: new Date().toISOString().slice(0, 10),
        amount: payments.find(p => p.id === id)?.amount || 0,
        method: 'نقدي' // Default payment method
      });
      
      // After marking as paid, refresh the orders to update the UI
      await fetchOrders();
      
      // Show success message
      alert('تم تحديث حالة الدفع بنجاح');
    } catch (error) {
      console.error('Error marking payment as paid:', error);
      alert('حدث خطأ أثناء تحديث حالة الدفع');
    }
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
              <option value="طبي">طبي</option>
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
                <div style={{ background: '#f0f0f0', borderRadius: '0.5rem', padding: '0.5rem 0.7rem', fontSize: '0.9rem', fontWeight: 600, color: '#555', textAlign: 'center' }}>
                  العقود: {p.totalContracts || 0}
                </div>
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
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
  
  // Check if due date exists
  if (!payment.due) return '';
  
  // Calculate days until due
  const dueDate = new Date(payment.due);
  const currentDate = new Date(today);
  const diffTime = dueDate - currentDate;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (payment.due === today) return 'due';
  if (diffDays <= 3 && diffDays > 0) return 'due'; // Due within 3 days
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
            <td>{p.amount} ج.م</td>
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
