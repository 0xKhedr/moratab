import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { 
  FileText, 
  MapPin, 
  Users, 
  Calendar, 
  DollarSign, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  ArrowLeft,
  Edit,
  Download,
  Printer,
  Plus,
  Trash2,
  CreditCard,
  Building2,
  User,
  Phone,
  Mail,
  Home,
  Star,
  TrendingUp
} from 'lucide-react';

// Styles
import './Contract.css';

// Dummy contract data for preview
const dummyContract = {
  _id: 'contract-1',
  contractNumber: 'C-2024-001',
  client: {
    _id: 'client-1',
    name: 'خالد يوسف أحمد',
    email: 'khalid.youssef@example.com',
    phone: '+201234567890',
    nationalId: '28901234567890',
    address: 'شارع النصر، المعادي، القاهرة'
  },
  property: {
    _id: 'property-1',
    name: 'برج النخيل السكني',
    address: 'شارع التحرير، وسط البلد، القاهرة'
  },
  unit: {
    _id: 'unit-1',
    number: '301',
    floor: 3,
    area: 140,
    purpose: 'سكني'
  },
  startDate: '2024-01-01',
  endDate: '2025-12-31',
  duration: 24, // months
  rentAmount: 7000,
  securityDeposit: 14000,
  paymentFrequency: 'monthly',
  paymentDay: 1,
  status: 'active',
  purpose: 'سكني',
  terms: [
    'يلتزم المستأجر بدفع الإيجار في الموعد المحدد',
    'يحق للمالك زيادة الإيجار بنسبة 10% سنوياً',
    'المستأجر مسؤول عن فواتير الكهرباء والمياه',
    'يُمنع التدخين داخل الوحدة',
    'يجب إخطار المالك قبل 60 يوماً من الرغبة في الإخلاء'
  ],
  createdAt: '2024-01-01',
  updatedAt: '2024-09-30'
};

// Dummy payments data
const dummyPayments = [
  {
    _id: 'payment-1',
    dueDate: '2024-01-01',
    amount: 7000,
    status: 'paid',
    paidDate: '2024-01-01',
    paidAmount: 7000,
    paymentMethod: 'bank_transfer',
    notes: 'دفعة يناير 2024'
  },
  {
    _id: 'payment-2',
    dueDate: '2024-02-01',
    amount: 7000,
    status: 'paid',
    paidDate: '2024-02-01',
    paidAmount: 7000,
    paymentMethod: 'cash',
    notes: 'دفعة فبراير 2024'
  },
  {
    _id: 'payment-3',
    dueDate: '2024-03-01',
    amount: 7000,
    status: 'paid',
    paidDate: '2024-03-02',
    paidAmount: 7000,
    paymentMethod: 'bank_transfer',
    notes: 'دفعة مارس 2024 - تم الدفع متأخر يوم واحد'
  },
  {
    _id: 'payment-4',
    dueDate: '2024-04-01',
    amount: 7000,
    status: 'overdue',
    paidDate: null,
    paidAmount: 0,
    paymentMethod: null,
    notes: 'متأخر منذ 3 أيام'
  },
  {
    _id: 'payment-5',
    dueDate: '2024-05-01',
    amount: 7000,
    status: 'pending',
    paidDate: null,
    paidAmount: 0,
    paymentMethod: null,
    notes: 'مستحق خلال أسبوع'
  }
];

// Format date helper
const formatDate = (dateString) => {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  } catch (error) {
    return dateString;
  }
};

// Format currency helper
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('ar-EG').format(amount) + ' ج.م';
};

