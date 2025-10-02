//- React Ecosystem
import { useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router';

//- TanStack Query
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

//- Globals
import {
    server,
} from '@lib/index.js';

//- Assets & Styles
import './Property.css';
import { 
    Building2, 
    Plus, Trash2,
    Home,
    ArrowUpLeft,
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


const purposeOptions = ['سكني', 'تجاري', 'طبي', 'أخرى'];

export default function Property() {
    const { propertyId } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const addUnitModalRef = useRef();
    
    const [unitForm, setUnitForm] = useState({ number: '', purpose: 'سكني' });

    // Fetch property data
    const { data: propertyData, isLoading: isLoadingProperty } = useQuery({
        queryKey: ['property', propertyId],
        queryFn: async () => {
            const response = await server.get(`properties/${propertyId}`);
            return response.data.data.property;
        },
    });

    // Fetch units data
    const { data: unitsData = [], isLoading: isLoadingUnits } = useQuery({
        queryKey: ['units', propertyId],
        queryFn: async () => {
            const response = await server.get(`properties/${propertyId}/units`);
            return response.data.data.units;
        },
    });

    // Delete property mutation
    const deletePropertyMutation = useMutation({
        mutationFn: async () => {
            await server.delete(`properties/${propertyId}`);
        },
        onSuccess: () => {
            navigate('/');
        },
        onError: (error) => {
            console.error('Error deleting property:', error);
        },
    });

    // Update unit mutation
    const updateUnitMutation = useMutation({
        mutationFn: async ({ unitId, unitData }) => {
            await server.put(`/api/units/${unitId}`, unitData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['units', propertyId] });
            setUnitEditId(null);
            setUnitForm({ number: '', purpose: 'سكني' });
        },
        onError: (error) => {
            console.error('Error updating unit:', error);
        },
    });

    // Add unit mutation
    const addUnitMutation = useMutation({
        mutationFn: async (unitData) => {
            await server.post(`properties/${propertyId}/units`, unitData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['units', propertyId] });
            addUnitModalRef.current.close();
            setUnitForm({ number: '', purpose: 'سكني' });
        },
        onError: (error) => {
            console.error('Error adding unit:', error);
        },
    });

    const property = propertyData;
    const units = unitsData;

    if (isLoadingProperty || isLoadingUnits) return (
        <div className="property-page">
            <div className="loading-state">
                <Building2 size={48} strokeWidth={1} className="empty-icon" />
                <p>جاري تحميل بيانات العقار...</p>
            </div>
        </div>
    );

    if (!property) return (
        <div className="property-page">
            <div className="loading-state">
                <Building2 size={48} strokeWidth={1} className="empty-icon" />
                <p>العقار غير موجود</p>
            </div>
        </div>
    );

    // Property delete handler
    const handleDeleteProperty = () => {
        if (window.confirm('هل أنت متأكد من حذف العقار؟')) {
            deletePropertyMutation.mutate();
        }
    };

    // Handlers for units CRUD
    const handleUnitFormChange = (e) => {
        const { name, value } = e.target;
        setUnitForm((prev) => ({ ...prev, [name]: value }));
    };
    
    const handleAddUnitSave = (e) => {
        e.preventDefault();
        if (!unitForm.number.trim()) return;
        
        addUnitMutation.mutate({
            position: {
                number: unitForm.number,
                floor: unitForm.floor || 0,
            },
            purpose: unitForm.purpose,
            property: propertyId
        });
    };

    return (
        <div className="property-page">
            {/* Property Header */}
            <div className="property-header">
                <div className="property-header-content">
                    <h1 className="property-title">{property.name}</h1>
                </div>
                
                <div className="property-actions">
                    <button className="action-btn danger" onClick={handleDeleteProperty}>
                        <Trash2 size={16} strokeWidth={1.5} />
                        حذف العقار
                    </button>
                </div>
            </div>

            {/* Units Section */}
            <div className="units-section">
                <div className="section-header">
                    <div className="section-header-content">
                        <Home className="section-icon" size={28} strokeWidth={1} />
                        <div>
                            <h2 className="section-title">الوحدات</h2>
                            <p className="section-subtitle">ادر الوحدات الخاصة بالعقار</p>
                        </div>
                    </div>
                    
                    <button className="action-btn primary" onClick={() => { addUnitModalRef.current.showModal() }}>
                        <Plus size={18} strokeWidth={2} />
                        إضافة وحدة
                    </button>
                </div>
                
                <div className="units-grid">
                    {units.map((unit) => (
                        <div className="asset-card">
                            <div className="asset-header">
                                <Link to={`units/${property._id}`} className="asset-title">
                                    وحدة {unit.position.number}
                                    <ArrowUpLeft size={18} />
                                </Link>

                                <span className="asset-purpose">{PURP[unit.purpose]}</span>
                            </div>

                            <div className="asset-stats">
                                <div className="stat-item">
                                    <span className="stat-value">{unit.contracts.count}</span>
                                    <span className="stat-label">عقود</span>
                                </div>

                                <div className="stat-item" style={{ backgroundColor: "#dcefff" }}>
                                    <span className="stat-value">${FMT.money.format(unit.contracts.income)}</span> {/* Add prefix unit */}
                                    <span className="stat-label">دخل الشهري</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                
                {units.length === 0 && (
                    <div className="empty-state">
                        <Home className="empty-icon" size={48} strokeWidth={1} />
                        <h3>لا توجد وحدات</h3>
                        <p>لم يتم إضافة أي وحدات لهذا العقار حتى الآن. ابدأ بإضافة الوحدة الأولى.</p>
                    </div>
                )}
            </div>

            {/* Add Unit Dialog */}
            <dialog ref={addUnitModalRef} className="modal add-unit-modal">
                <h3 className="modal-title">إضافة وحدة جديدة</h3>
                
                <form className="modal-form" onSubmit={handleAddUnitSave}>
                    <div className="form-row">
                        <input
                            required
                            id="unit-number"
                            type="text"
                            name="number"
                            className="form-input"
                            placeholder="رقم الوحدة"
                            value={unitForm.number}
                            onChange={handleUnitFormChange}
                            autoComplete="off"
                        />
                        <select id="unit-purpose" name="purpose" className="form-select" defaultValue={property.purpose}>
                            {Object.entries(PURP).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="modal-actions">
                        <button type="button" className="btn-secondary" onClick={() => { addUnitModalRef.current.close() }}>
                            إلغاء
                        </button>
                        <button type="submit" className="btn-primary">
                            إضافة الوحدة
                        </button>
                    </div>
                </form>
            </dialog>
        </div>
    );
}