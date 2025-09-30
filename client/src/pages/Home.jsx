//- React Ecosystem
import { useState } from 'react';
import { Link } from 'react-router';

//- TanStack
import { useQuery } from '@tanstack/react-query';
import { useReactTable, flexRender, getCoreRowModel, getFilteredRowModel, getSortedRowModel } from '@tanstack/react-table';

//- Icons
import { 
  Building2, 
  FileText, 
  Home as HomeIcon,
  DollarSign,
  Plus,
  CreditCard,
  ChevronUp,
  ChevronDown,
  X,
  TrendingUp,
  Users,
  Calendar,
  AlertCircle,
  Eye,
  ArrowUpRight,
  ArrowDownRight,
  ArrowUpLeft
} from 'lucide-react';

//- Globals
import {
  server,
  queryClient,
} from '@lib/index.js';

//- Assets & Styles
import './Home.css';



//- Constants
const format = {
  money: new Intl.NumberFormat('en-US'),
  date: new Intl.DateTimeFormat('ar-EG'),
}

// Dashboard statistics for overview
const dashboardStats = {
  totalProperties: 6,
  totalUnits: 163,
  totalContracts: 152,
  totalIncome: 1183000,
  occupancyRate: 93.3,
  monthlyGrowth: 5.2
};

// Recent activities for dashboard
const recentActivities = [
  {
    id: 1,
    type: 'contract',
    title: 'عقد جديد - الوحدة رقم 12',
    property: 'برج السلام السكني',
    time: 'منذ ساعتين',
    amount: 6000
  },
  {
    id: 2,
    type: 'payment',
    title: 'دفعة مستلمة - الوحدة رقم 8',
    property: 'مجمع النخيل التجاري',
    time: 'منذ 4 ساعات',
    amount: 8500
  },
  {
    id: 3,
    type: 'maintenance',
    title: 'طلب صيانة - الوحدة رقم 23',
    property: 'أبراج الأعمال المتطورة',
    time: 'منذ يوم واحد',
    status: 'pending'
  }
];

// Upcoming events/deadlines
const upcomingEvents = [
  {
    id: 1,
    title: 'انتهاء عقد الوحدة رقم 15',
    property: 'مركز الشروق الطبي',
    date: 'في خلال 5 أيام',
    type: 'contract_expiry'
  },
  {
    id: 2,
    title: 'استحقاق إيجار شهري',
    property: 'مول النهضة التجاري',
    date: 'في خلال 3 أيام',
    type: 'rent_due'
  },
  {
    id: 3,
    title: 'موعد صيانة دورية',
    property: 'مجمع الياسمين السكني',
    date: 'في خلال أسبوع',
    type: 'maintenance'
  }
];
const dummyProperties = [
  {
    _id: 'dummy-1',
    name: 'برج السلام السكني',
    purpose: 'سكني',
    units: {
      count: 24,
      contracts: {
        count: 22,
        income: 132000
      }
    }
  },
  {
    _id: 'dummy-2',
    name: 'مجمع النخيل التجاري',
    purpose: 'تجاري',
    units: {
      count: 16,
      contracts: {
        count: 14,
        income: 98000
      }
    }
  },
  {
    _id: 'dummy-3',
    name: 'أبراج الأعمال المتطورة',
    purpose: 'إداري',
    units: {
      count: 36,
      contracts: {
        count: 31,
        income: 186000
      }
    }
  },
  {
    _id: 'dummy-4',
    name: 'مركز الشروق الطبي',
    purpose: 'طبي',
    units: {
      count: 20,
      contracts: {
        count: 18,
        income: 108000
      }
    }
  },
  {
    _id: 'dummy-5',
    name: 'مول النهضة التجاري',
    purpose: 'تجاري',
    units: {
      count: 45,
      contracts: {
        count: 38,
        income: 285000
      }
    }
  },
  {
    _id: 'dummy-6',
    name: 'مجمع الياسمين السكني',
    purpose: 'سكني',
    units: {
      count: 32,
      contracts: {
        count: 29,
        income: 174000
      }
    }
  }
];

