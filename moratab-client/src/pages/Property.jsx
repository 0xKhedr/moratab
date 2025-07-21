import './Property.css';
import { useState } from 'react';

const initialProperty = {
    owner: 'جون دو',
    numberOfUnits: 8,
    occupancy: '٪75',
    purpose: 'سكني',
    name: 'شقق الغروب',
    address: '123 شارع الرئيسي',
    location: 'سبرينغفيلد',
    description: 'مجمع سكني حديث مع مرافق رائعة ومجتمع ودود.',
    managers: [
        { id: 1, name: 'أحمد منصور', email: 'ahmad@example.com' },
        { id: 2, name: 'ليلى يوسف', email: 'layla@example.com' },
    ],
    units: [
        { id: 1, number: '101', status: 'مشغول', size: 'غرفتان وصالة', floor: 1 },
        { id: 2, number: '102', status: 'شاغر', size: 'غرفة وصالة', floor: 1 },
        { id: 3, number: '201', status: 'مشغول', size: 'غرفتان وصالة', floor: 2 },
        { id: 4, number: '202', status: 'شاغر', size: 'استوديو', floor: 2 },
        { id: 5, number: '301', status: 'مشغول', size: 'ثلاث غرف وصالة', floor: 3 },
        { id: 6, number: '302', status: 'مشغول', size: 'غرفة وصالة', floor: 3 },
        { id: 7, number: '401', status: 'شاغر', size: 'غرفتان وصالة', floor: 4 },
        { id: 8, number: '402', status: 'مشغول', size: 'استوديو', floor: 4 },
    ]
};

const purposeOptions = ['سكني', 'تجاري', 'مكتبي', 'أخرى'];
const statusOptions = ['مشغول', 'شاغر'];

export default function Property() {
    const [editMode, setEditMode] = useState(false);
    const [property, setProperty] = useState(initialProperty);
    const [editProperty, setEditProperty] = useState(initialProperty);
    const [units, setUnits] = useState(initialProperty.units);
    const [managers, setManagers] = useState(initialProperty.managers);
    const [editManagers, setEditManagers] = useState(initialProperty.managers);
    const [managerForm, setManagerForm] = useState({ name: '', email: '' });
    const [editingManagerId, setEditingManagerId] = useState(null);
    const [editingManagerForm, setEditingManagerForm] = useState({ name: '', email: '' });
    const [unitEditId, setUnitEditId] = useState(null);
    const [unitForm, setUnitForm] = useState({ number: '', status: 'شاغر', size: '', floor: '' });
    const [addingUnit, setAddingUnit] = useState(false);
    const [deleteUnitId, setDeleteUnitId] = useState(null);

    // Handlers for property info
    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditProperty((prev) => ({ ...prev, [name]: value }));
    };
    const handleSave = () => {
        setProperty({ ...editProperty, units, managers: editManagers });
        setManagers(editManagers);
        setEditMode(false);
        setEditingManagerId(null);
    };
    const handleCancel = () => {
        setEditProperty(property);
        setEditManagers(managers);
        setEditMode(false);
        setEditingManagerId(null);
    };

    // Managers CRUD
    const handleManagerFormChange = (e) => {
        const { name, value } = e.target;
        setManagerForm((prev) => ({ ...prev, [name]: value }));
    };
    const handleAddManager = () => {
        if (!managerForm.name.trim() || !managerForm.email.trim()) return;
        const newId = Math.max(0, ...editManagers.map(m => m.id)) + 1;
        setEditManagers(prev => [...prev, { ...managerForm, id: newId }]);
        setManagerForm({ name: '', email: '' });
    };
    const handleRemoveManager = (id) => {
        setEditManagers(prev => prev.filter(m => m.id !== id));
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
    const handleSaveManagerEdit = (id) => {
        setEditManagers(prev => prev.map(m => m.id === id ? { ...m, ...editingManagerForm } : m));
        setEditingManagerId(null);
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
        setUnits((prev) =>
            prev.map((u) => (u.id === unitEditId ? { ...unitForm, id: unitEditId } : u))
        );
        setUnitEditId(null);
        setUnitForm({ number: '', status: 'شاغر', size: '', floor: '' });
    };
    const handleUnitCancel = () => {
        setUnitEditId(null);
        setUnitForm({ number: '', status: 'شاغر', size: '', floor: '' });
    };
    const handleUnitDelete = (id) => {
        setUnits((prev) => prev.filter((u) => u.id !== id));
        setDeleteUnitId(null);
    };
    const handleAddUnit = () => {
        setAddingUnit(true);
        setUnitForm({ number: '', status: 'شاغر', size: '', floor: '' });
    };
    const handleAddUnitSave = () => {
        const newId = Math.max(0, ...units.map((u) => u.id)) + 1;
        setUnits((prev) => [...prev, { ...unitForm, id: newId }]);
        setAddingUnit(false);
        setUnitForm({ number: '', status: 'شاغر', size: '', floor: '' });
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
                        <button className="edit-btn" onClick={() => setEditMode(true)}>
                            تعديل
                        </button>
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
                        <input name="owner" value={editProperty.owner} onChange={handleEditChange} required />
                    ) : property.owner}</div>
                    <div><strong>عدد الوحدات:</strong> {units.length}</div>
                    <div><strong>الإشغال:</strong> {editMode ? (
                        <input name="occupancy" value={editProperty.occupancy} onChange={handleEditChange} required />
                    ) : property.occupancy}</div>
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
                    {(editMode ? editManagers : managers).map(manager => (
                        <li key={manager.id} className="manager-item">
                            {editMode && editingManagerId === manager.id ? (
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
                                    <button className="save-btn" style={{ minWidth: 60, fontSize: '0.95rem' }} onClick={() => handleSaveManagerEdit(manager.id)}>حفظ</button>
                                    <button className="cancel-btn" style={{ minWidth: 60, fontSize: '0.95rem' }} onClick={handleCancelManagerEdit}>إلغاء</button>
                                </>
                            ) : (
                                <>
                                    <span className="manager-name">{manager.name}</span>
                                    <span className="manager-email">{manager.email}</span>
                                    {editMode && (
                                        <>
                                            <button className="edit-btn" style={{ minWidth: 60, fontSize: '0.95rem' }} onClick={() => handleEditManager(manager)}>تعديل</button>
                                            <button className="delete-btn" onClick={() => handleRemoveManager(manager.id)} title="حذف المدير">حذف</button>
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
                        unitEditId === unit.id ? (
                            <div className="unit-card unit-edit-card" key={unit.id}>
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
                            <div className="unit-card" key={unit.id}>
                                <div className="unit-number">وحدة {unit.number}</div>
                                <div className="unit-status">الحالة: {unit.status}</div>
                                <div className="unit-size">المساحة: {unit.size}</div>
                                <div className="unit-floor">الطابق: {unit.floor}</div>
                                <div className="unit-actions">
                                    <button className="edit-btn" onClick={() => handleUnitEdit(unit)}>تعديل</button>
                                    <button className="delete-btn" onClick={() => setDeleteUnitId(unit.id)}>حذف</button>
                                </div>
                                {deleteUnitId === unit.id && (
                                    <div className="delete-confirm">
                                        <span>هل أنت متأكد من حذف الوحدة؟</span>
                                        <button className="delete-btn" onClick={() => handleUnitDelete(unit.id)}>نعم</button>
                                        <button className="cancel-btn" onClick={() => setDeleteUnitId(null)}>لا</button>
                                    </div>
                                )}
                            </div>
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