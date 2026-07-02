//- React Ecosystem
import { useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router';

//- TanStack Query
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

//- Globals
import {
    server,
    isAdmin,
    canPerformActions,
} from '@lib/index.js';

//- Assets & Styles
import './Property.css';
import { 
    Building2, 
    Plus, 
    Trash2,
    Home,
    ArrowUpLeft,
    Edit2,
    Save,
    X,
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

const getInitialUnitForm = (purpose = 'residential') => ({
    name: '',
    number: '',
    purpose: purpose || 'residential',
});
const getPropertyStake = (property) => Number(property?.stake ?? 1);
const formatStake = (property) => `${Math.round(getPropertyStake(property) * 100)}%`;
const shouldShowStake = (property) => Math.abs(getPropertyStake(property) - 1) > 0.000001;

export default function Property() {
    const { propertyId } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const addUnitModalRef = useRef();
    const userIsAdmin = isAdmin();
    const userCanAct = canPerformActions();
    
    const [unitForm, setUnitForm] = useState(getInitialUnitForm());
    const [isEditingProperty, setIsEditingProperty] = useState(false);
    const [propertyForm, setPropertyForm] = useState({ name: '', purpose: '', stake: 1 });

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

    // Add unit mutation
    const addUnitMutation = useMutation({
        mutationFn: async (unitData) => {
            await server.post(`properties/${propertyId}/units`, unitData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['units', propertyId] });
            addUnitModalRef.current.close();
            setUnitForm(getInitialUnitForm(propertyData?.purpose));
        },
        onError: (error) => {
            console.error('Error adding unit:', error);
        },
    });

    // Update property mutation
    const updatePropertyMutation = useMutation({
        mutationFn: async (propertyData) => {
            const response = await server.patch(`properties/${propertyId}`, propertyData);
            return response.data.data.property;
        },
        onSuccess: (updatedProperty) => {
            if (updatedProperty) {
                queryClient.setQueryData(['property', propertyId], updatedProperty);
            }
            queryClient.invalidateQueries({ queryKey: ['property', propertyId] });
            queryClient.invalidateQueries({ queryKey: ['0', 'properties'] });
            setIsEditingProperty(false);
        },
        onError: (error) => {
            console.error('Error updating property:', error);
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

    // Property edit handlers
    const handleEditProperty = () => {
        setPropertyForm({
            name: property.name,
            purpose: property.purpose,
            stake: getPropertyStake(property),
        });
        setIsEditingProperty(true);
    };

    const handleSaveProperty = () => {
        const stake = Number(propertyForm.stake);
        updatePropertyMutation.mutate({
            ...propertyForm,
            stake: Number.isFinite(stake) ? stake : 1,
        });
    };

    const handleCancelEdit = () => {
        setIsEditingProperty(false);
        setPropertyForm({ name: '', purpose: '', stake: 1 });
    };
    
    const handleAddUnitSave = (e) => {
        e.preventDefault();
        if (!unitForm.number.trim()) return;
        
        addUnitMutation.mutate({
            name: unitForm.name,
            position: {
                number: unitForm.number,
                floor: unitForm.floor || 0,
            },
            purpose: unitForm.purpose,
            property: propertyId
        });
    };

    const handleOpenAddUnitModal = () => {
        setUnitForm(getInitialUnitForm(property.purpose));
        addUnitModalRef.current.showModal();
    };

    const handleCloseAddUnitModal = () => {
        addUnitModalRef.current.close();
        setUnitForm(getInitialUnitForm(property.purpose));
    };

    return (
        <div className="property-page">
            <div className="property-header">
                <div className="property-header-content">
                    {isEditingProperty ? (
                        <div className="property-edit-form">
                            <input
                                type="text"
                                value={propertyForm.name}
                                onChange={(e) => setPropertyForm({ ...propertyForm, name: e.target.value })}
                                className="property-title-input"
                                placeholder="اسم العقار"
                            />
                            <select
                                value={propertyForm.purpose}
                                onChange={(e) => setPropertyForm({ ...propertyForm, purpose: e.target.value })}
                                className="property-purpose-select"
                            >
                                {Object.entries(PURP).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </select>
                            <label className="property-stake-field" htmlFor="property-stake">
                                <span>الحصة</span>
                                <input
                                    id="property-stake"
                                    type="number"
                                    min="0"
                                    max="1"
                                    step="0.01"
                                    value={propertyForm.stake}
                                    onChange={(e) => setPropertyForm({ ...propertyForm, stake: e.target.value })}
                                    className="property-stake-input"
                                />
                            </label>
                        </div>
                    ) : (
                        <>
                            <h1 className="property-title">{property.name}</h1>
                            <span className="property-purpose-badge">{PURP[property.purpose]}</span>
                            {shouldShowStake(property) && (
                                <span className="property-stake-badge">الحصة {formatStake(property)}</span>
                            )}
                        </>
                    )}
                </div>
                
                {userCanAct && (
                    <div className="property-actions">
                        {isEditingProperty ? (
                            <>
                                <button className="action-btn success" onClick={handleSaveProperty}>
                                    <Save size={16} strokeWidth={1.5} />
                                    حفظ
                                </button>
                                <button className="action-btn secondary" onClick={handleCancelEdit}>
                                    <X size={16} strokeWidth={1.5} />
                                    إلغاء
                                </button>
                            </>
                        ) : (
                            <>
                                <button className="action-btn primary" onClick={handleEditProperty}>
                                    <Edit2 size={16} strokeWidth={1.5} />
                                    تعديل
                                </button>
                                <button className="action-btn danger" onClick={handleDeleteProperty}>
                                    <Trash2 size={16} strokeWidth={1.5} />
                                    حذف العقار
                                </button>
                            </>
                        )}
                    </div>
                )}
            </div>

            <div className="units-section">
                <div className="section-header">
                    <div className="section-header-content">
                        <Home className="section-icon" size={28} strokeWidth={1} />
                        <div>
                            <h2 className="section-title">الوحدات</h2>
                            <p className="section-subtitle">ادر الوحدات الخاصة بالعقار</p>
                        </div>
                    </div>
                    
                    {userCanAct && (
                        <button className="action-btn primary" onClick={handleOpenAddUnitModal}>
                            <Plus size={18} strokeWidth={2} />
                            إضافة وحدة
                        </button>
                    )}
                </div>
                
                <div className="units-grid">
                    {units.map((unit) => (
                        <div className="asset-card">
                            <div className="asset-header">
                                <Link to={`units/${unit._id}`} className="asset-title">
                                    {unit.name || `وحدة ${unit.position.number}`}
                                    <ArrowUpLeft size={18} />
                                </Link>

                                <span className="asset-purpose">{PURP[unit.purpose]}</span>
                            </div>

                            <div className="asset-stats">
                                <div className="stat-item">
                                    <span className="stat-value">{unit.contracts.count}</span>
                                    <span className="stat-label">عقود</span>
                                </div>

                                {/* Show income only if user is admin OR if there are multiple units */}
                                {(userIsAdmin || units.length > 1) && (
                                    <div className="stat-item" style={{ backgroundColor: "#dcefff" }}>
                                        <span className="stat-value">${FMT.money.format(unit.contracts.income)}</span> {/* Add prefix unit */}
                                        <span className="stat-label">دخل شهري</span>
                                    </div>
                                )}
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

            <dialog ref={addUnitModalRef} className="modal add-unit-modal">
                <h3 className="modal-title">إضافة وحدة جديدة</h3>
                
                <form className="modal-form" onSubmit={handleAddUnitSave}>
                    <div className="form-row">
                        <input 
                            id="unit-name" 
                            type="text" 
                            name="name" 
                            className="form-input" 
                            placeholder="اسم الوحدة" 
                            value={unitForm.name}
                            onChange={(e) => setUnitForm({ ...unitForm, name: e.target.value })}
                            autoComplete="off" 
                        />
                        <select 
                            id="unit-purpose" 
                            name="purpose" 
                            className="form-select" 
                            value={unitForm.purpose}
                            onChange={(e) => setUnitForm({ ...unitForm, purpose: e.target.value })}
                        >
                            {Object.entries(PURP).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                        <input 
                            required 
                            id="unit-number" 
                            type="text" 
                            name="number" 
                            className="form-input" 
                            placeholder="رقم الوحدة" 
                            value={unitForm.number}
                            onChange={(e) => setUnitForm({ ...unitForm, number: e.target.value })}
                            autoComplete="off" 
                        />
                    </div>

                    <div className="modal-actions">
                        <button type="button" className="btn-secondary" onClick={handleCloseAddUnitModal}>إلغاء</button>
                        <button type="submit" className="btn-primary">إضافة الوحدة</button>
                    </div>
                </form>
            </dialog>
        </div>
    );
}
