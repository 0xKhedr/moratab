import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { 
  Building2, 
  MapPin, 
  Users, 
  Edit, 
  Plus, 
  Trash2, 
  Save, 
  X, 
  Phone, 
  Mail, 
  FileText, 
  TrendingUp, 
  AlertCircle, 
  CheckCircle, 
  ArrowLeft, 
  User,
  Calendar,
  DollarSign,
  Clock,
  Target,
  Star,
  Home
} from 'lucide-react';

// Styles
import './Unit.css';

// Dummy unit data for preview
const dummyUnit = {
  _id: 'unit-1',
  number: '301',
  purpose: 'سكني',
  status: 'مشغول',
  area: 140,
  floor: 3,
  rentAmount: 7000,
  description: 'شقة فاخرة تقع في الطابق الثالث، تحتوي على 3 غرف نوم و2 حمام ومطبخ واسع وصالة كبيرة. تتميز بإطلالة رائعة على الحديقة وتشطيبات عالية الجودة مع تكييف مركزي وجميع وسائل الراحة الحديثة.',
  propertyId: 'property-1',
  propertyName: 'برج النخيل السكني',
  tenant: {
    _id: 'tenant-1',
    name: 'خالد يوسف أحمد',
    email: 'khalid.youssef@example.com',
    phone: '+201234567890',
    nationalId: '28901234567890',
    occupation: 'مهندس برمجيات',
    emergencyContact: 'فاطمة أحمد - +201987654321'
  },
  features: [
    'تكييف مركزي',
    'إنترنت عالي السرعة',
    'أمن 24 ساعة',
    'مصعد',
    'موقف سيارات',
    'حديقة',
    'جيم',
    'سوبر ماركت'
  ],
  lastMaintenanceDate: '2024-08-15',
  nextMaintenanceDate: '2024-12-15',
  furnishedStatus: 'مفروش جزئياً',
  moveInDate: '2024-01-15',
  leaseEndDate: '2025-01-14'
};

const dummyContracts = [
  {
    _id: 'contract-1',
    clientName: 'خالد يوسف أحمد',
    startDate: '2024-01-15',
    endDate: '2025-01-14',
    monthlyRent: 7000,
    deposit: 14000,
    status: 'نشط',
    paymentDay: 15,
    contractType: 'سكني',
    renewalOption: true,
    lastPaymentDate: '2024-09-15',
    nextPaymentDate: '2024-10-15'
  },
  {
    _id: 'contract-2',
    clientName: 'أحمد محمود سالم',
    startDate: '2023-01-15',
    endDate: '2024-01-14',
    monthlyRent: 6500,
    deposit: 13000,
    status: 'منتهي',
    paymentDay: 15,
    contractType: 'سكني',
    renewalOption: false,
    lastPaymentDate: '2023-12-15',
    nextPaymentDate: null
  }
];

const dummyPayments = [
  { _id: 'pay-1', date: '2024-09-15', amount: 7000, status: 'مدفوع', method: 'تحويل بنكي', reference: 'TXN-2024-09-001' },
  { _id: 'pay-2', date: '2024-08-15', amount: 7000, status: 'مدفوع', method: 'نقدي', reference: 'CASH-2024-08-001' },
  { _id: 'pay-3', date: '2024-07-15', amount: 7000, status: 'مدفوع', method: 'تحويل بنكي', reference: 'TXN-2024-07-001' },
  { _id: 'pay-4', date: '2024-06-15', amount: 7000, status: 'متأخر', method: 'تحويل بنكي', reference: 'TXN-2024-06-001' },
  { _id: 'pay-5', date: '2024-05-15', amount: 7000, status: 'مدفوع', method: 'نقدي', reference: 'CASH-2024-05-001' }
];

const dummyMaintenanceHistory = [
  { _id: 'main-1', date: '2024-08-15', type: 'دورية', description: 'صيانة دورية للتكييف والسباكة', cost: 500, status: 'مكتملة' },
  { _id: 'main-2', date: '2024-06-10', type: 'إصلاح', description: 'إصلاح تسريب في الحمام الرئيسي', cost: 300, status: 'مكتملة' },
  { _id: 'main-3', date: '2024-04-20', type: 'تحديث', description: 'تحديث أقفال الأبواب الأمنية', cost: 800, status: 'مكتملة' },
  { _id: 'main-4', date: '2024-02-05', type: 'دورية', description: 'تنظيف عام وصيانة الأجهزة', cost: 400, status: 'مكتملة' }
];


