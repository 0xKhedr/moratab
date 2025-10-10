//- React Ecosystem
import { useState } from 'react';
import { Link } from 'react-router';

//- TanStack Query
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

//- Globals
import { server, isAdmin } from '@lib/index.js';

//- Assets & Styles
import './Payments.css';
import { 
  CreditCard, 
  Calendar, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  Building2,
  Home,
  Filter,
  RefreshCw,
  Trash2,
} from 'lucide-react';

//- Constants
const FMT = {
  money: new Intl.NumberFormat('en-US'),
  date: new Intl.DateTimeFormat('ar-EG', { dateStyle: 'long' }),
};

const statusMap = {
  overdue: {
    label: 'متأخر',
    icon: AlertCircle,
    className: 'overdue',
  },
  due: {
    label: 'مستحق',
    icon: Clock,
    className: 'due',
  },
  future: {
    label: 'قادم',
    icon: Calendar,
    className: 'future',
  },
};

const purposeOptions = [
  { value: 'residential', label: 'سكني' },
  { value: 'medical', label: 'طبي' },
  { value: 'commercial', label: 'تجاري' },
  { value: 'administrative', label: 'إداري' },
  { value: 'agricultural', label: 'زراعي' },
  { value: 'other', label: 'أخرى' },
];

export default function Payments() {
  const [selectedSection, setSelectedSection] = useState('schedule'); // 'schedule' or 'thisMonth'
  const [scheduleFilter, setScheduleFilter] = useState('all'); // 'all', 'overdue', 'due', 'future'
  const [purposeFilter, setPurposeFilter] = useState('medical'); // for thisMonth section
  const [propertyFilter, setPropertyFilter] = useState('all'); // for thisMonth section - property filter
  const userIsAdmin = isAdmin();
  const queryClient = useQueryClient();

  // Revise mutation - fixes all contract payments
  const reviseMutation = useMutation({
    mutationFn: async () => {
      const response = await server.post('contracts/revise');
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['payments']);
      const summary = data.data.summary;
      alert(
        `تمت مراجعة المدفوعات بنجاح!\n\n` +
        `العقود المعالجة: ${summary.contractsProcessed}\n` +
        `مدفوعات مضافة: ${summary.paymentsAdded}\n` +
        `مدفوعات محدثة: ${summary.paymentsUpdated}\n` +
        `مدفوعات محذوفة: ${summary.paymentsDeleted}\n` +
        (summary.errors.length > 0 ? `\nأخطاء: ${summary.errors.length}` : '')
      );
    },
    onError: (error) => {
      alert('فشلت عملية المراجعة: ' + (error.response?.data?.message || error.message));
    },
  });

  // Delete payment mutation
  const deletePaymentMutation = useMutation({
    mutationFn: async (paymentId) => {
      const response = await server.delete(`payments/${paymentId}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['payments']);
    },
    onError: (error) => {
      alert('فشل حذف المدفوع: ' + (error.response?.data?.message || error.message));
    },
  });

  const handleRevise = () => {
    if (window.confirm('هل أنت متأكد من مراجعة جميع المدفوعات؟\nسيتم إضافة/تحديث/حذف المدفوعات حسب الحاجة.')) {
      reviseMutation.mutate();
    }
  };

  const handleDeletePayment = (paymentId) => {
    if (window.confirm('هل أنت متأكد من حذف هذا المدفوع؟')) {
      deletePaymentMutation.mutate(paymentId);
    }
  };

  // Fetch properties for the filter dropdown
  const { data: propertiesData } = useQuery({
    queryKey: ['properties-list'],
    queryFn: async () => {
      const response = await server.get('users/0/properties');
      return response.data.data.properties;
    },
    enabled: selectedSection === 'thisMonth', // Only fetch when on thisMonth section
  });

  // Filter out specific property for non-admin users
  const properties = propertiesData 
    ? userIsAdmin 
      ? propertiesData 
      : propertiesData.filter(p => p._id !== '68e12428f9907514fecb6229')
    : [];

  // Fetch payments based on selected section
  const { data: paymentsData, isLoading } = useQuery({
    queryKey: ['payments', selectedSection, purposeFilter, propertyFilter],
    queryFn: async () => {
      if (selectedSection === 'schedule') {
        // Fetch scheduled payments (overdue, due, and future up to 3 days)
        const response = await server.get('payments/schedule');
        return response.data.data.payments;
      } else {
        // Fetch this month's payments filtered by purpose
        const response = await server.get(`payments/this-month?purpose=${purposeFilter}`);
        return response.data.data.payments;
      }
    },
  });

  const payments = paymentsData || [];

  // Calculate payment status
  const getPaymentStatus = (payment) => {
    if (payment.actual) return 'paid';
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(payment.due.date);
    dueDate.setHours(0, 0, 0, 0);
    
    const diffDays = Math.floor((dueDate - today) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'overdue';
    if (diffDays === 0) return 'due'; // Only today
    return 'future';
  };

  // Filter payments based on section and filters
  const filteredPayments = payments.filter(payment => {
    // Filter out specific property for non-admin users
    if (!userIsAdmin) {
      const paymentPropertyId = payment.contract?.unit?.property?._id;
      if (paymentPropertyId === '68e12428f9907514fecb6229') {
        return false;
      }
    }

    // For schedule section: only show unpaid payments
    if (selectedSection === 'schedule') {
      // Filter out paid payments
      if (payment.actual) return false;
      
      // Apply schedule filter (overdue, due, future)
      if (scheduleFilter !== 'all') {
        const status = getPaymentStatus(payment);
        if (status !== scheduleFilter) return false;
      }
    }
    
    // For thisMonth section: apply property filter
    if (selectedSection === 'thisMonth' && propertyFilter !== 'all') {
      const paymentPropertyId = payment.contract?.unit?.property?._id;
      if (paymentPropertyId !== propertyFilter) return false;
    }
    
    return true;
  });

  // Calculate summary based on filtered payments
  const summary = filteredPayments.reduce(
    (acc, payment) => {
      const amount = payment.due?.amount || 0;
      const status = getPaymentStatus(payment);
      
      if (status === 'overdue') acc.overdue += amount;
      if (status === 'due') acc.due += amount;
      if (status === 'future') acc.future += amount;
      acc.total += amount;
      
      return acc;
    },
    { total: 0, overdue: 0, due: 0, future: 0 }
  );

  if (isLoading) {
    return (
      <section className="payments-page">
        <div className="loading-state">
          <CreditCard size={48} strokeWidth={1} className="empty-icon" />
          <p>جاري تحميل المدفوعات...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="payments-page">
      <header className="page-header">
        <div>
          <h1>المدفوعات</h1>
          <p>متابعة ومعالجة المدفوعات المستحقة لكل عقود الإيجار.</p>
        </div>
        {userIsAdmin && (
          <button 
            className="revise-btn"
            onClick={handleRevise}
            disabled={reviseMutation.isPending}
            title="مراجعة وإصلاح جميع المدفوعات"
          >
            <RefreshCw size={18} strokeWidth={1.5} className={reviseMutation.isPending ? 'spinning' : ''} />
            {reviseMutation.isPending ? 'جاري المراجعة...' : 'مراجعة المدفوعات'}
          </button>
        )}
      </header>

      {/* Section Selection */}
      <div className="section-selector">
        <button
          className={`section-btn ${selectedSection === 'schedule' ? 'active' : ''}`}
          onClick={() => setSelectedSection('schedule')}
        >
          <Calendar size={18} strokeWidth={1.5} />
          الجدول الزمني
        </button>
        <button
          className={`section-btn ${selectedSection === 'thisMonth' ? 'active' : ''}`}
          onClick={() => setSelectedSection('thisMonth')}
        >
          <Clock size={18} strokeWidth={1.5} />
          هذا الشهر
        </button>
      </div>

      {/* Filters */}
      <div className="filters-container">
        {selectedSection === 'schedule' ? (
          <div className="filter-group">
            <Filter size={16} strokeWidth={1.5} />
            <label>عرض:</label>
            <select 
              value={scheduleFilter} 
              onChange={(e) => setScheduleFilter(e.target.value)}
              className="filter-select"
            >
              <option value="all">الكل</option>
              <option value="overdue">المتأخرة</option>
              <option value="due">المستحقة</option>
              <option value="future">القادمة</option>
            </select>
          </div>
        ) : (
          <>
            <div className="filter-group">
              <Filter size={16} strokeWidth={1.5} />
              <label>الغرض:</label>
              <select 
                value={purposeFilter} 
                onChange={(e) => setPurposeFilter(e.target.value)}
                className="filter-select"
              >
                {purposeOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <Building2 size={16} strokeWidth={1.5} />
              <label>العقار:</label>
              <select 
                value={propertyFilter} 
                onChange={(e) => setPropertyFilter(e.target.value)}
                className="filter-select"
              >
                <option value="all">جميع العقارات</option>
                {properties.map(property => (
                  <option key={property._id} value={property._id}>
                    {property.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>

      {/* Summary Cards - Only visible for admin users */}
      {userIsAdmin && (
        <section className="summary-grid">
          <article className="summary-card">
            <div className="summary-icon neutral">
              <CreditCard strokeWidth={1.5} />
            </div>
            <div>
              <h2>
                {FMT.money.format(summary.total)} 
                <span className="currency-eg">
                  <span className="currency-line">جنيه</span>
                  <span className="currency-line">مصري</span>
                </span>
              </h2>
              <p>إجمالي المدفوعات</p>
            </div>
          </article>
          <article className="summary-card">
            <div className="summary-icon warning">
              <AlertCircle strokeWidth={1.5} />
            </div>
            <div>
              <h2>
                {FMT.money.format(summary.overdue)} 
                <span className="currency-eg">
                  <span className="currency-line">جنيه</span>
                  <span className="currency-line">مصري</span>
                </span>
              </h2>
              <p>المدفوعات المتأخرة</p>
            </div>
          </article>
          <article className="summary-card">
            <div className="summary-icon info">
              <Clock strokeWidth={1.5} />
            </div>
            <div>
              <h2>
                {FMT.money.format(summary.due)} 
                <span className="currency-eg">
                  <span className="currency-line">جنيه</span>
                  <span className="currency-line">مصري</span>
                </span>
              </h2>
              <p>المستحقة اليوم</p>
            </div>
          </article>
          <article className="summary-card">
            <div className="summary-icon success">
              <Calendar strokeWidth={1.5} />
            </div>
            <div>
              <h2>
                {FMT.money.format(summary.future)} 
                <span className="currency-eg">
                  <span className="currency-line">جنيه</span>
                  <span className="currency-line">مصري</span>
                </span>
              </h2>
              <p>المدفوعات القادمة</p>
            </div>
          </article>
        </section>
      )}

      {/* Payments Table */}
      <section className="payments-table">
        <div className="table-header">
          <span>العقار والوحدة</span>
          <span>المستأجر</span>
          <span>تاريخ الاستحقاق</span>
          <span>القيمة</span>
          <span>الحالة</span>
          <span>إجراءات</span>
        </div>
        <div className="table-body">
          {filteredPayments.length === 0 ? (
            <div className="empty-state">
              <CreditCard className="empty-icon" size={48} strokeWidth={1} />
              <h3>لا توجد مدفوعات</h3>
              <p>لا توجد مدفوعات تطابق الفلاتر المحددة.</p>
            </div>
          ) : (
            filteredPayments.map((payment) => {
              const status = getPaymentStatus(payment);
              const meta = statusMap[status];
              const StatusIcon = meta.icon;

              return (
                <div key={payment._id} className={`table-row status-${meta.className}`}>
                  <span className="property-unit-cell">
                    <Building2 size={14} strokeWidth={1.5} />
                    {payment.contract?.unit?.property?.name || 'غير محدد'}
                    <span className="unit-separator">•</span>
                    <Home size={14} strokeWidth={1.5} />
                    وحدة {payment.contract?.unit?.position?.number || payment.contract?.unit?.name || 'غير محدد'}
                  </span>
                  <span>{payment.contract?.client || 'غير محدد'}</span>
                  <span>{FMT.date.format(new Date(payment.due.date))}</span>
                  <span>
                    {FMT.money.format(payment.due.amount)} 
                    <span className="currency-eg">
                      <span className="currency-line">جنيه</span>
                      <span className="currency-line">مصري</span>
                    </span>
                  </span>
                  <span className="status-cell">
                    <StatusIcon strokeWidth={1.5} />
                    {meta.label}
                  </span>
                  <span className="actions">
                    <Link to={`/contracts/${payment.contract?._id}`} className="text-button">
                      تفاصيل العقد
                    </Link>
                    <button type="button" className="primary-button">
                      تسجيل الدفع
                    </button>
                    <button 
                      type="button" 
                      className="danger-button"
                      onClick={() => handleDeletePayment(payment._id)}
                      title="حذف المدفوع"
                    >
                      <Trash2 size={16} strokeWidth={1.5} />
                    </button>
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>
    </section>
  );
}