// Dashboard Overview Component
function DashboardOverview() {
  return (
    <section className="dashboard-overview">
      <div className="overview-header">
        <h1 className="dashboard-title">لوحة التحكم</h1>
        <p className="dashboard-subtitle">نظرة شاملة على محفظة العقارات الخاصة بك</p>
      </div>
      
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-icon-container">
            <Building2 size={24} strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3 className="stat-number">{dashboardStats.totalProperties}</h3>
            <p className="stat-label">إجمالي العقارات</p>
          </div>
        </div>
        
        <div className="stat-card secondary">
          <div className="stat-icon-container">
            <HomeIcon size={24} strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3 className="stat-number">{format.money.format(dashboardStats.totalUnits)}</h3>
            <p className="stat-label">إجمالي الوحدات</p>
          </div>
        </div>
        
        <div className="stat-card success">
          <div className="stat-icon-container">
            <FileText size={24} strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3 className="stat-number">{format.money.format(dashboardStats.totalContracts)}</h3>
            <p className="stat-label">العقود النشطة</p>
          </div>
        </div>
        
        <div className="stat-card warning">
          <div className="stat-icon-container">
            <DollarSign size={24} strokeWidth={1.5} />
          </div>
          <div className="stat-content">
            <h3 className="stat-number">{format.money.format(dashboardStats.totalIncome)} ج.م</h3>
            <p className="stat-label">الدخل الشهري</p>
          </div>
        </div>
      </div>
      
      <div className="performance-metrics">
        <div className="metric-card">
          <div className="metric-header">
            <h4 className="metric-title">معدل الإشغال</h4>
            <div className="metric-trend positive">
              <ArrowUpRight size={16} strokeWidth={1.5} />
              <span>+2.1%</span>
            </div>
          </div>
          <div className="metric-value">{dashboardStats.occupancyRate}%</div>
          <div className="metric-bar">
            <div className="metric-progress" style={{ width: `${dashboardStats.occupancyRate}%` }}></div>
          </div>
        </div>
        
        <div className="metric-card">
          <div className="metric-header">
            <h4 className="metric-title">النمو الشهري</h4>
            <div className="metric-trend positive">
              <TrendingUp size={16} strokeWidth={1.5} />
              <span>+{dashboardStats.monthlyGrowth}%</span>
            </div>
          </div>
          <div className="metric-value">{dashboardStats.monthlyGrowth}%</div>
          <div className="metric-description">مقارنة بالشهر الماضي</div>
        </div>
      </div>
    </section>
  );
}