export default function Contract() {
  const { contractId } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [showEditModal, setShowEditModal] = useState(false);

  // Using dummy data for now
  const contract = dummyContract;
  const payments = dummyPayments;

  // Calculate payment statistics
  const totalPayments = payments.length;
  const paidPayments = payments.filter(p => p.status === 'paid').length;
  const overduePayments = payments.filter(p => p.status === 'overdue').length;
  const totalPaid = payments.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.paidAmount, 0);
  const totalDue = payments.reduce((sum, p) => sum + p.amount, 0);
  const remainingAmount = totalDue - totalPaid;

  const handleBack = () => {
    navigate(-1);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    // Implement PDF download functionality
    console.log('Download contract PDF');
  };

  return (
    <div className="contract-page">
      {/* Header */}
      <div className="contract-header">
        <div className="header-main">
          <button onClick={handleBack} className="back-btn">
            <ArrowLeft strokeWidth={1.5} />
          </button>
          <div className="contract-title">
            <div className="title-row">
              <FileText className="title-icon" strokeWidth={1.5} />
              <h1>عقد إيجار #{contract.contractNumber}</h1>
              <span className={`contract-status ${contract.status}`}>
                {contract.status === 'active' ? 'نشط' : 'غير نشط'}
              </span>
            </div>
            <div className="contract-subtitle">
              <MapPin strokeWidth={1.5} />
              <span>{contract.property.name} - وحدة {contract.unit.number}</span>
            </div>
          </div>
        </div>
        <div className="header-actions">
          <button onClick={() => setShowEditModal(true)} className="edit-contract-btn">
            <Edit strokeWidth={1.5} />
            تعديل العقد
          </button>
          <button onClick={handlePrint} className="print-btn">
            <Printer strokeWidth={1.5} />
            طباعة
          </button>
          <button onClick={handleDownload} className="download-btn">
            <Download strokeWidth={1.5} />
            تحميل PDF
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="contract-stats">
        <div className="stat-card">
          <div className="stat-icon duration">
            <Calendar strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3>{contract.duration}</h3>
            <p>مدة العقد (شهر)</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon rent">
            <DollarSign strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3>{formatCurrency(contract.rentAmount)}</h3>
            <p>الإيجار الشهري</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon payments">
            <CreditCard strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3>{paidPayments}/{totalPayments}</h3>
            <p>المدفوعات المسددة</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon overdue">
            <AlertCircle strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3>{overduePayments}</h3>
            <p>مدفوعات متأخرة</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="contract-tabs">
        <button 
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          <FileText strokeWidth={1.5} />
          نظرة عامة
        </button>
        <button 
          className={`tab-btn ${activeTab === 'client' ? 'active' : ''}`}
          onClick={() => setActiveTab('client')}
        >
          <User strokeWidth={1.5} />
          بيانات العميل
        </button>
        <button 
          className={`tab-btn ${activeTab === 'payments' ? 'active' : ''}`}
          onClick={() => setActiveTab('payments')}
        >
          <CreditCard strokeWidth={1.5} />
          المدفوعات
        </button>
        <button 
          className={`tab-btn ${activeTab === 'terms' ? 'active' : ''}`}
          onClick={() => setActiveTab('terms')}
        >
          <FileText strokeWidth={1.5} />
          شروط العقد
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'overview' && <OverviewTab contract={contract} />}
        {activeTab === 'client' && <ClientTab client={contract.client} />}
        {activeTab === 'payments' && <PaymentsTab payments={payments} contract={contract} />}
        {activeTab === 'terms' && <TermsTab contract={contract} />}
      </div>

      {/* Edit Contract Modal */}
      {showEditModal && (
        <EditContractModal 
          contract={contract}
          onClose={() => setShowEditModal(false)}
        />
      )}
    </div>
  );
}

