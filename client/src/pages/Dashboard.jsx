//- React Ecosystem
import { useRef } from 'react';
import { Link } from 'react-router';

//- TanStack
import { useQuery } from '@tanstack/react-query';

//- Globals
import {
  server,
} from '@lib/index.js';

//- Assets & Styles
import './Dashboard.css';
import {
  Building2,
  Plus,
  ArrowUpLeft
} from 'lucide-react';

//- Constants
const FMT = {
  money: new Intl.NumberFormat('en-US'),
  date: new Intl.DateTimeFormat('ar-EG'),
}

const PURP = {
  'residential': 'سكني',
  'medical': 'طبي',
  'commercial': 'تجاري',
  'administrative': 'إداري',
};



export function Properties() {
  const addPropertyModalRef = useRef();

  const propsQuery = useQuery({
    queryKey: ['0', 'properties'],
    queryFn: async () => {
      const { properties } = (await server.get('users/0/properties')).data.data;
      // const { properties } = await new Promise((resolve) => setTimeout(resolve, 100000));
      return properties;
    },
  });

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
            <div className="section-header-content"> {/* Should be grid? */}
                <Building2 className="section-icon" size={28} strokeWidth={1} />
                <div>
                    <h2 className="section-title">العقارات</h2>
                    <p className="section-subtitle">ادر محفظة العقارات الخاصة بك</p>
                </div>
            </div>

            <button disabled={propsQuery.isLoading} className="add-property-btn" onClick={() => { addPropertyModalRef.current.showModal() }}>
                <Plus size={18} strokeWidth={2} />
                إضافة عقار
            </button>
        </div>

        <div className="properties-content">
          {propsQuery.isLoading ? (
            <div className="loading-holder">
              جاري التحميل
            </div>
          ) : (
            <div className="properties-grid">
              {propsQuery.data.map((property) => (
                <div className="asset-card">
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

                      <div className="stat-item" style={{ gridRow: "span 2", backgroundColor: "#dcefff" }}>
                          <span className="stat-value main-stat">${FMT.money.format(property.units.contracts.income)}</span> {/* Add prefix unit */}
                          <span className="stat-label">دخل الشهري</span>
                      </div>
                      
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



export default function Home() {
  return (
    <div className="dashboard-page">
      <Properties />
    </div>
  )
}