// Recent Activities Component
function RecentActivities() {
  return (
    <section className="recent-activities">
      <div className="section-header-simple">
        <h2 className="section-title-simple">الأنشطة الأخيرة</h2>
        <button className="view-all-btn">
          <span>عرض الكل</span>
          <Eye size={16} strokeWidth={1.5} />
        </button>
      </div>
      
      <div className="activities-list">
        {recentActivities.map(activity => (
          <div key={activity.id} className="activity-item">
            <div className={`activity-icon ${activity.type}`}>
              {activity.type === 'contract' && <FileText size={16} strokeWidth={1.5} />}
              {activity.type === 'payment' && <DollarSign size={16} strokeWidth={1.5} />}
              {activity.type === 'maintenance' && <AlertCircle size={16} strokeWidth={1.5} />}
            </div>
            <div className="activity-content">
              <h4 className="activity-title">{activity.title}</h4>
              <p className="activity-property">{activity.property}</p>
              <span className="activity-time">{activity.time}</span>
            </div>
            {activity.amount && (
              <div className="activity-amount">
                +{format.money.format(activity.amount)} ج.م
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

// Upcoming Events Component
function UpcomingEvents() {
  return (
    <section className="upcoming-events">
      <div className="section-header-simple">
        <h2 className="section-title-simple">المواعيد القادمة</h2>
        <button className="view-all-btn">
          <span>عرض الكل</span>
          <Calendar size={16} strokeWidth={1.5} />
        </button>
      </div>
      
      <div className="events-list">
        {upcomingEvents.map(event => (
          <div key={event.id} className="event-item">
            <div className={`event-indicator ${event.type}`}></div>
            <div className="event-content">
              <h4 className="event-title">{event.title}</h4>
              <p className="event-property">{event.property}</p>
              <span className="event-date">{event.date}</span>
            </div>
            <button className="event-action">
              <ArrowUpRight size={16} strokeWidth={1.5} />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Properties() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    purpose: 'Residential'
  });

  const propsQuery = useQuery({
    queryKey: ['properties'],
    queryFn: async () => {
      // For now, return dummy data instead of making API call
      // const { properties } = (await server.get('users/0/properties')).data.data;
      // return properties;
      return dummyProperties;
    },
  });

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setFormData({ name: '', purpose: 'Residential' });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    
    // TODO: Add API call to create property
    console.log('Creating property:', formData);
    
    // Close modal and reset form
    handleCloseModal();
  };

  const purposeOptions = [
    { value: 'Residential', label: 'Residential', arabic: 'سكني' },
    { value: 'Medical', label: 'Medical', arabic: 'طبي' },
    { value: 'Commercial', label: 'Commercial', arabic: 'تجاري' },
    { value: 'Administrative', label: 'Administrative', arabic: 'إداري' }
  ];

  const getPurposeDisplay = (purpose) => {
    const option = purposeOptions.find(opt => opt.arabic === purpose || opt.value === purpose);
    return option ? option.arabic : purpose;
  };

  if (propsQuery.isLoading) {
    return (
      <section id="properties">
        <div className="section-header">
          <div className="section-header-content">
            <Building2 className="section-icon" size={28} strokeWidth={1.5} />
            <div>
              <h2 className="section-title">العقارات</h2>
              <p className="section-subtitle">إدارة محفظة العقارات الخاصة بك</p>
            </div>
          </div>
          <button className="add-property-btn" onClick={handleOpenModal}>
            <Plus size={18} strokeWidth={1.5} />
            إضافة عقار
          </button>
        </div>

        <div className="properties-grid">
          {[...Array(6)].map((_, index) => (
            <div key={index} className="property-card skeleton">
              <div className="property-card-header">
                <div className="property-purpose">تحميل</div>
                <div className="property-title">جاري التحميل...</div>
              </div>
              <div className="property-stats">
                <div className="stat-item">
                  <div className="stat-icon">
                    <FileText size={14} strokeWidth={1.5} />
                  </div>
                  <div className="stat-content">
                    <span className="stat-value">--</span>
                    <span className="stat-label">عقود</span>
                  </div>
                </div>
                <div className="stat-item">
                  <div className="stat-icon">
                    <HomeIcon size={14} strokeWidth={1.5} />
                  </div>
                  <div className="stat-content">
                    <span className="stat-value">--</span>
                    <span className="stat-label">وحدات</span>
                  </div>
                </div>
                <div className="stat-item full-width">
                  <div className="stat-icon">
                    <DollarSign size={14} strokeWidth={1.5} />
                  </div>
                  <div className="stat-content">
                    <span className="stat-value">-- ج.م</span>
                    <span className="stat-label">الدخل الشهري</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (propsQuery.error) {
    return (
      <section id="properties">
        <div className="section-header">
          <div className="section-header-content">
            <Building2 className="section-icon" size={28} strokeWidth={1.5} />
            <div>
              <h2 className="section-title">العقارات</h2>
              <p className="section-subtitle">حدث خطأ في تحميل البيانات</p>
            </div>
          </div>
          <button className="add-property-btn" onClick={handleOpenModal}>
            <Plus size={18} strokeWidth={1.5} />
            إضافة عقار
          </button>
        </div>
        <div className="error-state">
          <p>تعذر تحميل العقارات. يرجى المحاولة مرة أخرى.</p>
        </div>
      </section>
    );
  }

  return (
    <>
      <section id="properties">
        <div className="section-header">
            <div className="section-header-content">
                <Building2 className="section-icon" size={28} strokeWidth={1} />
                <div>
                    <h2 className="section-title">العقارات</h2>
                    <p className="section-subtitle">
                        {propsQuery.data?.length ? `${propsQuery.data.length} عقار في محفظتك` : 'إدارة محفظة العقارات الخاصة بك'}
                    </p>
                </div>
            </div>
            <button className="add-property-btn" onClick={handleOpenModal}>
                <Plus size={18} strokeWidth={2} />
                إضافة عقار
            </button>
        </div>

        <div className="properties-grid">
          {propsQuery.data.map((property, index) => (
            <div className="property-card">
                <div className="property-card-header">
                    <Link className="property-title">
                        {property.name}
                        <ArrowUpLeft size={18} />
                    </Link>

                    <span className="property-purpose">{property.purpose}</span>
                </div>
              
                <div className="property-stats">
                    <div className="stat-item">
                        <span className="stat-value">{format.money.format(property.units?.count || 0)}</span>
                        <span className="stat-label">وحدات</span>
                    </div>

                    <div className="stat-item" style={{ gridRow: "span 2", backgroundColor: "#dcefff" }}>
                        <span className="stat-value main-stat">${format.money.format(property.units?.contracts?.income || 0)}</span>
                        <span className="stat-label">الدخل الشهري</span>
                    </div>
                    
                    <div className="stat-item">
                        <span className="stat-value">{format.money.format(property.units?.contracts?.count || 0)}</span>
                        <span className="stat-label">عقود</span>
                    </div>
                </div>
            </div>
          ))}
        </div>
      </section>

      {/* Add Property Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">إضافة عقار جديد</h3>
              <button className="modal-close" onClick={handleCloseModal}>
                <X size={20} strokeWidth={2} />
              </button>
            </div>
            
            <form className="modal-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="property-name" className="form-label">
                  اسم العقار <span className="required">*</span>
                </label>
                <input
                  id="property-name"
                  type="text"
                  name="name"
                  className="form-input"
                  placeholder="أدخل اسم العقار"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="property-purpose" className="form-label">
                  نوع العقار
                </label>
                <select
                  id="property-purpose"
                  name="purpose"
                  className="form-select"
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

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={handleCloseModal}>
                  إلغاء
                </button>
                <button type="submit" className="btn-primary" disabled={!formData.name.trim()}>
                  <Plus size={16} strokeWidth={1.5} />
                  إضافة العقار
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}



export default function Home() {
  return (
    <div className="home-dashboard">
      <DashboardOverview />
      
      <div className="dashboard-grid">
        <div className="main-content">
          <Properties />
        </div>
        
        <div className="sidebar-content">
          <RecentActivities />
          <UpcomingEvents />
        </div>
      </div>
    </div>
  )
}
