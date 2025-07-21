import './Property.css';
import { useState, useEffect } from 'react';
import { useParams } from 'react-router';
import axios from 'axios';
import { Link } from 'react-router';

const purposeOptions = ['سكني', 'تجاري', 'مكتبي', 'أخرى'];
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
    const [unitForm, setUnitForm] = useState({ number: '', status: 'شاغر', size: '', floor: '' });
    const [addingUnit, setAddingUnit] = useState(false);
    const [deleteUnitId, setDeleteUnitId] = useState(null);

    useEffect(() => {
        axios.get(`/api/properties/${propertyId}`).then(res => {
            setProperty(res.data);
            setEditProperty(res.data);
            setUnits(res.data.units || []);
            setManagers(res.data.managers || []);
            setEditManagers(res.data.managers || []);
        });
    }, [propertyId]);

    if (!property) return <div>Loading...</div>;

    // Add a helper to refresh property data
    const refreshProperty = () => {
        axios.get(`/api/properties/${propertyId}`).then(res => {
            setProperty(res.data);
            setEditProperty(res.data);
            setUnits(res.data.units || []);
            setManagers(res.data.managers || []);
            setEditManagers(res.data.managers || []);
        });
    };

    // Handlers for property info
    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditProperty((prev) => ({ ...prev, [name]: value }));
    };
    // Property edit/save
    const handleSave = () => {
        axios.put(`/api/properties/${propertyId}`, {
            ...editProperty,
            managers: editManagers
        }).then(() => {
            refreshProperty();
            setEditMode(false);
            setEditingManagerId(null);
        });
    };
    const handleCancel = () => {
        setEditProperty(property);
        setEditManagers(managers);
        setEditMode(false);
        setEditingManagerId(null);
    };

    // Property delete
    const handleDeleteProperty = () => {
        if (window.confirm('هل أنت متأكد من حذف العقار؟')) {
            axios.delete(`/api/properties/${propertyId}`).then(() => {
                window.location.href = '/properties';
            });
        }
    };

    // Managers CRUD (update property)
    const handleManagerFormChange = (e) => {
        const { name, value } = e.target;
        setManagerForm((prev) => ({ ...prev, [name]: value }));
    };
    const handleAddManager = () => {
        if (!managerForm.name.trim() || !managerForm.email.trim()) return;
        const newManagers = [...editManagers, { ...managerForm }];
        axios.put(`/api/properties/${propertyId}`, {
            ...editProperty,
            managers: newManagers
        }).then(() => {
            setManagerForm({ name: '', email: '' });
            refreshProperty();
        });
    };
    const handleRemoveManager = (idx) => {
        const newManagers = editManagers.filter((_, i) => i !== idx);
        axios.put(`/api/properties/${propertyId}`, {
            ...editProperty,
            managers: newManagers
        }).then(refreshProperty);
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
    const handleSaveManagerEdit = (idx) => {
        const newManagers = editManagers.map((m, i) => i === idx ? { ...editingManagerForm } : m);
        axios.put(`/api/properties/${propertyId}`, {
            ...editProperty,
            managers: newManagers
        }).then(() => {
            setEditingManagerId(null);
            refreshProperty();
        });
    };
    const handleCancelManagerEdit = () => {
        setEditingManagerId(null);
    };

    // Handlers for units CRUD (unchanged)
    const handleUnitEdit = (unit) => {
        setUnitEditId(unit.id);
        setUnitForm(unit);
    };
    const handleUnitFormChange = (e) => {
        const { name, value } = e.target;
        setUnitForm((prev) => ({ ...prev, [name]: value }));
    };
    const handleUnitSave = () => {
        axios.put(`/api/units/${unitEditId}`, unitForm).then(() => {
            setUnitEditId(null);
            setUnitForm({ number: '', status: 'شاغر', size: '', floor: '' });
            refreshProperty();
        });
    };
    const handleUnitCancel = () => {
        setUnitEditId(null);
        setUnitForm({ number: '', status: 'شاغر', size: '', floor: '' });
    };
    const handleUnitDelete = (id) => {
        axios.delete(`/api/units/${id}`).then(() => {
            setDeleteUnitId(null);
            refreshProperty();
        });
    };
    const handleAddUnit = () => {
        setAddingUnit(true);
        setUnitForm({ number: '', status: 'شاغر', size: '', floor: '' });
    };
    const handleAddUnitSave = () => {
        axios.post('/api/units', {
            ...unitForm,
            property: propertyId
        }).then(() => {
            setAddingUnit(false);
            setUnitForm({ number: '', status: 'شاغر', size: '', floor: '' });
            refreshProperty();
        });
    };
    const handleAddUnitCancel = () => {
        setAddingUnit(false);
        setUnitForm({ number: '', status: 'شاغر', size: '', floor: '' });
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
                                <select name="status" value={unitForm.status} onChange={handleUnitFormChange}>
                                    {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                                </select>
                                <input name="size" value={unitForm.size} onChange={handleUnitFormChange} placeholder="المساحة" />
                                <input name="floor" value={unitForm.floor} onChange={handleUnitFormChange} placeholder="الطابق" />
                                <div className="unit-edit-actions">
                                    <button className="save-btn" onClick={handleUnitSave}>حفظ</button>
                                    <button className="cancel-btn" onClick={handleUnitCancel}>إلغاء</button>
                                </div>
                            </div>
                        ) : (
                            <Link to={`units/${unit._id}`} className="unit-card" key={unit._id} style={{ textDecoration: 'none', color: 'inherit' }}>
                                <div className="unit-number">وحدة {unit.number}</div>
                                <div className="unit-status">الحالة: {unit.status}</div>
                                <div className="unit-size">المساحة: {unit.size}</div>
                                <div className="unit-floor">الطابق: {unit.floor}</div>
                                {/* Optionally, add actions for edit/delete here if needed */}
                            </Link>
                        )
                    ))}
                    {addingUnit && (
                        <div className="unit-card unit-edit-card">
                            <input name="number" value={unitForm.number} onChange={handleUnitFormChange} placeholder="رقم الوحدة" />
                            <select name="status" value={unitForm.status} onChange={handleUnitFormChange}>
                                {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                            <input name="size" value={unitForm.size} onChange={handleUnitFormChange} placeholder="المساحة" />
                            <input name="floor" value={unitForm.floor} onChange={handleUnitFormChange} placeholder="الطابق" />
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