import './Property.css';
import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router';
import { server } from '@lib/index.js';
import { Link } from 'react-router';

const purposeOptions = ['سكني', 'تجاري', 'طبي', 'أخرى'];
const statusOptions = ['مشغول', 'شاغر'];

export default function Property() {
    const { propertyId } = useParams();
    const [editMode, setEditMode] = useState(false);
    const [property, setProperty] = useState(null);
    const [editProperty, setEditProperty] = useState(null);
    const [units, setUnits] = useState([]);
    const [managers, setManagers] = useState([]);
    const [editManagers, setEditManagers] = useState([]);
    const [managerForm, setManagerForm] = useState({ name: '', email: '' });
    const [editingManagerId, setEditingManagerId] = useState(null);
    const [editingManagerForm, setEditingManagerForm] = useState({ name: '', email: '' });
    const [unitEditId, setUnitEditId] = useState(null);
    const [unitForm, setUnitForm] = useState({ number: '', purpose: 'سكني', status: 'شاغر' });
    const [addingUnit, setAddingUnit] = useState(false);
    const [deleteUnitId, setDeleteUnitId] = useState(null);

    // Helper to refresh property data
    const refreshProperty = useCallback(async () => {
        try {
            const response = await server.get(`/api/properties/${propertyId}`);
            const data = response.data;
            
            setProperty(data);
            setEditProperty(data);
            setUnits(data.units || []);
            setManagers(data.managers || []);
            setEditManagers(data.managers || []);
        } catch (error) {
            console.error('Error fetching property data:', error);
            // Could add user notification here
        }
    }, [propertyId]);

    // Load property data on component mount
    useEffect(() => {
        refreshProperty();
    }, [refreshProperty]);

    if (!property) return <div>Loading...</div>;

    // Handlers for property info
    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditProperty((prev) => ({ ...prev, [name]: value }));
    };
    // Property edit/save
    const handleSave = async () => {
        try {
            await server.put(`/api/properties/${propertyId}`, {
                ...editProperty,
                managers: editManagers
            });
            refreshProperty();
            setEditMode(false);
            setEditingManagerId(null);
        } catch (error) {
            console.error('Error saving property:', error);
            // Could add user notification here
        }
    };
    const handleCancel = () => {
        setEditProperty(property);
        setEditManagers(managers);
        setEditMode(false);
        setEditingManagerId(null);
    };

    // Property delete
    const handleDeleteProperty = async () => {
        if (window.confirm('هل أنت متأكد من حذف العقار؟')) {
            try {
                await server.delete(`/api/properties/${propertyId}`);
                window.location.href = '/properties';
            } catch (error) {
                console.error('Error deleting property:', error);
                // Could add user notification here
            }
        }
    };

    // Managers CRUD (update property)
    const handleManagerFormChange = (e) => {
        const { name, value } = e.target;
        setManagerForm((prev) => ({ ...prev, [name]: value }));
    };
    
    const handleAddManager = async () => {
        if (!managerForm.name.trim() || !managerForm.email.trim()) return;
        
        try {
            const newManagers = [...editManagers, { ...managerForm }];
            await server.put(`/api/properties/${propertyId}`, {
                ...editProperty,
                managers: newManagers
            });
            setManagerForm({ name: '', email: '' });
            refreshProperty();
        } catch (error) {
            console.error('Error adding manager:', error);
            // Could add user notification here
        }
    };
    
    const handleRemoveManager = async (idx) => {
        try {
            const newManagers = editManagers.filter((_, i) => i !== idx);
            await server.put(`/api/properties/${propertyId}`, {
                ...editProperty,
                managers: newManagers
            });
            refreshProperty();
        } catch (error) {
            console.error('Error removing manager:', error);
            // Could add user notification here
        }
    };
    // Edit manager inline
    const handleEditManager = (manager) => {
        setEditingManagerId(manager.id);
        setEditingManagerForm({ name: manager.name, email: manager.email });
    };
    
    const handleEditingManagerFormChange = (e) => {
        const { name, value } = e.target;
        setEditingManagerForm((prev) => ({ ...prev, [name]: value }));
    };
    
    const handleSaveManagerEdit = async (idx) => {
        try {
            const newManagers = editManagers.map((m, i) => 
                i === idx ? { ...editingManagerForm } : m
            );
            
            await server.put(`/api/properties/${propertyId}`, {
                ...editProperty,
                managers: newManagers
            });
            
            setEditingManagerId(null);
            refreshProperty();
        } catch (error) {
            console.error('Error updating manager:', error);
            // Could add user notification here
        }
    };
    
    const handleCancelManagerEdit = () => {
        setEditingManagerId(null);
    };

    // Handlers for units CRUD
    const handleUnitEdit = (unit) => {
        setUnitEditId(unit.id);
        setUnitForm({ 
            number: unit.position?.number || '', 
            purpose: unit.purpose, 
            status: unit.status || 'شاغر' 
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
                purpose: unitForm.purpose,
                status: unitForm.status
            });
            
            setUnitEditId(null);
            setUnitForm({ number: '', purpose: 'سكني', status: 'شاغر' });
            refreshProperty();
        } catch (error) {
            console.error('Error updating unit:', error);
            // Could add user notification here
        }
    };
    // Initial unit form state
    const initialUnitForm = { number: '', purpose: 'سكني', status: 'شاغر' };
    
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
        setAddingUnit(true);
        setUnitForm(initialUnitForm);
    };
    
    const handleAddUnitSave = async () => {
        try {
            await server.post('/api/units', {
                position: {
                    number: unitForm.number,
                    floor: unitForm.floor || 0,
                },
                purpose: unitForm.purpose,
                status: unitForm.status,
                property: propertyId
            });
            
            setAddingUnit(false);
            setUnitForm(initialUnitForm);
            refreshProperty();
        } catch (error) {
            console.error('Error adding unit:', error);
            // Could add user notification here
        }
    };
    
    const handleAddUnitCancel = () => {
        setAddingUnit(false);
        setUnitForm(initialUnitForm);
    };

    return (
        <div className="property-page">
            <section className="property-info">
                <div className="property-edit-bar">
                    {!editMode ? (
                        <>
                        <button className="edit-btn" onClick={() => setEditMode(true)}>
                            تعديل
                        </button>
                        <button className="delete-btn" onClick={handleDeleteProperty} style={{ marginRight: '1rem' }}>
                            حذف العقار
                        </button>
                        </>
                    ) : (
                        <>
                            <button className="save-btn" onClick={handleSave}>حفظ</button>
                            <button className="cancel-btn" onClick={handleCancel}>إلغاء</button>
                        </>
                    )}
                </div>
                <h2 className="property-title">{editMode ? (
                    <input
                        className="input-title"
                        name="name"
                        value={editProperty.name}
                        onChange={handleEditChange}
                        required
                    />
                ) : property.name}</h2>
                <div className="property-details">
                    <div><strong>المالك:</strong> {editMode ? (
                        <input name="owner" value={editProperty.owner?.name || ''} onChange={handleEditChange} required />
                    ) : property.owner?.name || ''}</div>
                    <div><strong>عدد الوحدات:</strong> {units.length}</div>
                    <div><strong>الغرض/الاستخدام:</strong> {editMode ? (
                        <select name="purpose" value={editProperty.purpose} onChange={handleEditChange}>
                            {purposeOptions.map((p) => <option key={p} value={p}>{p}</option>)}
                        </select>
                    ) : property.purpose}</div>
                    <div><strong>العنوان:</strong> {editMode ? (
                        <input name="address" value={editProperty.address} onChange={handleEditChange} required />
                    ) : property.address}</div>
                    <div><strong>الموقع:</strong> {editMode ? (
                        <input name="location" value={editProperty.location} onChange={handleEditChange} required />
                    ) : property.location}</div>
                </div>
                <div className="property-description">
                    <strong>الوصف:</strong> {editMode ? (
                        <textarea name="description" value={editProperty.description} onChange={handleEditChange} rows={2} />
                    ) : property.description}
                </div>
            </section>
            <section className="managers-section">
                <h3 className="managers-title">المديرون</h3>
                <ul className="managers-list">
                    {(editMode ? editManagers : managers).map((manager, idx) => (
                        <li key={idx} className="manager-item">
                            {editMode && editingManagerId === idx ? (
                                <>
                                    <input
                                        className="manager-input"
                                        name="name"
                                        value={editingManagerForm.name}
                                        onChange={handleEditingManagerFormChange}
                                        placeholder="اسم المدير"
                                    />
                                    <input
                                        className="manager-input"
                                        name="email"
                                        value={editingManagerForm.email}
                                        onChange={handleEditingManagerFormChange}
                                        placeholder="البريد الإلكتروني"
                                    />
                                    <button className="save-btn" style={{ minWidth: 60, fontSize: '0.95rem' }} onClick={() => handleSaveManagerEdit(idx)}>حفظ</button>
                                    <button className="cancel-btn" style={{ minWidth: 60, fontSize: '0.95rem' }} onClick={handleCancelManagerEdit}>إلغاء</button>
                                </>
                            ) : (
                                <>
                                    <span className="manager-name">{manager.name}</span>
                                    <span className="manager-email">{manager.email}</span>
                                    {editMode && (
                                        <>
                                            <button className="edit-btn" style={{ minWidth: 60, fontSize: '0.95rem' }} onClick={() => { setEditingManagerId(idx); setEditingManagerForm(manager); }}>تعديل</button>
                                            <button className="delete-btn" onClick={() => handleRemoveManager(idx)} title="حذف المدير">حذف</button>
                                        </>
                                    )}
                                </>
                            )}
                        </li>
                    ))}
                </ul>
                {editMode && (
                    <div className="manager-form">
                        <input
                            name="name"
                            value={managerForm.name}
                            onChange={handleManagerFormChange}
                            placeholder="اسم المدير"
                            className="manager-input"
                        />
                        <input
                            name="email"
                            value={managerForm.email}
                            onChange={handleManagerFormChange}
                            placeholder="البريد الإلكتروني"
                            className="manager-input"
                        />
                        <button className="add-unit-btn" onClick={handleAddManager} style={{ minWidth: 80 }}>إضافة</button>
                    </div>
                )}
            </section>
            <section className="units-section">
                <div className="units-header">
                    <h3>الوحدات</h3>
                    <button className="add-unit-btn" onClick={handleAddUnit}>+ إضافة وحدة</button>
                </div>
                <div className="units-grid">
                    {units.map((unit) => (
                        unitEditId === unit._id ? (
                            <div className="unit-card unit-edit-card" key={unit._id}>
                                <input name="number" value={unitForm.number} onChange={handleUnitFormChange} placeholder="رقم الوحدة" />
                                    <select name="purpose" value={unitForm.purpose} onChange={handleUnitFormChange}>
                                        {purposeOptions.map((p) => <option key={p} value={p}>{p}</option>)}
                                    </select>
                                    <select name="status" value={unitForm.status} onChange={handleUnitFormChange}>
                                        {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                <div className="unit-edit-actions">
                                    <button className="save-btn" onClick={handleUnitSave}>حفظ</button>
                                    <button className="cancel-btn" onClick={handleUnitCancel}>إلغاء</button>
                                </div>
                            </div>
                        ) : (
                            <Link to={`/properties/${propertyId}/units/${unit._id}`} className="unit-card" key={unit._id} style={{ textDecoration: 'none', color: 'inherit' }}>
                <h4>وحدة {unit.position?.number ?? ''}</h4>
                                        <p>الغرض: {unit.purpose}</p>
                                        <p>الحالة: {unit.status}</p>
            </Link>
                        )
                    ))}
                    {addingUnit && (
                        <div className="unit-card unit-edit-card">
                            <input name="number" value={unitForm.number} onChange={handleUnitFormChange} placeholder="رقم الوحدة" />
                            <select name="purpose" value={unitForm.purpose} onChange={handleUnitFormChange}>
                                {purposeOptions.map((p) => <option key={p} value={p}>{p}</option>)}
                            </select>
                            <select name="status" value={unitForm.status} onChange={handleUnitFormChange}>
                                {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                            <div className="unit-edit-actions">
                                <button className="save-btn" onClick={handleAddUnitSave}>إضافة</button>
                                <button className="cancel-btn" onClick={handleAddUnitCancel}>إلغاء</button>
                            </div>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}