// Overview Tab Component
function OverviewTab({ contract }) {
  return (
    <div className="overview-content">
      <div className="overview-grid">
        <div className="overview-card">
          <h3>تفاصيل العقد</h3>
          <div className="details-grid">
            <div className="detail-item">
              <span className="label">رقم العقد:</span>
              <span className="value">{contract.contractNumber}</span>
            </div>
            <div className="detail-item">
              <span className="label">تاريخ البداية:</span>
              <span className="value">{formatDate(contract.startDate)}</span>
            </div>
            <div className="detail-item">
              <span className="label">تاريخ النهاية:</span>
              <span className="value">{formatDate(contract.endDate)}</span>
            </div>
            <div className="detail-item">
              <span className="label">مدة العقد:</span>
              <span className="value">{contract.duration} شهر</span>
            </div>
            <div className="detail-item">
              <span className="label">الغرض:</span>
              <span className="value">{contract.purpose}</span>
            </div>
            <div className="detail-item">
              <span className="label">تاريخ الإنشاء:</span>
              <span className="value">{formatDate(contract.createdAt)}</span>
            </div>
          </div>
        </div>

        <div className="overview-card">
          <h3>تفاصيل العقار والوحدة</h3>
          <div className="details-grid">
            <div className="detail-item">
              <span className="label">اسم العقار:</span>
              <span className="value">{contract.property.name}</span>
            </div>
            <div className="detail-item">
              <span className="label">عنوان العقار:</span>
              <span className="value">{contract.property.address}</span>
            </div>
            <div className="detail-item">
              <span className="label">رقم الوحدة:</span>
              <span className="value">{contract.unit.number}</span>
            </div>
            <div className="detail-item">
              <span className="label">الطابق:</span>
              <span className="value">{contract.unit.floor === 0 ? 'الأرضي' : contract.unit.floor}</span>
            </div>
            <div className="detail-item">
              <span className="label">المساحة:</span>
              <span className="value">{contract.unit.area} م²</span>
            </div>
            <div className="detail-item">
              <span className="label">نوع الوحدة:</span>
              <span className="value">{contract.unit.purpose}</span>
            </div>
          </div>
        </div>

        <div className="overview-card">
          <h3>التفاصيل المالية</h3>
          <div className="details-grid">
            <div className="detail-item">
              <span className="label">الإيجار الشهري:</span>
              <span className="value">{formatCurrency(contract.rentAmount)}</span>
            </div>
            <div className="detail-item">
              <span className="label">مبلغ التأمين:</span>
              <span className="value">{formatCurrency(contract.securityDeposit)}</span>
            </div>
            <div className="detail-item">
              <span className="label">تكرار الدفع:</span>
              <span className="value">{contract.paymentFrequency === 'monthly' ? 'شهري' : 'يومي'}</span>
            </div>
            <div className="detail-item">
              <span className="label">يوم الدفع:</span>
              <span className="value">{contract.paymentDay} من كل شهر</span>
            </div>
            <div className="detail-item">
              <span className="label">إجمالي قيمة العقد:</span>
              <span className="value">{formatCurrency(contract.rentAmount * contract.duration)}</span>
            </div>
            <div className="detail-item">
              <span className="label">حالة العقد:</span>
              <span className={`value status ${contract.status}`}>
                {contract.status === 'active' ? 'نشط' : 'غير نشط'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Client Tab Component
function ClientTab({ client }) {
  return (
    <div className="client-content">
      <div className="client-card">
        <div className="client-header">
          <div className="client-avatar">
            <User strokeWidth={1.5} />
          </div>
          <div className="client-info">
            <h2>{client.name}</h2>
            <p>معلومات المستأجر</p>
          </div>
        </div>
        
        <div className="client-details">
          <div className="detail-group">
            <h4>معلومات الاتصال</h4>
            <div className="contact-info">
              <div className="contact-item">
                <Phone strokeWidth={1.5} />
                <span>{client.phone}</span>
              </div>
              <div className="contact-item">
                <Mail strokeWidth={1.5} />
                <span>{client.email}</span>
              </div>
              <div className="contact-item">
                <Home strokeWidth={1.5} />
                <span>{client.address}</span>
              </div>
            </div>
          </div>
          
          <div className="detail-group">
            <h4>المعلومات الشخصية</h4>
            <div className="personal-info">
              <div className="info-item">
                <span className="label">الرقم القومي:</span>
                <span className="value">{client.nationalId}</span>
              </div>
              <div className="info-item">
                <span className="label">الاسم الكامل:</span>
                <span className="value">{client.name}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Payments Tab Component
function PaymentsTab({ payments, contract }) {
  const [showAddPayment, setShowAddPayment] = useState(false);

  const getStatusColor = (status) => {
    switch (status) {
      case 'paid': return '#10b981';
      case 'overdue': return '#ef4444';
      case 'pending': return '#f59e0b';
      default: return '#6b7280';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'paid': return 'مدفوع';
      case 'overdue': return 'متأخر';
      case 'pending': return 'مستحق';
      default: return 'غير محدد';
    }
  };

  return (
    <div className="payments-content">
      <div className="payments-header">
        <h3>سجل المدفوعات</h3>
        <button 
          onClick={() => setShowAddPayment(true)}
          className="add-payment-btn"
        >
          <Plus strokeWidth={1.5} />
          إضافة دفعة
        </button>
      </div>

      <div className="payments-table">
        <div className="table-header">
          <span>تاريخ الاستحقاق</span>
          <span>المبلغ المطلوب</span>
          <span>تاريخ الدفع</span>
          <span>المبلغ المدفوع</span>
          <span>الحالة</span>
          <span>الإجراءات</span>
        </div>
        
        {payments.map(payment => (
          <div key={payment._id} className="table-row">
            <div className="table-cell">{formatDate(payment.dueDate)}</div>
            <div className="table-cell">{formatCurrency(payment.amount)}</div>
            <div className="table-cell">{payment.paidDate ? formatDate(payment.paidDate) : '-'}</div>
            <div className="table-cell">{payment.paidAmount > 0 ? formatCurrency(payment.paidAmount) : '-'}</div>
            <div className="table-cell">
              <span 
                className="payment-status" 
                style={{backgroundColor: getStatusColor(payment.status)}}
              >
                {getStatusText(payment.status)}
              </span>
            </div>
            <div className="table-cell">
              <div className="table-actions">
                <button className="action-btn edit">
                  <Edit strokeWidth={1.5} />
                </button>
                <button className="action-btn delete">
                  <Trash2 strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Terms Tab Component
function TermsTab({ contract }) {
  return (
    <div className="terms-content">
      <div className="terms-card">
        <h3>شروط وأحكام العقد</h3>
        <div className="terms-list">
          {contract.terms.map((term, index) => (
            <div key={index} className="term-item">
              <div className="term-number">{index + 1}</div>
              <div className="term-text">{term}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Edit Contract Modal Component
function EditContractModal({ contract, onClose }) {
  const [formData, setFormData] = useState({
    rentAmount: contract.rentAmount,
    securityDeposit: contract.securityDeposit,
    paymentDay: contract.paymentDay,
    status: contract.status
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    // Implement save functionality
    console.log('Save contract changes:', formData);
    onClose();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>تعديل العقد</h2>
          <button onClick={onClose} className="close-btn">
            <X strokeWidth={1.5} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="contract-form">
          <div className="form-row">
            <div className="form-group">
              <label>الإيجار الشهري</label>
              <input
                type="number"
                name="rentAmount"
                value={formData.rentAmount}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>مبلغ التأمين</label>
              <input
                type="number"
                name="securityDeposit"
                value={formData.securityDeposit}
                onChange={handleChange}
                required
              />
            </div>
          </div>
          
          <div className="form-row">
            <div className="form-group">
              <label>يوم الدفع</label>
              <select
                name="paymentDay"
                value={formData.paymentDay}
                onChange={handleChange}
                required
              >
                {Array.from({length: 28}, (_, i) => i + 1).map(day => (
                  <option key={day} value={day}>{day}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>حالة العقد</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                required
              >
                <option value="active">نشط</option>
                <option value="inactive">غير نشط</option>
                <option value="terminated">منتهي</option>
              </select>
            </div>
          </div>
          
          <div className="form-actions">
            <button type="button" onClick={onClose} className="cancel-btn">
              إلغاء
            </button>
            <button type="submit" className="submit-btn">
              <CheckCircle strokeWidth={1.5} />
              حفظ التغييرات
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}