import './Property.css';
import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router';
import { server } from '@lib/index.js';
import { Link } from 'react-router';
import { 
    Building2, 
    Plus, 
    Home,
    Save,
    X,
    Edit3,
    Trash2
} from 'lucide-react';

const purposeOptions = ['سكني', 'تجاري', 'طبي', 'أخرى'];

export default function Property() {
    const { propertyId } = useParams();
    const [property, setProperty] = useState(null);
    const [editProperty, setEditProperty] = useState(null);
    const [editMode, setEditMode] = useState(false);
    const [units, setUnits] = useState([]);
    const [unitEditId, setUnitEditId] = useState(null);
    const [unitForm, setUnitForm] = useState({ number: '', purpose: 'سكني' });
    const [addingUnit, setAddingUnit] = useState(false);
    const [isAddUnitModalOpen, setIsAddUnitModalOpen] = useState(false);

    // Helper to refresh property data
    const refreshProperty = useCallback(async () => {
        try {
            const { property } = (await server.get(`properties/${propertyId}`)).data.data;
            const { units } = (await server.get(`properties/${propertyId}/units`)).data.data;
            
            setProperty(property);
            setEditProperty(property);
            setUnits(units);
        } catch (error) {
            console.error('Error fetching property data:', error);
            // Could add user notification here
        }
    }, [propertyId]);

    // Load property data on component mount
    useEffect(() => {
        refreshProperty();
    }, [refreshProperty]);

    if (!property) return (
        <div className="property-page">
            <div className="loading-state">
                <Building2 size={48} strokeWidth={1} className="empty-icon" />
                <p>جاري تحميل بيانات العقار...</p>
            </div>
        </div>
    );

    // Property edit/save handlers
    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditProperty((prev) => ({ ...prev, [name]: value }));
    };

    const handleSave = async () => {
        try {
            await server.patch(`properties/${propertyId}`, editProperty);
            refreshProperty();
            setEditMode(false);
        } catch (error) {
            console.error('Error saving property:', error);
            // Could add user notification here
        }
    };

    const handleCancel = () => {
        setEditProperty(property);
        setEditMode(false);
    };

    const handleDeleteProperty = async () => {
        if (window.confirm('هل أنت متأكد من حذف العقار؟')) {
            try {
                await server.delete(`properties/${propertyId}`);
                window.location.href = '/';
            } catch (error) {
                console.error('Error deleting property:', error);
                // Could add user notification here
            }
        }
    };

    // Handlers for units CRUD
    const handleUnitEdit = (unit) => {
        setUnitEditId(unit.id);
        setUnitForm({ 
            number: unit.position?.number || '', 
            purpose: unit.purpose
        });
    };
    
    const handleUnitFormChange = (e) => {
        const { name, value } = e.target;
        setUnitForm((prev) => ({ ...prev, [name]: value }));
    };
    
    const handleUnitSave = async () => {
        try {
            await server.put(`/api/units/${unitEditId}`, {
                position: {
                    number: unitForm.number,
                    floor: unitForm.floor || 0,
                },
                purpose: unitForm.purpose
            });
            
            setUnitEditId(null);
            setUnitForm({ number: '', purpose: 'سكني' });
            refreshProperty();
        } catch (error) {
            console.error('Error updating unit:', error);
            // Could add user notification here
        }
    };
    // Initial unit form state
    const initialUnitForm = { number: '', purpose: 'سكني' };
    
    const handleUnitCancel = () => {
        setUnitEditId(null);
        setUnitForm(initialUnitForm);
    };
    
    const handleUnitDelete = async (id) => {
        try {
            await server.delete(`/api/units/${id}`);
            setDeleteUnitId(null);
            refreshProperty();
        } catch (error) {
            console.error('Error deleting unit:', error);
            // Could add user notification here
        }
    };
    
    const handleAddUnit = () => {
        setIsAddUnitModalOpen(true);
        setUnitForm(initialUnitForm);
    };

    const handleCloseAddUnitModal = () => {
        setIsAddUnitModalOpen(false);
        setUnitForm(initialUnitForm);
    };
    
    const handleAddUnitSave = async (e) => {
        e.preventDefault();
        if (!unitForm.number.trim()) return;
        
        try {
            await server.post(`properties/${propertyId}/units`, {
                position: {
                    number: unitForm.number,
                    floor: unitForm.floor || 0,
                },
                purpose: unitForm.purpose,
                property: propertyId
            });
            
            handleCloseAddUnitModal();
            refreshProperty();
        } catch (error) {
            console.error('Error adding unit:', error);
            // Could add user notification here
        }
    };

    return (
        <div className="property-page">
            {/* Property Header */}
            <div className="property-header">
                <div className="property-header-content">
                    {editMode ? (
                        <input
                            className="property-title detail-input"
                            style={{ fontSize: '2rem', fontWeight: '800', border: '2px solid #3b82f6', background: 'white' }}
                            name="name"
                            value={editProperty.name}
                            onChange={handleEditChange}
                            required
                        />
                    ) : (
                        <h1 className="property-title">{property.name}</h1>
                    )}
                </div>
                
                <div className="property-actions">
                    {!editMode ? (
                        <>
                            <button className="action-btn secondary" onClick={() => setEditMode(true)}>
                                <Edit3 size={16} strokeWidth={1.5} />
                                تعديل
                            </button>
                            <button className="action-btn danger" onClick={handleDeleteProperty}>
                                <Trash2 size={16} strokeWidth={1.5} />
                                حذف العقار
                            </button>
                        </>
                    ) : (
                        <>
                            <button className="action-btn success" onClick={handleSave}>
                                <Save size={16} strokeWidth={1.5} />
                                حفظ
                            </button>
                            <button className="action-btn secondary" onClick={handleCancel}>
                                <X size={16} strokeWidth={1.5} />
                                إلغاء
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Units Section */}
            <div className="units-section">
                <div className="section-header">
                    <Home className="section-icon" size={24} strokeWidth={1.5} />
                    <h2 className="section-title">الوحدات</h2>
                </div>
                
                <div className="units-header">
                    <div></div>
                    <button className="action-btn primary" onClick={handleAddUnit}>
                        <Plus size={16} strokeWidth={1.5} />
                        إضافة وحدة
                    </button>
                </div>
                
                <div className="units-grid">
                    {units.map((unit) => (
                        unitEditId === unit._id ? (
                            <div className="unit-card unit-edit-card" key={unit._id}>
                                <div className="unit-edit-form">
                                    <div className="form-group">
                                        <label className="form-label">رقم الوحدة</label>
                                        <input 
                                            className="form-input"
                                            name="number" 
                                            value={unitForm.number} 
                                            onChange={handleUnitFormChange} 
                                            placeholder="رقم الوحدة" 
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">نوع الوحدة</label>
                                        <select 
                                            className="form-input"
                                            name="purpose" 
                                            value={unitForm.purpose} 
                                            onChange={handleUnitFormChange}
                                        >
                                            {purposeOptions.map((p) => (
                                                <option key={p} value={p}>{p}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <div className="unit-edit-actions">
                                    <button className="action-btn success" onClick={handleUnitSave}>
                                        <Save size={16} strokeWidth={1.5} />
                                        حفظ
                                    </button>
                                    <button className="action-btn secondary" onClick={handleUnitCancel}>
                                        <X size={16} strokeWidth={1.5} />
                                        إلغاء
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <Link 
                                to={`units/${unit._id}`} 
                                className="unit-card" 
                                key={unit._id}
                            >
                                <h4 className="unit-number">وحدة {unit.position?.number || 'غير محدد'}</h4>
                                <div className="unit-details">
                                    <div className="unit-detail">
                                        <span className="unit-detail-label">النوع:</span>
                                        <span className="unit-detail-value">{unit.purpose}</span>
                                    </div>
                                </div>
                            </Link>
                        )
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

            {/* Add Unit Modal */}
            {isAddUnitModalOpen && (
                <div className="modal-overlay" onClick={handleCloseAddUnitModal}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3 className="modal-title">إضافة وحدة جديدة</h3>
                            <button className="modal-close" onClick={handleCloseAddUnitModal}>
                                <X size={20} strokeWidth={1.5} />
                            </button>
                        </div>
                        
                        <form className="modal-form" onSubmit={handleAddUnitSave}>
                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="unit-number" className="form-label">
                                        رقم الوحدة <span className="required">*</span>
                                    </label>
                                    <input
                                        id="unit-number"
                                        type="text"
                                        name="number"
                                        className="form-input"
                                        placeholder="أدخل رقم الوحدة"
                                        value={unitForm.number}
                                        onChange={handleUnitFormChange}
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="unit-purpose" className="form-label">
                                        نوع الوحدة
                                    </label>
                                    <select
                                        id="unit-purpose"
                                        name="purpose"
                                        className="form-select"
                                        value={unitForm.purpose}
                                        onChange={handleUnitFormChange}
                                    >
                                        {purposeOptions.map(option => (
                                            <option key={option} value={option}>
                                                {option}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="modal-actions">
                                <button type="button" className="btn-secondary" onClick={handleCloseAddUnitModal}>
                                    إلغاء
                                </button>
                                <button type="submit" className="btn-primary" disabled={!unitForm.number.trim()}>
                                    <Plus size={16} strokeWidth={1.5} />
                                    إضافة الوحدة
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}