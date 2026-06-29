//- React Ecosystem
import { useState } from 'react';
import { Link } from 'react-router';

//- TanStack Query
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

//- Globals
import { server, isAdmin, canPerformActions } from '@lib/index.js';

//- PDF Generation
import jsPDF from 'jspdf';
import 'jspdf-autotable';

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
  FileDown,
} from 'lucide-react';

//- Constants
const FMT = {
  money: new Intl.NumberFormat('en-US'),
  date: new Intl.DateTimeFormat('ar-EG', { dateStyle: 'long' }),
};

const statusMap = {
  paid: {
    label: 'مدفوع',
    icon: CheckCircle,
    className: 'paid',
  },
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
  const [selectedSection, setSelectedSection] = useState('schedule'); // 'schedule' or 'total'
  const [scheduleFilter, setScheduleFilter] = useState('all'); // 'all', 'overdue', 'due', 'future'
  const [purposeFilter, setPurposeFilter] = useState('all'); // for total section
  const [propertyFilter, setPropertyFilter] = useState('all'); // for total section
  
  // Date range filter for total section
  const today = new Date();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const [startDate, setStartDate] = useState(firstDayOfMonth.toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(lastDayOfMonth.toISOString().split('T')[0]);
  
  const userIsAdmin = isAdmin();
  const userCanAct = canPerformActions();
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

  // Mark payment as paid mutation
  const markPaidMutation = useMutation({
    mutationFn: async ({ paymentId, amount, date }) => {
      const response = await server.patch(`payments/${paymentId}`, {
        actual: {
          amount: amount,
          date: date || new Date().toISOString()
        }
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['payments']);
    },
    onError: (error) => {
      alert('فشل تسجيل الدفع: ' + (error.response?.data?.message || error.message));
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

  const handleMarkPaid = (payment) => {
    const amount = payment.due.amount;
    if (window.confirm(`هل تريد تسجيل دفع بقيمة ${FMT.money.format(amount)} ج.م؟`)) {
      markPaidMutation.mutate({
        paymentId: payment._id,
        amount: amount,
        date: new Date().toISOString()
      });
    }
  };

  // Export to PDF function
  const handleExportPDF = () => {
    // Create a printable version
    const printWindow = window.open('', '_blank');
    const currentDate = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    const sectionTitles = {
      'schedule': 'المدفوعات المطلوبة',
      'total': 'المدفوعات العامة'
    };
    const sectionTitle = sectionTitles[selectedSection];
    
    // Build filter description
    let filterDescription = '';
    if (selectedSection === 'schedule' && scheduleFilter !== 'all') {
      const filterLabels = {
        'overdue': 'المتأخرة',
        'due': 'المستحقة',
        'future': 'القادمة'
      };
      filterDescription = ` - ${filterLabels[scheduleFilter]}`;
    } else if (selectedSection === 'total') {
      if (purposeFilter !== 'all') {
        const purposeLabel = purposeOptions.find(opt => opt.value === purposeFilter)?.label || '';
        filterDescription = ` - ${purposeLabel}`;
      }
      
      if (propertyFilter !== 'all') {
        const propertyName = properties.find(p => p._id === propertyFilter)?.name || '';
        filterDescription += ` - ${propertyName}`;
      }
    }
    
    const htmlContent = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>تقرير المدفوعات - ${sectionTitle}</title>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            padding: 2rem;
            direction: rtl;
            background: white;
          }
          .header {
            text-align: center;
            margin-bottom: 2rem;
            border-bottom: 2px solid #3b82f6;
            padding-bottom: 1rem;
          }
          .header h1 {
            color: #1e293b;
            font-size: 1.8rem;
            margin-bottom: 0.5rem;
          }
          .header p {
            color: #64748b;
            font-size: 0.95rem;
          }
          .meta-info {
            display: flex;
            justify-content: space-between;
            margin-bottom: 1.5rem;
            padding: 1rem;
            background: #f8fafc;
            border-radius: 8px;
          }
          .meta-item {
            color: #475569;
          }
          .meta-item strong {
            color: #1e293b;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 2rem;
          }
          th, td {
            padding: 0.75rem;
            text-align: right;
            border: 1px solid #e2e8f0;
          }
          th {
            background: #f1f5f9;
            font-weight: 600;
            color: #1e293b;
            font-size: 0.875rem;
          }
          td {
            color: #475569;
            font-size: 0.85rem;
          }
          tr:nth-child(even) {
            background: #f8fafc;
          }
          .status-badge {
            display: inline-block;
            padding: 0.25rem 0.5rem;
            border-radius: 4px;
            font-size: 0.75rem;
            font-weight: 600;
          }
          .status-overdue {
            background: #fee2e2;
            color: #991b1b;
          }
          .status-due {
            background: #fef3c7;
            color: #92400e;
          }
          .status-future {
            background: #dbeafe;
            color: #1e40af;
          }
          .footer {
            margin-top: 2rem;
            padding-top: 1rem;
            border-top: 1px solid #e2e8f0;
            text-align: center;
            color: #94a3b8;
            font-size: 0.75rem;
          }
          @media print {
            body {
              padding: 1rem;
            }
            .no-print {
              display: none;
            }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>تقرير المدفوعات</h1>
          <p>${sectionTitle}${filterDescription}</p>
        </div>
        
        <div class="meta-info">
          <div class="meta-item">
            <strong>تاريخ التقرير:</strong> ${currentDate}
          </div>
          <div class="meta-item">
            <strong>عدد المدفوعات:</strong> ${filteredPayments.length}
          </div>
        </div>
        
        <table>
          <thead>
            <tr>
              <th>العقار والوحدة</th>
              <th>المستأجر</th>
              <th>تاريخ الاستحقاق</th>
              <th>القيمة</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            ${filteredPayments.map(payment => {
              const status = getPaymentStatus(payment);
              const statusLabels = {
                'overdue': 'متأخر',
                'due': 'مستحق',
                'future': 'قادم'
              };
              
              return `
                <tr>
                  <td>${payment.contract?.unit?.property?.name || 'غير محدد'} - ${payment.contract?.unit?.name || (payment.contract?.unit?.position?.number != null ? `وحدة ${payment.contract.unit.position.number}` : 'غير محدد')}</td>
                  <td>${payment.contract?.client || 'غير محدد'}</td>
                  <td>${FMT.date.format(new Date(payment.due.date))}</td>
                  <td>${FMT.money.format(
                    payment.due.amount + (payment.extras?.reduce((sum, e) => sum + (e.amount || 0), 0) || 0)
                  )} ج.م</td>
                  <td><span class="status-badge status-${status}">${statusLabels[status]}</span></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
        
        <div class="footer">
          تم إنشاء هذا التقرير بواسطة نظام مرتب - ${currentDate}
        </div>
        
        <div class="no-print" style="text-align: center; margin-top: 2rem;">
          <button onclick="window.print()" style="padding: 0.75rem 2rem; background: #3b82f6; color: white; border: none; border-radius: 6px; font-size: 1rem; cursor: pointer; margin-left: 1rem;">
            طباعة / حفظ كـ PDF
          </button>
          <button onclick="window.close()" style="padding: 0.75rem 2rem; background: #64748b; color: white; border: none; border-radius: 6px; font-size: 1rem; cursor: pointer;">
            إغلاق
          </button>
        </div>
      </body>
      </html>
    `;
    
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  // Fetch properties for the filter dropdown
  const { data: propertiesData } = useQuery({
    queryKey: ['properties-list'],
    queryFn: async () => {
      const response = await server.get('users/0/properties');
      return response.data.data.properties;
    },
  });

  // Filter properties by purpose if a purpose is selected
  const allProperties = propertiesData 
    ? userIsAdmin 
      ? propertiesData 
      : propertiesData.filter(p => p._id !== '68e12428f9907514fecb6229')
    : [];

  const properties = purposeFilter !== 'all'
    ? allProperties.filter(p => p.purpose === purposeFilter)
    : allProperties;

  // Fetch payments based on selected section
  const { data: paymentsData, isLoading } = useQuery({
    queryKey: ['payments', selectedSection, purposeFilter, propertyFilter, startDate, endDate],
    queryFn: async () => {
      if (selectedSection === 'schedule') {
        // Fetch scheduled payments (overdue, due, and future up to 3 days)
        const response = await server.get('payments/schedule');
        return response.data.data.payments;
      } else {
        // Fetch payments based on date range
        const response = await server.get(`payments/date-range?purpose=${purposeFilter}&startDate=${startDate}&endDate=${endDate}`);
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
    // For 'total' section, show all payments (paid and unpaid)
    // For other sections, filter out paid payments
    if (selectedSection !== 'total' && payment.actual) return false;

    // Filter out specific property for non-admin users
    if (!userIsAdmin) {
      const paymentPropertyId = payment.contract?.unit?.property?._id;
      if (paymentPropertyId === '68e12428f9907514fecb6229') {
        return false;
      }
    }

    // Apply schedule filter (overdue, due, future)
    if (selectedSection === 'schedule' && scheduleFilter !== 'all') {
      const status = getPaymentStatus(payment);
      if (status !== scheduleFilter) return false;
    }
    
    // Apply property filter (for both sections)
    if (propertyFilter !== 'all') {
      const paymentPropertyId = payment.contract?.unit?.property?._id;
      if (paymentPropertyId !== propertyFilter) return false;
    }

    // Apply purpose filter (for both sections)
    if (purposeFilter !== 'all') {
      const paymentPurpose = payment.purpose;
      if (paymentPurpose !== purposeFilter) return false;
    }
    
    return true;
  });

  // Calculate summary based on filtered payments
  const summary = filteredPayments.reduce(
    (acc, payment) => {
      const baseAmount = payment.due?.amount || 0;
      const extrasTotal = payment.extras ? payment.extras.reduce((sum, extra) => sum + (extra.amount || 0), 0) : 0;
      const amount = baseAmount + extrasTotal;
      const status = getPaymentStatus(payment);
      
      if (status === 'overdue') acc.overdue += amount;
      if (status === 'due') acc.due += amount;
      if (status === 'future') acc.future += amount;
      
      // For total section, track paid vs unpaid
      if (selectedSection === 'total') {
        if (payment.actual) {
          acc.paid += (payment.actual.amount || amount) + extrasTotal;
        } else {
          acc.unpaid += amount;
        }
      }
      
      acc.total += amount;
      
      return acc;
    },
    { total: 0, overdue: 0, due: 0, future: 0, paid: 0, unpaid: 0 }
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
        <div className="header-actions">
          <button 
            className="export-btn"
            onClick={handleExportPDF}
            title="تصدير كـ PDF"
          >
            <FileDown size={18} strokeWidth={1.5} />
            تصدير PDF
          </button>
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
        </div>
      </header>

      {/* Selector Group - Section and Filters */}
      <div className="selector-group">
        {/* Section Selection */}
        <div className="section-selector">
          <button
            className={`section-btn ${selectedSection === 'schedule' ? 'active' : ''}`}
            onClick={() => setSelectedSection('schedule')}
          >
            <Calendar size={18} strokeWidth={1.5} />
            المدفوعات المطلوبة
          </button>
          <button
            className={`section-btn ${selectedSection === 'total' ? 'active' : ''}`}
            onClick={() => setSelectedSection('total')}
          >
            <CreditCard size={18} strokeWidth={1.5} />
            المدفوعات العامة
          </button>
        </div>

        {/* Filters */}
        <div className="filters-container">
          {selectedSection === 'schedule' ? (
            <div className="multi-filter-container">
              <div className="filter-selector">
                <button
                  className={`filter-btn ${scheduleFilter === 'all' ? 'active neutral' : ''}`}
                  onClick={() => setScheduleFilter('all')}
                >
                الكل
              </button>
              <button
                className={`filter-btn ${scheduleFilter === 'overdue' ? 'active overdue' : ''}`}
                onClick={() => setScheduleFilter('overdue')}
              >
                <AlertCircle size={16} strokeWidth={1.5} />
                المتأخرة
              </button>
              <button
                className={`filter-btn ${scheduleFilter === 'due' ? 'active due' : ''}`}
                onClick={() => setScheduleFilter('due')}
              >
                <Clock size={16} strokeWidth={1.5} />
                المستحقة
              </button>
              <button
                className={`filter-btn ${scheduleFilter === 'future' ? 'active future' : ''}`}
                onClick={() => setScheduleFilter('future')}
              >
                <Calendar size={16} strokeWidth={1.5} />
                القادمة
              </button>
            </div>
            
            <div className="filter-selector">
              <button
                className={`filter-btn ${purposeFilter === 'all' ? 'active neutral' : ''}`}
                onClick={() => {
                  setPurposeFilter('all');
                  setPropertyFilter('all');
                }}
              >
                <Filter size={16} strokeWidth={1.5} />
                الكل
              </button>
              {purposeOptions.map(option => (
                <button
                  key={option.value}
                  className={`filter-btn ${purposeFilter === option.value ? 'active purpose' : ''}`}
                  onClick={() => {
                    setPurposeFilter(option.value);
                    setPropertyFilter('all');
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
            
            {properties.length > 0 && (
              <div className="filter-selector">
                <button
                  className={`filter-btn ${propertyFilter === 'all' ? 'active neutral' : ''}`}
                  onClick={() => setPropertyFilter('all')}
                >
                  <Building2 size={16} strokeWidth={1.5} />
                  الكل
                </button>
                {properties.map(property => (
                  <button
                    key={property._id}
                    className={`filter-btn ${propertyFilter === property._id ? 'active property' : ''}`}
                    onClick={() => setPropertyFilter(property._id)}
                  >
                    {property.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="multi-filter-container">
            <div className="filter-selector date-range-selector">
              <div className="date-input-group">
                <label htmlFor="start-date">من تاريخ:</label>
                <input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="date-input"
                />
              </div>
              <div className="date-input-group">
                <label htmlFor="end-date">إلى تاريخ:</label>
                <input
                  id="end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="date-input"
                />
              </div>
            </div>
            
            <div className="filter-selector">
              <button
                className={`filter-btn ${purposeFilter === 'all' ? 'active neutral' : ''}`}
                onClick={() => {
                  setPurposeFilter('all');
                  setPropertyFilter('all');
                }}
              >
                <Filter size={16} strokeWidth={1.5} />
                الكل
              </button>
              {purposeOptions.map(option => (
                <button
                  key={option.value}
                  className={`filter-btn ${purposeFilter === option.value ? 'active purpose' : ''}`}
                  onClick={() => {
                    setPurposeFilter(option.value);
                    setPropertyFilter('all');
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
            
            {properties.length > 0 && (
              <div className="filter-selector">
                <button
                  className={`filter-btn ${propertyFilter === 'all' ? 'active neutral' : ''}`}
                  onClick={() => setPropertyFilter('all')}
                >
                  <Building2 size={16} strokeWidth={1.5} />
                  الكل
                </button>
                {properties.map(property => (
                  <button
                    key={property._id}
                    className={`filter-btn ${propertyFilter === property._id ? 'active property' : ''}`}
                    onClick={() => setPropertyFilter(property._id)}
                  >
                    {property.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      </div>

      {/* Data Display Group - Stats and Table */}
      <div className="data-display-group">
        {/* Summary Cards - Only visible for admin users */}
        {userIsAdmin && (
          <section className="summary-grid">
            {selectedSection === 'total' ? (
              // Stats for "Total This Month" section
              <>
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
                <div className="summary-icon success">
                  <CheckCircle strokeWidth={1.5} />
                </div>
                <div>
                  <h2>
                    {FMT.money.format(summary.paid)} 
                    <span className="currency-eg">
                      <span className="currency-line">جنيه</span>
                      <span className="currency-line">مصري</span>
                    </span>
                  </h2>
                  <p>المدفوعات المحصلة</p>
                </div>
              </article>
              <article className="summary-card">
                <div className="summary-icon warning">
                  <AlertCircle strokeWidth={1.5} />
                </div>
                <div>
                  <h2>
                    {FMT.money.format(summary.unpaid)} 
                    <span className="currency-eg">
                      <span className="currency-line">جنيه</span>
                      <span className="currency-line">مصري</span>
                    </span>
                  </h2>
                  <p>المدفوعات المستحقة</p>
                </div>
              </article>
              <article className="summary-card">
                <div className="summary-icon info">
                  <Calendar strokeWidth={1.5} />
                </div>
                <div>
                  <h2>
                    {summary.paid > 0 ? Math.round((summary.paid / summary.total) * 100) : 0}%
                  </h2>
                  <p>نسبة التحصيل</p>
                </div>
              </article>
            </>
          ) : (
            // Stats for "Schedule" and "Required This Month" sections
            <>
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
            </>
          )}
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
                    {payment.contract?.unit?.name ||
                      (payment.contract?.unit?.position?.number != null
                        ? (payment.contract.unit.position.floor != null
                            ? `وحدة ${payment.contract.unit.position.number} - دور ${payment.contract.unit.position.floor}`
                            : `وحدة ${payment.contract.unit.position.number}`)
                        : 'غير محدد')}
                  </span>
                  <span>{payment.contract?.client || 'غير محدد'}</span>
                  <span>{FMT.date.format(new Date(payment.due.date))}</span>
                  <span className="amount-cell">
                    <div className="amount-main">
                      {FMT.money.format(
                        payment.due.amount + (payment.extras?.reduce((sum, e) => sum + (e.amount || 0), 0) || 0)
                      )} 
                      <span className="currency-eg">
                        <span className="currency-line">جنيه</span>
                        <span className="currency-line">مصري</span>
                      </span>
                    </div>
                    {payment.extras && payment.extras.length > 0 && (
                      <div className="extras-breakdown">
                        {payment.extras.map((extra, idx) => (
                          <span key={idx} className="extra-item-small">
                            {extra.name}: {FMT.money.format(extra.amount)}
                          </span>
                        ))}
                      </div>
                    )}
                  </span>
                  <span className="status-cell">
                    <StatusIcon strokeWidth={1.5} />
                    {meta.label}
                  </span>
                  <span className="actions">
                    <Link 
                      to={`/properties/${payment.contract?.unit?.property?._id}/units/${payment.contract?.unit?._id}/contracts/${payment.contract?._id}`} 
                      className="text-button"
                    >
                      تفاصيل العقد
                    </Link>
                    {userCanAct && (
                      <>
                        <button 
                          type="button" 
                          className="primary-button"
                          onClick={() => handleMarkPaid(payment)}
                          disabled={markPaidMutation.isPending}
                        >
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
                      </>
                    )}
                  </span>
                </div>
              );
            })
          )}
          {filteredPayments.length > 0 && (
            <div className="table-row totals-row">
              <span><strong>الإجمالي</strong></span>
              <span></span>
              <span></span>
              <span className="amount-cell">
                <div className="amount-main">
                  <strong>
                    {FMT.money.format(summary.total)} 
                    <span className="currency-eg">
                      <span className="currency-line">جنيه</span>
                      <span className="currency-line">مصري</span>
                    </span>
                  </strong>
                </div>
              </span>
              <span></span>
              <span></span>
            </div>
          )}
        </div>
      </section>
      </div>
    </section>
  );
}