export default function Unit() {
  const { propertyId, unitId } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [showEditModal, setShowEditModal] = useState(false);

  // Using dummy data for now
  const unit = dummyUnit;
  const contracts = dummyContracts;
  const payments = dummyPayments;
  const maintenanceHistory = dummyMaintenanceHistory;

  const activeContract = contracts.find(c => c.status === 'نشط');
  const totalPayments = payments.filter(p => p.status === 'مدفوع').length;
  const overduePayments = payments.filter(p => p.status === 'متأخر').length;
  const totalMaintenanceCost = maintenanceHistory.reduce((sum, m) => sum + m.cost, 0);

  const getStatusColor = (status) => {
    switch (status) {
      case 'مشغول': return '#10b981';
      case 'شاغر': return '#f59e0b';
      case 'صيانة': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getPurposeColor = (purpose) => {
    switch (purpose) {
      case 'سكني': return '#3b82f6';
      case 'تجاري': return '#f59e0b';
      case 'طبي': return '#ef4444';
      case 'إداري': return '#8b5cf6';
      default: return '#6b7280';
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('ar-EG', {
      style: 'currency',
      currency: 'EGP',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(new Date(dateString));
  };

  return (
    <div className="unit-page">
      {/* Header */}
      <div className="unit-header">
        <div className="header-main">
          <button onClick={() => navigate(`/properties/${propertyId}`)} className="back-btn">
            <ArrowLeft strokeWidth={1.5} />
          </button>
          <div className="unit-title">
            <div className="title-row">
              <Building2 className="title-icon" strokeWidth={1.5} />
              <h1>وحدة {unit.number}</h1>
              <div className="unit-badges">
                <span 
                  className="unit-purpose" 
                  style={{backgroundColor: getPurposeColor(unit.purpose)}}
                >
                  {unit.purpose}
                </span>
                <span 
                  className="unit-status" 
                  style={{backgroundColor: getStatusColor(unit.status)}}
                >
                  {unit.status}
                </span>
              </div>
            </div>
            <div className="unit-location">
              <Home strokeWidth={1.5} />
              <span>{unit.propertyName} - الطابق {unit.floor === 0 ? 'الأرضي' : unit.floor}</span>
            </div>
          </div>
        </div>
        <div className="header-actions">
          <button 
            onClick={() => setShowEditModal(true)}
            className="edit-unit-btn"
          >
            <Edit strokeWidth={1.5} />
            تعديل الوحدة
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="unit-stats">
        <div className="stat-card">
          <div className="stat-icon area">
            <Target strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3>{unit.area} م²</h3>
            <p>المساحة الإجمالية</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon rent">
            <DollarSign strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3>{formatCurrency(unit.rentAmount)}</h3>
            <p>الإيجار الشهري</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon payments">
            <CheckCircle strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3>{totalPayments}</h3>
            <p>المدفوعات المكتملة</p>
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
        
        <div className="stat-card">
          <div className="stat-icon maintenance">
            <TrendingUp strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3>{formatCurrency(totalMaintenanceCost)}</h3>
            <p>إجمالي تكلفة الصيانة</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="unit-tabs">
        <button 
          onClick={() => setActiveTab('overview')}
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
        >
          <FileText strokeWidth={1.5} />
          نظرة عامة
        </button>
        <button 
          onClick={() => setActiveTab('tenant')}
          className={`tab-btn ${activeTab === 'tenant' ? 'active' : ''}`}
        >
          <User strokeWidth={1.5} />
          بيانات المستأجر
        </button>
        <button 
          onClick={() => setActiveTab('contracts')}
          className={`tab-btn ${activeTab === 'contracts' ? 'active' : ''}`}
        >
          <FileText strokeWidth={1.5} />
          العقود
        </button>
        <button 
          onClick={() => setActiveTab('payments')}
          className={`tab-btn ${activeTab === 'payments' ? 'active' : ''}`}
        >
          <DollarSign strokeWidth={1.5} />
          المدفوعات
        </button>
        <button 
          onClick={() => setActiveTab('maintenance')}
          className={`tab-btn ${activeTab === 'maintenance' ? 'active' : ''}`}
        >
          <TrendingUp strokeWidth={1.5} />
          الصيانة
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'overview' && (
          <OverviewTab unit={unit} activeContract={activeContract} />
        )}
        {activeTab === 'tenant' && (
          <TenantTab tenant={unit.tenant} />
        )}
        {activeTab === 'contracts' && (
          <ContractsTab contracts={contracts} />
        )}
        {activeTab === 'payments' && (
          <PaymentsTab payments={payments} />
        )}
        {activeTab === 'maintenance' && (
          <MaintenanceTab maintenanceHistory={maintenanceHistory} />
        )}
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <EditUnitModal 
          unit={unit}
          onClose={() => setShowEditModal(false)}
        />
      )}
    </div>
  );
}

// Overview Tab Component
function OverviewTab({ unit, activeContract }) {
  const navigate = useNavigate();
  const { propertyId, unitId } = useParams();

  const handleViewContract = (contractId) => {
    navigate(`/properties/${propertyId}/units/${unitId}/contracts/${contractId}`);
  };

  return (
    <div className="overview-content">
      <div className="overview-grid">
        {/* Unit Details */}
        <div className="overview-card">
          <h3>تفاصيل الوحدة</h3>
          <div className="details-grid">
            <div className="detail-item">
              <span className="label">رقم الوحدة:</span>
              <span className="value">{unit.number}</span>
            </div>
            <div className="detail-item">
              <span className="label">المساحة:</span>
              <span className="value">{unit.area} م²</span>
            </div>
            <div className="detail-item">
              <span className="label">الطابق:</span>
              <span className="value">{unit.floor === 0 ? 'الأرضي' : unit.floor}</span>
            </div>
            <div className="detail-item">
              <span className="label">الحالة:</span>
              <span className="value">{unit.furnishedStatus}</span>
            </div>
            <div className="detail-item">
              <span className="label">تاريخ آخر صيانة:</span>
              <span className="value">{new Intl.DateTimeFormat('ar-EG').format(new Date(unit.lastMaintenanceDate))}</span>
            </div>
            <div className="detail-item">
              <span className="label">الصيانة القادمة:</span>
              <span className="value">{new Intl.DateTimeFormat('ar-EG').format(new Date(unit.nextMaintenanceDate))}</span>
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="overview-card description-card">
          <h3>وصف الوحدة</h3>
          <p>{unit.description}</p>
        </div>

        {/* Features */}
        <div className="overview-card">
          <h3>المميزات والخدمات</h3>
          <div className="features-grid">
            {unit.features.map((feature, index) => (
              <div key={index} className="feature-item">
                <Star strokeWidth={1.5} />
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Active Contract Summary */}
        {activeContract && (
          <div className="overview-card">
            <div className="card-header">
              <h3>العقد النشط</h3>
              <button 
                className="action-btn view"
                onClick={() => handleViewContract(activeContract._id)}
                title="عرض تفاصيل العقد"
              >
                <FileText strokeWidth={1.5} />
              </button>
            </div>
            <div 
              className="contract-summary clickable"
              onClick={() => handleViewContract(activeContract._id)}
              title="اضغط لعرض تفاصيل العقد"
            >
              <div className="summary-item">
                <span className="label">المستأجر:</span>
                <span className="value">{activeContract.clientName}</span>
              </div>
              <div className="summary-item">
                <span className="label">بداية العقد:</span>
                <span className="value">{new Intl.DateTimeFormat('ar-EG').format(new Date(activeContract.startDate))}</span>
              </div>
              <div className="summary-item">
                <span className="label">نهاية العقد:</span>
                <span className="value">{new Intl.DateTimeFormat('ar-EG').format(new Date(activeContract.endDate))}</span>
              </div>
              <div className="summary-item">
                <span className="label">الإيجار الشهري:</span>
                <span className="value">{new Intl.NumberFormat('ar-EG').format(activeContract.monthlyRent)} ج.م</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Tenant Tab Component
function TenantTab({ tenant }) {
  if (!tenant) {
    return (
      <div className="empty-state">
        <Users strokeWidth={1.5} />
        <h3>لا يوجد مستأجر حالياً</h3>
        <p>هذه الوحدة غير مؤجرة في الوقت الحالي</p>
      </div>
    );
  }

  return (
    <div className="tenant-content">
      <div className="tenant-card">
        <div className="tenant-header">
          <div className="tenant-avatar">
            <User strokeWidth={1.5} />
          </div>
          <div className="tenant-info">
            <h2>{tenant.name}</h2>
            <p>{tenant.occupation}</p>
          </div>
        </div>
        
        <div className="tenant-details">
          <div className="detail-group">
            <h4>معلومات الاتصال</h4>
            <div className="contact-info">
              <div className="contact-item">
                <Mail strokeWidth={1.5} />
                <span>{tenant.email}</span>
              </div>
              <div className="contact-item">
                <Phone strokeWidth={1.5} />
                <span>{tenant.phone}</span>
              </div>
            </div>
          </div>
          
          <div className="detail-group">
            <h4>معلومات شخصية</h4>
            <div className="personal-info">
              <div className="info-item">
                <span className="label">الرقم القومي:</span>
                <span className="value">{tenant.nationalId}</span>
              </div>
              <div className="info-item">
                <span className="label">جهة الاتصال في الطوارئ:</span>
                <span className="value">{tenant.emergencyContact}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Contracts Tab Component
function ContractsTab({ contracts }) {
  const navigate = useNavigate();
  const { propertyId, unitId } = useParams();

  const handleViewContract = (contractId) => {
    navigate(`/properties/${propertyId}/units/${unitId}/contracts/${contractId}`);
  };

  return (
    <div className="contracts-content">
      <div className="contracts-header">
        <h3>العقود ({contracts.length})</h3>
        <button className="add-contract-btn">
          <Plus strokeWidth={1.5} />
          إضافة عقد جديد
        </button>
      </div>
      
      <div className="contracts-list">
        {contracts.map(contract => (
          <div key={contract._id} className="contract-card">
            <div className="contract-header">
              <div className="contract-title">
                <h4>{contract.clientName}</h4>
                <span 
                  className={`contract-status ${contract.status === 'نشط' ? 'active' : 'inactive'}`}
                >
                  {contract.status}
                </span>
              </div>
              <div className="contract-actions">
                <button 
                  className="action-btn view"
                  onClick={() => handleViewContract(contract._id)}
                  title="عرض تفاصيل العقد"
                >
                  <FileText strokeWidth={1.5} />
                </button>
                <button className="action-btn">
                  <Edit strokeWidth={1.5} />
                </button>
                <button className="action-btn delete">
                  <Trash2 strokeWidth={1.5} />
                </button>
              </div>
            </div>
            
            <div 
              className="contract-details"
              onClick={() => handleViewContract(contract._id)}
              style={{ cursor: 'pointer' }}
              title="اضغط لعرض تفاصيل العقد"
            >
              <div className="contract-row">
                <div className="contract-item">
                  <span className="label">تاريخ البداية:</span>
                  <span className="value">{new Intl.DateTimeFormat('ar-EG').format(new Date(contract.startDate))}</span>
                </div>
                <div className="contract-item">
                  <span className="label">تاريخ النهاية:</span>
                  <span className="value">{new Intl.DateTimeFormat('ar-EG').format(new Date(contract.endDate))}</span>
                </div>
              </div>
              <div className="contract-row">
                <div className="contract-item">
                  <span className="label">الإيجار الشهري:</span>
                  <span className="value">{new Intl.NumberFormat('ar-EG').format(contract.monthlyRent)} ج.م</span>
                </div>
                <div className="contract-item">
                  <span className="label">التأمين:</span>
                  <span className="value">{new Intl.NumberFormat('ar-EG').format(contract.deposit)} ج.م</span>
                </div>
              </div>
              <div className="contract-row">
                <div className="contract-item">
                  <span className="label">يوم السداد:</span>
                  <span className="value">{contract.paymentDay} من كل شهر</span>
                </div>
                <div className="contract-item">
                  <span className="label">قابل للتجديد:</span>
                  <span className="value">{contract.renewalOption ? 'نعم' : 'لا'}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Payments Tab Component
function PaymentsTab({ payments }) {
  return (
    <div className="payments-content">
      <div className="payments-header">
        <h3>سجل المدفوعات ({payments.length})</h3>
        <button className="add-payment-btn">
          <Plus strokeWidth={1.5} />
          إضافة دفعة جديدة
        </button>
      </div>
      
      <div className="payments-table">
        <div className="table-header">
          <div className="table-cell">التاريخ</div>
          <div className="table-cell">المبلغ</div>
          <div className="table-cell">الحالة</div>
          <div className="table-cell">طريقة الدفع</div>
          <div className="table-cell">المرجع</div>
          <div className="table-cell">الإجراءات</div>
        </div>
        
        {payments.map(payment => (
          <div key={payment._id} className="table-row">
            <div className="table-cell">{new Intl.DateTimeFormat('ar-EG').format(new Date(payment.date))}</div>
            <div className="table-cell">{new Intl.NumberFormat('ar-EG').format(payment.amount)} ج.م</div>
            <div className="table-cell">
              <span className={`payment-status ${payment.status === 'مدفوع' ? 'paid' : 'overdue'}`}>
                {payment.status}
              </span>
            </div>
            <div className="table-cell">{payment.method}</div>
            <div className="table-cell">{payment.reference}</div>
            <div className="table-cell">
              <div className="table-actions">
                <button className="action-btn">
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

// Maintenance Tab Component
function MaintenanceTab({ maintenanceHistory }) {
  return (
    <div className="maintenance-content">
      <div className="maintenance-header">
        <h3>سجل الصيانة ({maintenanceHistory.length})</h3>
        <button className="add-maintenance-btn">
          <Plus strokeWidth={1.5} />
          إضافة صيانة جديدة
        </button>
      </div>
      
      <div className="maintenance-list">
        {maintenanceHistory.map(maintenance => (
          <div key={maintenance._id} className="maintenance-card">
            <div className="maintenance-header">
              <div className="maintenance-type">
                <TrendingUp strokeWidth={1.5} />
                <span>{maintenance.type}</span>
              </div>
              <div className="maintenance-date">
                <Calendar strokeWidth={1.5} />
                <span>{new Intl.DateTimeFormat('ar-EG').format(new Date(maintenance.date))}</span>
              </div>
            </div>
            
            <div className="maintenance-details">
              <p>{maintenance.description}</p>
              <div className="maintenance-footer">
                <div className="maintenance-cost">
                  <span className="label">التكلفة:</span>
                  <span className="value">{new Intl.NumberFormat('ar-EG').format(maintenance.cost)} ج.م</span>
                </div>
                <span className={`maintenance-status ${maintenance.status === 'مكتملة' ? 'completed' : 'pending'}`}>
                  {maintenance.status}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Edit Unit Modal Component
function EditUnitModal({ unit, onClose }) {
  const [formData, setFormData] = useState({
    number: unit.number,
    purpose: unit.purpose,
    status: unit.status,
    area: unit.area,
    floor: unit.floor,
    rentAmount: unit.rentAmount,
    description: unit.description,
    furnishedStatus: unit.furnishedStatus
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Here you would typically save to the database
    console.log('Updating unit:', formData);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>تعديل بيانات الوحدة</h2>
          <button onClick={onClose} className="close-btn">
            <X strokeWidth={1.5} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="unit-form">
          <div className="form-row">
            <div className="form-group">
              <label>رقم الوحدة</label>
              <input
                type="text"
                name="number"
                value={formData.number}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="form-group">
              <label>الطابق</label>
              <input
                type="number"
                name="floor"
                value={formData.floor}
                onChange={handleInputChange}
                min="0"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>الغرض</label>
              <select
                name="purpose"
                value={formData.purpose}
                onChange={handleInputChange}
              >
                <option value="سكني">سكني</option>
                <option value="تجاري">تجاري</option>
                <option value="طبي">طبي</option>
                <option value="إداري">إداري</option>
              </select>
            </div>
            <div className="form-group">
              <label>الحالة</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleInputChange}
              >
                <option value="مشغول">مشغول</option>
                <option value="شاغر">شاغر</option>
                <option value="صيانة">صيانة</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>المساحة (م²)</label>
              <input
                type="number"
                name="area"
                value={formData.area}
                onChange={handleInputChange}
                min="1"
                required
              />
            </div>
            <div className="form-group">
              <label>قيمة الإيجار (ج.م)</label>
              <input
                type="number"
                name="rentAmount"
                value={formData.rentAmount}
                onChange={handleInputChange}
                min="0"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>حالة الأثاث</label>
            <select
              name="furnishedStatus"
              value={formData.furnishedStatus}
              onChange={handleInputChange}
            >
              <option value="غير مفروش">غير مفروش</option>
              <option value="مفروش جزئياً">مفروش جزئياً</option>
              <option value="مفروش بالكامل">مفروش بالكامل</option>
            </select>
          </div>

          <div className="form-group">
            <label>الوصف</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows="4"
            />
          </div>

          <div className="form-actions">
            <button type="button" onClick={onClose} className="cancel-btn">
              إلغاء
            </button>
            <button type="submit" className="submit-btn">
              <Save strokeWidth={1.5} />
              حفظ التغييرات
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
