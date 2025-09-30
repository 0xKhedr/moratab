import './Property.css';
import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router';
import {
    queryClient
} from '../lib/index.js'
import { 
  Building2, 
  MapPin, 
  Users, 
  Calendar, 
  DollarSign, 
  Home, 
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
  User
} from 'lucide-react';

// Dummy property data for preview
const dummyProperty = {
  _id: 'property-1',
  name: 'برج النخيل السكني',
  purpose: 'سكني',
  address: 'شارع النيل، المعادي، القاهرة',
  description: 'مجمع سكني فاخر يتكون من 5 طوابق، يضم وحدات سكنية متنوعة بتشطيبات عالية الجودة ووسائل راحة حديثة. يقع في موقع استراتيجي بالقرب من المرافق الأساسية والمواصلات.',
  totalUnits: 20,
  occupiedUnits: 18,
  monthlyIncome: 126000,
  yearBuilt: 2019,
  managers: [
    {
      _id: 'manager-1',
      name: 'أحمد محمد علي',
      email: 'ahmed.mohamed@example.com',
      phone: '+201234567890'
    },
    {
      _id: 'manager-2',
      name: 'فاطمة حسن إبراهيم',
      email: 'fatima.hassan@example.com',
      phone: '+201987654321'
    }
  ]
};

const dummyUnits = [
  { _id: 'unit-1', number: '101', purpose: 'سكني', status: 'مشغول', area: 120, floor: 1, rentAmount: 6000, tenant: 'محمد أحمد' },
  { _id: 'unit-2', number: '102', purpose: 'سكني', status: 'مشغول', area: 95, floor: 1, rentAmount: 5200, tenant: 'سارة محمود' },
  { _id: 'unit-3', number: '103', purpose: 'سكني', status: 'شاغر', area: 110, floor: 1, rentAmount: 5800, tenant: null },
  { _id: 'unit-4', number: '201', purpose: 'سكني', status: 'مشغول', area: 130, floor: 2, rentAmount: 6500, tenant: 'عمر حسن' },
  { _id: 'unit-5', number: '202', purpose: 'سكني', status: 'مشغول', area: 95, floor: 2, rentAmount: 5200, tenant: 'نور الدين' },
  { _id: 'unit-6', number: '203', purpose: 'سكني', status: 'مشغول', area: 110, floor: 2, rentAmount: 5800, tenant: 'ليلى فؤاد' },
  { _id: 'unit-7', number: '301', purpose: 'سكني', status: 'مشغول', area: 140, floor: 3, rentAmount: 7000, tenant: 'خالد يوسف' },
  { _id: 'unit-8', number: '302', purpose: 'سكني', status: 'شاغر', area: 95, floor: 3, rentAmount: 5200, tenant: null },
  { _id: 'unit-9', number: '303', purpose: 'سكني', status: 'مشغول', area: 110, floor: 3, rentAmount: 5800, tenant: 'أمل صلاح' },
  { _id: 'unit-10', number: '401', purpose: 'سكني', status: 'مشغول', area: 150, floor: 4, rentAmount: 7500, tenant: 'حسام طارق' },
  { _id: 'unit-11', number: '402', purpose: 'سكني', status: 'مشغول', area: 95, floor: 4, rentAmount: 5200, tenant: 'رانيا علي' },
  { _id: 'unit-12', number: '403', purpose: 'سكني', status: 'مشغول', area: 110, floor: 4, rentAmount: 5800, tenant: 'محمود سيد' },
  { _id: 'unit-13', number: '501', purpose: 'سكني', status: 'مشغول', area: 160, floor: 5, rentAmount: 8000, tenant: 'مني حافظ' },
  { _id: 'unit-14', number: '502', purpose: 'سكني', status: 'مشغول', area: 95, floor: 5, rentAmount: 5200, tenant: 'يوسف ماهر' },
  { _id: 'unit-15', number: '503', purpose: 'سكني', status: 'مشغول', area: 110, floor: 5, rentAmount: 5800, tenant: 'دينا شوقي' },
  { _id: 'unit-16', number: 'P01', purpose: 'تجاري', status: 'مشغول', area: 80, floor: 0, rentAmount: 4500, tenant: 'صيدلية النور' },
  { _id: 'unit-17', number: 'P02', purpose: 'تجاري', status: 'مشغول', area: 60, floor: 0, rentAmount: 3500, tenant: 'كافتيريا الأصدقاء' },
  { _id: 'unit-18', number: 'P03', purpose: 'تجاري', status: 'مشغول', area: 70, floor: 0, rentAmount: 4000, tenant: 'محل المنزل' },
  { _id: 'unit-19', number: 'P04', purpose: 'تجاري', status: 'مشغول', area: 90, floor: 0, rentAmount: 5000, tenant: 'مكتب استشارات' },
  { _id: 'unit-20', number: 'P05', purpose: 'تجاري', status: 'مشغول', area: 75, floor: 0, rentAmount: 4200, tenant: 'مركز خدمات' }
];

