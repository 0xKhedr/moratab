//- React Ecosystem
import { useRef } from 'react';
import { Link } from 'react-router';

//- TanStack
import { useQuery } from '@tanstack/react-query';

//- Globals
import {
  server,
  isAdmin,
  canPerformActions,
} from '@lib/index.js';

//- Assets & Styles
import './Dashboard.css';
import {
  Building2,
  Plus,
  ArrowUpLeft,
  Home,
  FileText,
  DollarSign,
  TrendingUp,
  Users,
  AlertCircle,
} from 'lucide-react';

//- Constants
const FMT = {
  money: new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
}),
  date: new Intl.DateTimeFormat('ar-EG'),
}

// Helper function to round money to nearest 100
const roundToNearest100 = (value) => Math.round(value / 100) * 100;
const getPropertyStake = (property) => Number(property.stake ?? 1);
const getStakedPropertyIncome = (property) => property.units.contracts.income * getPropertyStake(property);

const PURP = {
  'residential': 'سكني',
  'medical': 'طبي',
  'commercial': 'تجاري',
  'administrative': 'إداري',
};


export function StatsOverview() {
  const userIsAdmin = isAdmin();
  const userCanAct = canPerformActions();

  // Don't show stats if user is not an admin
  if (!userIsAdmin) {
    return null;
  }

  const statsQuery = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const { properties } = (await server.get('users/0/properties')).data.data;
      
      // Calculate overview stats
      const totalProperties = properties.length;
      const totalUnits = properties.reduce((sum, p) => sum + p.units.count, 0);
      const totalContracts = properties.reduce((sum, p) => sum + p.units.contracts.count, 0);
      const totalMonthlyIncome = properties.reduce((sum, p) => sum + p.units.contracts.income, 0);
      
      return {
        totalProperties,
        totalUnits,
        totalContracts,
        totalMonthlyIncome,
      };
    },
  });

  if (statsQuery.isLoading) {
    return (
      <section id="stats-overview">
        <div className="stats-loading">جاري تحميل الإحصائيات...</div>
      </section>
    );
  }

  const stats = statsQuery.data;

  return (
    <section id="stats-overview">
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-icon-wrapper primary-bg">
            <DollarSign size={24} strokeWidth={2} />
          </div>
          <div className="stat-content">
            <p className="stat-label">الدخل الشهري</p>
            <h3 className="stat-value">
              {FMT.money.format(stats.totalMonthlyIncome)} 
              <span className="currency-eg">
                <span className="currency-line">جنيه</span>
                <span className="currency-line">مصري</span>
              </span>
            </h3>
            <p className="stat-description">إجمالي الإيرادات المتوقعة</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper blue-bg">
            <Building2 size={24} strokeWidth={2} />
          </div>
          <div className="stat-content">
            <p className="stat-label">العقارات</p>
            <h3 className="stat-value">{stats.totalProperties}</h3>
            <p className="stat-description">عقار في المحفظة</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper purple-bg">
            <Home size={24} strokeWidth={2} />
          </div>
          <div className="stat-content">
            <p className="stat-label">الوحدات</p>
            <h3 className="stat-value">{stats.totalUnits}</h3>
            <p className="stat-description">وحدة إجمالية</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper green-bg">
            <FileText size={24} strokeWidth={2} />
          </div>
          <div className="stat-content">
            <p className="stat-label">العقود النشطة</p>
            <h3 className="stat-value">{stats.totalContracts}</h3>
            <p className="stat-description">عقد نشط</p>
          </div>
        </div>
      </div>
    </section>
  );
}


