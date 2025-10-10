//- React Ecosystem
import { useState } from 'react';
import { Link } from 'react-router';

//- TanStack Query
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

//- Globals
import { server, isAdmin } from '@lib/index.js';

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
  Share2,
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

  // Export to PDF function
  const handleExportPDF = () => {
    // Create a printable version
    const printWindow = window.open('', '_blank');
    const currentDate = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    const sectionTitle = selectedSection === 'schedule' ? 'الجدول الزمني' : 'هذا الشهر';
    
    // Build filter description
    let filterDescription = '';
    if (selectedSection === 'schedule' && scheduleFilter !== 'all') {
      const filterLabels = {
        'overdue': 'المتأخرة',
        'due': 'المستحقة',
        'future': 'القادمة'
      };
      filterDescription = ` - ${filterLabels[scheduleFilter]}`;
    } else if (selectedSection === 'thisMonth') {
      const purposeLabel = purposeOptions.find(opt => opt.value === purposeFilter)?.label || '';
      filterDescription = ` - ${purposeLabel}`;
      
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
          ${userIsAdmin ? `
          .summary {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 1rem;
            margin-bottom: 2rem;
          }
          .summary-card {
            padding: 1rem;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            text-align: center;
          }
          .summary-card h3 {
            font-size: 0.75rem;
            color: #64748b;
            margin-bottom: 0.5rem;
            font-weight: 500;
          }
          .summary-card p {
            font-size: 1.25rem;
            font-weight: 700;
            color: #1e293b;
          }
          ` : ''}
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
        
        ${userIsAdmin ? `
        <div class="summary">
          <div class="summary-card">
            <h3>إجمالي المدفوعات</h3>
            <p>${FMT.money.format(summary.total)} ج.م</p>
          </div>
          <div class="summary-card">
            <h3>المدفوعات المتأخرة</h3>
            <p>${FMT.money.format(summary.overdue)} ج.م</p>
          </div>
          <div class="summary-card">
            <h3>المستحقة اليوم</h3>
            <p>${FMT.money.format(summary.due)} ج.م</p>
          </div>
          <div class="summary-card">
            <h3>المدفوعات القادمة</h3>
            <p>${FMT.money.format(summary.future)} ج.م</p>
          </div>
        </div>
        ` : ''}
        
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
                  <td>${payment.contract?.unit?.property?.name || 'غير محدد'} - وحدة ${payment.contract?.unit?.position?.number || payment.contract?.unit?.name || 'غير محدد'}</td>
                  <td>${payment.contract?.client || 'غير محدد'}</td>
                  <td>${FMT.date.format(new Date(payment.due.date))}</td>
                  <td>${FMT.money.format(payment.due.amount)} ج.م</td>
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

  // Share function - generates PDF and shares it
  const handleShare = async () => {
    try {
      const currentDate = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
      const sectionTitle = selectedSection === 'schedule' ? 'الجدول الزمني' : 'هذا الشهر';
      
      // Build filter description
      let filterDescription = '';
      if (selectedSection === 'schedule' && scheduleFilter !== 'all') {
        const filterLabels = {
          'overdue': 'المتأخرة',
          'due': 'المستحقة',
          'future': 'القادمة'
        };
        filterDescription = ` - ${filterLabels[scheduleFilter]}`;
      } else if (selectedSection === 'thisMonth') {
        const purposeLabel = purposeOptions.find(opt => opt.value === purposeFilter)?.label || '';
        filterDescription = ` - ${purposeLabel}`;
        
        if (propertyFilter !== 'all') {
          const propertyName = properties.find(p => p._id === propertyFilter)?.name || '';
          filterDescription += ` - ${propertyName}`;
        }
      }

      // Create PDF
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Title
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text('Payments Report', 105, 20, { align: 'center' });
      doc.text('تقرير المدفوعات', 105, 28, { align: 'center' });
      
      // Subtitle
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.text(sectionTitle + filterDescription, 105, 36, { align: 'center' });
      
      // Date and count
      doc.setFontSize(9);
      doc.setTextColor(100);
      doc.text(`Date / التاريخ: ${currentDate}`, 20, 45);
      doc.text(`Count / العدد: ${filteredPayments.length}`, 150, 45);
      
      // Reset color
      doc.setTextColor(0);
      
      // Prepare table data
      const statusLabels = {
        'overdue': 'Overdue / متأخر',
        'due': 'Due / مستحق',
        'future': 'Future / قادم'
      };

      const tableData = filteredPayments.map(payment => {
        const status = getPaymentStatus(payment);
        const dueDate = new Date(payment.due.date);
        const formattedDate = `${dueDate.getDate()}/${dueDate.getMonth() + 1}/${dueDate.getFullYear()}`;
        
        return [
          payment.contract?.unit?.property?.name || 'N/A',
          String(payment.contract?.unit?.position?.number || payment.contract?.unit?.name || 'N/A'),
          payment.contract?.client || 'N/A',
          formattedDate,
          FMT.money.format(payment.due.amount),
          statusLabels[status]
        ];
      });

      // Generate table using autoTable
      doc.autoTable({
        startY: 50,
        head: [['Property\nالعقار', 'Unit\nالوحدة', 'Tenant\nالمستأجر', 'Due Date\nالاستحقاق', 'Amount (EGP)\nالمبلغ (ج.م)', 'Status\nالحالة']],
        body: tableData,
        styles: {
          font: 'helvetica',
          fontSize: 9,
          cellPadding: 3,
          lineColor: [200, 200, 200],
          lineWidth: 0.1,
        },
        headStyles: {
          fillColor: [59, 130, 246],
          textColor: 255,
          fontSize: 9,
          fontStyle: 'bold',
          halign: 'center',
          valign: 'middle',
        },
        bodyStyles: {
          textColor: 50,
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
        columnStyles: {
          0: { cellWidth: 35, halign: 'left' }, // Property
          1: { cellWidth: 20, halign: 'center' }, // Unit
          2: { cellWidth: 30, halign: 'left' }, // Tenant
          3: { cellWidth: 25, halign: 'center' }, // Due Date
          4: { cellWidth: 25, halign: 'right' }, // Amount
          5: { cellWidth: 35, halign: 'center' }, // Status
        },
        didParseCell: function(data) {
          // Color code status column
          if (data.column.index === 5 && data.section === 'body') {
            const statusText = data.cell.text[0];
            if (statusText.includes('Overdue') || statusText.includes('متأخر')) {
              data.cell.styles.textColor = [220, 38, 38];
              data.cell.styles.fontStyle = 'bold';
            } else if (statusText.includes('Due') || statusText.includes('مستحق')) {
              data.cell.styles.textColor = [234, 179, 8];
              data.cell.styles.fontStyle = 'bold';
            } else if (statusText.includes('Future') || statusText.includes('قادم')) {
              data.cell.styles.textColor = [37, 99, 235];
              data.cell.styles.fontStyle = 'bold';
            }
          }
        },
        margin: { top: 50, right: 15, bottom: 20, left: 15 },
        didDrawPage: function(data) {
          // Footer
          const pageCount = doc.internal.getNumberOfPages();
          const currentPage = doc.internal.getCurrentPageInfo().pageNumber;
          
          doc.setFontSize(8);
          doc.setTextColor(150);
          doc.text(
            `Page ${currentPage} of ${pageCount}`,
            doc.internal.pageSize.width / 2,
            doc.internal.pageSize.height - 10,
            { align: 'center' }
          );
          doc.text('Moratab System / نظام مرتب', doc.internal.pageSize.width / 2, doc.internal.pageSize.height - 5, { align: 'center' });
        }
      });

      // Generate PDF as blob
      const pdfBlob = doc.output('blob');
      const fileName = `payments-report-${new Date().getTime()}.pdf`;

      // Try to share using Web Share API
      if (navigator.canShare && navigator.canShare({ files: [new File([pdfBlob], fileName, { type: 'application/pdf' })] })) {
        const file = new File([pdfBlob], fileName, { type: 'application/pdf' });
        await navigator.share({
          title: `Payments Report - ${sectionTitle}`,
          text: `Payments Report - ${currentDate}`,
          files: [file]
        });
      } else {
        // Fallback: Download the PDF
        const url = URL.createObjectURL(pdfBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(url);
        
        alert('تم تنزيل ملف PDF. يمكنك الآن مشاركته من مجلد التنزيلات.');
      }
    } catch (error) {
      console.error('Error sharing PDF:', error);
      alert('حدث خطأ أثناء إنشاء ملف PDF. يرجى المحاولة مرة أخرى.');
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
        <div className="header-actions">
          <button 
            className="share-btn"
            onClick={handleShare}
            title="مشاركة التقرير"
          >
            <Share2 size={18} strokeWidth={1.5} />
            مشاركة
          </button>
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