const purposeOptions = [
  { value: 'سكني', label: 'سكني', color: '#10b981' },
  { value: 'تجاري', label: 'تجاري', color: '#f59e0b' },
  { value: 'طبي', label: 'طبي', color: '#ef4444' },
  { value: 'إداري', label: 'إداري', color: '#3b82f6' }
];

const statusOptions = [
  { value: 'مشغول', label: 'مشغول', color: '#10b981' },
  { value: 'شاغر', label: 'شاغر', color: '#f59e0b' }
];

export default function Property() {
  const { id } = useParams();
  const navigate = useNavigate();

  // States for UI interaction
  const [showAddUnitModal, setShowAddUnitModal] = useState(false);
  const [showEditPropertyModal, setShowEditPropertyModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [purposeFilter, setPurposeFilter] = useState('all');
  const [selectedFloor, setSelectedFloor] = useState('all');
  const [sortBy, setSortBy] = useState('number');
  const [viewMode, setViewMode] = useState('grid'); // grid or list

  // Using dummy data for now
  const property = dummyProperty;
  const units = dummyUnits;

  // Filter and sort units
  const filteredUnits = units.filter(unit => {
    const matchesSearch = unit.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (unit.tenant && unit.tenant.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || unit.status === statusFilter;
    const matchesPurpose = purposeFilter === 'all' || unit.purpose === purposeFilter;
    const matchesFloor = selectedFloor === 'all' || unit.floor.toString() === selectedFloor;
    
    return matchesSearch && matchesStatus && matchesPurpose && matchesFloor;
  }).sort((a, b) => {
    switch (sortBy) {
      case 'number': return a.number.localeCompare(b.number, 'ar');
      case 'floor': return a.floor - b.floor;
      case 'area': return b.area - a.area;
      case 'rent': return b.rentAmount - a.rentAmount;
      default: return 0;
    }
  });

  const occupancyRate = Math.round((property.occupiedUnits / property.totalUnits) * 100);
  const vacantUnits = property.totalUnits - property.occupiedUnits;
  const avgRent = Math.round(units.reduce((sum, unit) => sum + unit.rentAmount, 0) / units.length);
  const floors = [...new Set(units.map(unit => unit.floor))].sort((a, b) => a - b);

  const getPurposeColor = (purpose) => {
    return purposeOptions.find(opt => opt.value === purpose)?.color || '#6b7280';
  };

  const getStatusColor = (status) => {
    return statusOptions.find(opt => opt.value === status)?.color || '#6b7280';
  };

  return (
    <div className="property-page">
      {/* Header */}
      <div className="property-header">
        <div className="header-main">
          <button onClick={() => navigate('/home')} className="back-btn">
            <ArrowLeft strokeWidth={1.5} />
          </button>
          <div className="property-title">
            <div className="title-row">
              <Building2 className="title-icon" strokeWidth={1.5} />
              <h1>{property.name}</h1>
              <span className="property-purpose" style={{backgroundColor: getPurposeColor(property.purpose)}}>
                {property.purpose}
              </span>
            </div>
            <div className="property-location">
              <MapPin strokeWidth={1.5} />
              <span>{property.address}</span>
            </div>
          </div>
        </div>
        <div className="header-actions">
          <button 
            onClick={() => setShowEditPropertyModal(true)}
            className="edit-property-btn"
          >
            <Edit strokeWidth={1.5} />
            تعديل العقار
          </button>
          <button 
            onClick={() => setShowAddUnitModal(true)}
            className="add-unit-btn"
          >
            <Plus strokeWidth={1.5} />
            إضافة وحدة
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="property-stats">
        <div className="stat-card">
          <div className="stat-icon total-units">
            <Building2 strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3>{property.totalUnits}</h3>
            <p>إجمالي الوحدات</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon occupied">
            <CheckCircle strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3>{property.occupiedUnits}</h3>
            <p>وحدات مشغولة</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon vacant">
            <AlertCircle strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3>{vacantUnits}</h3>
            <p>وحدات شاغرة</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon occupancy">
            <TrendingUp strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3>{occupancyRate}%</h3>
            <p>معدل الإشغال</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon income">
            <FileText strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3>{property.monthlyIncome.toLocaleString()} ج.م</h3>
            <p>الدخل الشهري</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon avg-rent">
            <TrendingUp strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3>{avgRent.toLocaleString()} ج.م</h3>
            <p>متوسط الإيجار</p>
          </div>
        </div>
      </div>

      {/* Property Description and Managers */}
      <div className="property-details">
        <div className="description-section">
          <h2>وصف العقار</h2>
          <p>{property.description}</p>
          <div className="property-info">
            <span><strong>سنة البناء:</strong> {property.yearBuilt}</span>
          </div>
        </div>
        
        <div className="managers-section">
          <h2>المدراء المسؤولون</h2>
          <div className="managers-list">
            {property.managers.map(manager => (
              <div key={manager._id} className="manager-card">
                <div className="manager-info">
                  <User className="manager-icon" strokeWidth={1.5} />
                  <div>
                    <h4>{manager.name}</h4>
                    <div className="manager-contact">
                      <span><Mail strokeWidth={1.5} />{manager.email}</span>
                      <span><Phone strokeWidth={1.5} />{manager.phone}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Units Section */}
      <div className="units-section">
        <div className="units-header">
          <h2>الوحدات ({filteredUnits.length} من {units.length})</h2>
          <div className="view-controls">
            <button 
              onClick={() => setViewMode('grid')}
              className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
            >
              <Building2 strokeWidth={1.5} />
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
            >
              <FileText strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="units-filters">
          <div className="search-box">
            <input
              type="text"
              placeholder="البحث برقم الوحدة أو اسم المستأجر..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">جميع الحالات</option>
            {statusOptions.map(status => (
              <option key={status.value} value={status.value}>{status.label}</option>
            ))}
          </select>
          
          <select 
            value={purposeFilter} 
            onChange={(e) => setPurposeFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">جميع الأغراض</option>
            {purposeOptions.map(purpose => (
              <option key={purpose.value} value={purpose.value}>{purpose.label}</option>
            ))}
          </select>
          
          <select 
            value={selectedFloor} 
            onChange={(e) => setSelectedFloor(e.target.value)}
            className="filter-select"
          >
            <option value="all">جميع الطوابق</option>
            {floors.map(floor => (
              <option key={floor} value={floor.toString()}>
                الطابق {floor === 0 ? 'الأرضي' : floor}
              </option>
            ))}
          </select>
          
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value)}
            className="filter-select"
          >
            <option value="number">ترتيب حسب الرقم</option>
            <option value="floor">ترتيب حسب الطابق</option>
            <option value="area">ترتيب حسب المساحة</option>
            <option value="rent">ترتيب حسب الإيجار</option>
          </select>
        </div>

        {/* Units Grid/List */}
        <div className={`units-container ${viewMode}`}>
          {filteredUnits.map(unit => (
            <div key={unit._id} className="unit-card">
              <div className="unit-header">
                <div className="unit-number">
                  <Building2 strokeWidth={1.5} />
                  <span>وحدة {unit.number}</span>
                </div>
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
              
              <div className="unit-details">
                <div className="unit-info">
                  <span><strong>الطابق:</strong> {unit.floor === 0 ? 'الأرضي' : unit.floor}</span>
                  <span><strong>المساحة:</strong> {unit.area} م²</span>
                  <span><strong>الإيجار:</strong> {unit.rentAmount.toLocaleString()} ج.م</span>
                </div>
                
                {unit.tenant && (
                  <div className="tenant-info">
                    <Users strokeWidth={1.5} />
                    <span>المستأجر: {unit.tenant}</span>
                  </div>
                )}
              </div>
              
              <div className="unit-actions">
                <button className="unit-action-btn edit">
                  <Edit strokeWidth={1.5} />
                  تعديل
                </button>
                <button 
                  className="unit-action-btn view"
                  onClick={() => navigate(`/properties/${id}/units/${unit._id}`)}
                >
                  <FileText strokeWidth={1.5} />
                  التفاصيل
                </button>
                <button className="unit-action-btn delete">
                  <Trash2 strokeWidth={1.5} />
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredUnits.length === 0 && (
          <div className="no-units">
            <AlertCircle strokeWidth={1.5} />
            <p>لا توجد وحدات تطابق معايير البحث</p>
          </div>
        )}
      </div>

      {/* Add Unit Modal */}
      {showAddUnitModal && (
        <AddUnitModal 
          onClose={() => setShowAddUnitModal(false)}
          propertyId={id}
        />
      )}

      {/* Edit Property Modal */}
      {showEditPropertyModal && (
        <EditPropertyModal 
          property={property}
          onClose={() => setShowEditPropertyModal(false)}
        />
      )}
    </div>
  );
}

// Add Unit Modal Component
function AddUnitModal({ onClose, propertyId }) {
  const [formData, setFormData] = useState({
    number: '',
    purpose: 'سكني',
    status: 'شاغر',
    floor: '',
    area: '',
    rentAmount: '',
    tenant: ''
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
    console.log('Adding unit:', formData);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>إضافة وحدة جديدة</h2>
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
                {purposeOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>الحالة</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleInputChange}
              >
                {statusOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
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

          {formData.status === 'مشغول' && (
            <div className="form-group">
              <label>اسم المستأجر</label>
              <input
                type="text"
                name="tenant"
                value={formData.tenant}
                onChange={handleInputChange}
              />
            </div>
          )}

          <div className="form-actions">
            <button type="button" onClick={onClose} className="cancel-btn">
              إلغاء
            </button>
            <button type="submit" className="submit-btn">
              <Plus strokeWidth={1.5} />
              إضافة الوحدة
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Edit Property Modal Component
function EditPropertyModal({ property, onClose }) {
  const [formData, setFormData] = useState({
    name: property.name,
    purpose: property.purpose,
    address: property.address,
    description: property.description,
    yearBuilt: property.yearBuilt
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
    console.log('Updating property:', formData);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>تعديل بيانات العقار</h2>
          <button onClick={onClose} className="close-btn">
            <X strokeWidth={1.5} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="property-form">
          <div className="form-group">
            <label>اسم العقار</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>الغرض</label>
              <select
                name="purpose"
                value={formData.purpose}
                onChange={handleInputChange}
              >
                {purposeOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>سنة البناء</label>
              <input
                type="number"
                name="yearBuilt"
                value={formData.yearBuilt}
                onChange={handleInputChange}
                min="1900"
                max={new Date().getFullYear()}
              />
            </div>
          </div>

          <div className="form-group">
            <label>العنوان</label>
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              required
            />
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