export function Properties() {
  const addPropertyModalRef = useRef();
  const userIsAdmin = isAdmin();
  const userCanAct = canPerformActions();

  const propsQuery = useQuery({
    queryKey: ['0', 'properties'],
    queryFn: async () => {
      const { properties } = (await server.get('users/0/properties')).data.data;
      // const { properties } = await new Promise((resolve) => setTimeout(resolve, 100000));
      return properties;
    },
  });

  // Filter out specific property for non-admin users
  const filteredProperties = propsQuery.data 
    ? userIsAdmin 
      ? propsQuery.data 
      : propsQuery.data.filter(p => p._id !== '68e12428f9907514fecb6229')
    : [];

  // Calculate property stats
  const propertyStats = filteredProperties.length > 0 ? {
    totalProperties: filteredProperties.length,
    totalUnits: filteredProperties.reduce((sum, p) => sum + p.units.count, 0),
    totalContracts: filteredProperties.reduce((sum, p) => sum + p.units.contracts.count, 0),
    totalMonthlyIncome: filteredProperties.reduce((sum, p) => sum + getStakedPropertyIncome(p), 0),
  } : null;

  const handleSubmit = async function(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const propertyData = {
      name: formData.get('name'),
      purpose: formData.get('purpose'),
    };
    await server.post('users/0/properties', propertyData);
    propsQuery.refetch();
    addPropertyModalRef.current.close();
    e.target.reset();
  };

  return (
    <>
      <section id="properties">
        <div className="section-header">
            <div className="section-header-content">
                <Building2 className="section-icon" size={28} strokeWidth={1} />
                <div>
                    <h2 className="section-title">العقارات</h2>
                    <p className="section-subtitle">ادر محفظة العقارات الخاصة بك</p>
                </div>
            </div>

            {/* Property Statistics - Only visible for admin users */}
            {userIsAdmin && propertyStats && (
              <div className="property-quick-stats">
                <div className="quick-stat">
                  <Building2 size={16} strokeWidth={2} />
                  <span className="quick-stat-value">{propertyStats.totalProperties}</span>
                  <span className="quick-stat-label">عقار</span>
                </div>
                <div className="stat-divider"></div>
                <div className="quick-stat">
                  <Home size={16} strokeWidth={2} />
                  <span className="quick-stat-value">{propertyStats.totalUnits}</span>
                  <span className="quick-stat-label">وحدة</span>
                </div>
                <div className="stat-divider"></div>
                <div className="quick-stat">
                  <FileText size={16} strokeWidth={2} />
                  <span className="quick-stat-value">{propertyStats.totalContracts}</span>
                  <span className="quick-stat-label">عقد</span>
                </div>
                <div className="stat-divider"></div>
                <div className="quick-stat income-stat">
                  <DollarSign size={16} strokeWidth={2} />
                  <span className="quick-stat-value">
                    {FMT.money.format(roundToNearest100(propertyStats.totalMonthlyIncome))}
                  </span>
                  <span className="quick-stat-label">ج.م / شهر</span>
                </div>
              </div>
            )}

            {userCanAct && (
                <button disabled={propsQuery.isLoading} className="add-property-btn" onClick={() => { addPropertyModalRef.current.showModal() }}>
                    <Plus size={18} strokeWidth={2} />
                    إضافة عقار
                </button>
            )}
        </div>

        <div className="properties-content">
          {propsQuery.isLoading ? (
            <div className="loading-holder">
              جاري التحميل
            </div>
          ) : (
            <div className="properties-grid">
              {filteredProperties.map((property) => (
                <div className="asset-card" key={property._id}>
                  <div className="asset-header">
                    <Link to={`/properties/${property._id}`} className="asset-title">
                      {property.name}
                      <ArrowUpLeft size={18} />
                    </Link>

                    <span className="asset-purpose">{PURP[property.purpose]}</span>
                  </div>

                  <div className="asset-stats">
                      <div className="stat-item">
                          <span className="stat-value">{property.units.count}</span>
                          <span className="stat-label">وحدات</span>
                      </div>

                      {userIsAdmin && (
                        <div className="stat-item" style={{ gridRow: "span 2", backgroundColor: "#dcefff" }}>
                            <span className="stat-value main-stat money">
                              {FMT.money.format(roundToNearest100(getStakedPropertyIncome(property)))}
                              <span className="currency-eg small">
                                <span className="currency-line">جنــيــه</span>
                                <span className="currency-line">مصري</span>
                              </span>
                            </span>
                            <span className="stat-label">دخل شهري</span>
                        </div>
                      )}
                      
                      <div className="stat-item">
                          <span className="stat-value">{property.units.contracts.count}</span>
                          <span className="stat-label">عقود</span>
                      </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <dialog ref={addPropertyModalRef} className="modal add-property-modal">
        <h3 className="modal-title">إضافة عقار جديد</h3>
            
        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <input required id="property-name" type="text" name="name" className="form-input" placeholder="اسم العقار" autoComplete="off" />
            <select id="property-purpose" name="purpose" className="form-select">
              {Object.entries(PURP).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={() => { addPropertyModalRef.current.close() }}>إلغاء</button>
            <button type="submit" className="btn-primary">إضافة العقار</button>
          </div>
        </form>
      </dialog>
    </>
  );
}



export default function Dashboard() {
  return (
    <div className="dashboard-page">
      <Properties />
    </div>
  )
}
