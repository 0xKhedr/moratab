import './Unit.css';
import { useState } from 'react';

const initialUnit = {
    property: 'شقق الغروب',
    floor: 2,
    number: '202',
    contracts: [
        {
            id: 1,
            tenant: 'أليس سميث',
            start: '2023-01-01',
            end: '2023-12-31',
            status: 'نشط',
        },
        {
            id: 2,
            tenant: 'بوب جونسون',
            start: '2022-01-01',
            end: '2022-12-31',
            status: 'منتهي',
        },
        {
            id: 3,
            tenant: 'كارول لي',
            start: '2021-01-01',
            end: '2021-12-31',
            status: 'منتهي',
        },
    ],
};

const statusOptions = ['نشط', 'منتهي'];

export default function Unit() {
    const [editMode, setEditMode] = useState(false);
    const [unit, setUnit] = useState(initialUnit);
    const [editUnit, setEditUnit] = useState(initialUnit);
    const [contracts, setContracts] = useState(initialUnit.contracts);
    const [contractEditId, setContractEditId] = useState(null);
    const [contractForm, setContractForm] = useState({ tenant: '', start: '', end: '', status: 'نشط' });
    const [addingContract, setAddingContract] = useState(false);
    const [deleteContractId, setDeleteContractId] = useState(null);
    const [expandedContractId, setExpandedContractId] = useState(null);

    // Handlers for unit info
    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditUnit((prev) => ({ ...prev, [name]: value }));
    };
    const handleSave = () => {
        setUnit({ ...editUnit, contracts });
        setEditMode(false);
    };
    const handleCancel = () => {
        setEditUnit(unit);
        setEditMode(false);
    };

    // Handlers for contracts CRUD
    const handleContractEdit = (contract) => {
        setContractEditId(contract.id);
        setContractForm(contract);
    };
    const handleContractFormChange = (e) => {
        const { name, value } = e.target;
        setContractForm((prev) => ({ ...prev, [name]: value }));
    };
    const handleContractSave = () => {
        setContracts((prev) =>
            prev.map((c) => (c.id === contractEditId ? { ...contractForm, id: contractEditId } : c))
        );
        setContractEditId(null);
        setContractForm({ tenant: '', start: '', end: '', status: 'نشط' });
    };
    const handleContractCancel = () => {
        setContractEditId(null);
        setContractForm({ tenant: '', start: '', end: '', status: 'نشط' });
    };
    const handleContractDelete = (id) => {
        setContracts((prev) => prev.filter((c) => c.id !== id));
        setDeleteContractId(null);
    };
    const handleAddContract = () => {
        setAddingContract(true);
        setContractForm({ tenant: '', start: '', end: '', status: 'نشط' });
    };
    const handleAddContractSave = () => {
        const newId = Math.max(0, ...contracts.map((c) => c.id)) + 1;
        setContracts((prev) => [...prev, { ...contractForm, id: newId }]);
        setAddingContract(false);
        setContractForm({ tenant: '', start: '', end: '', status: 'نشط' });
    };
    const handleAddContractCancel = () => {
        setAddingContract(false);
        setContractForm({ tenant: '', start: '', end: '', status: 'نشط' });
    };
    const handleExpandContract = (id) => {
        setExpandedContractId(expandedContractId === id ? null : id);
        setContractEditId(null);
    };

    return (
        <div className="unit-page">
            <section className="unit-info">
                <div className="unit-edit-bar">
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
                <h2 className="unit-title">{editMode ? (
                    <input
                        className="input-title"
                        name="number"
                        value={editUnit.number}
                        onChange={handleEditChange}
                        required
                    />
                ) : unit.number} - {unit.property}</h2>
                <div className="unit-details">
                    <div><strong>العقار:</strong> {editMode ? (
                        <input name="property" value={editUnit.property} onChange={handleEditChange} required />
                    ) : unit.property}</div>
                    <div><strong>الطابق:</strong> {editMode ? (
                        <input name="floor" value={editUnit.floor} onChange={handleEditChange} required />
                    ) : unit.floor}</div>
                    <div><strong>رقم الوحدة:</strong> {editMode ? (
                        <input name="number" value={editUnit.number} onChange={handleEditChange} required />
                    ) : unit.number}</div>
                </div>
            </section>
            <section className="contracts-section">
                <div className="contracts-header">
                    <h3>العقود</h3>
                    <button className="add-contract-btn" onClick={handleAddContract}>+ إضافة عقد</button>
                </div>
                <div className="contracts-list">
                    {contracts.map((contract) => {
                        const isActive = contract.status === 'نشط';
                        const isExpanded = expandedContractId === contract.id;
                        if (isActive || isExpanded) {
                            if (contractEditId === contract.id) {
                                return (
                                    <div className="contract-card contract-edit-card" key={contract.id}>
                                        <input name="tenant" value={contractForm.tenant} onChange={handleContractFormChange} placeholder="المستأجر" />
                                        <input name="start" value={contractForm.start} onChange={handleContractFormChange} placeholder="تاريخ البداية" type="date" />
                                        <input name="end" value={contractForm.end} onChange={handleContractFormChange} placeholder="تاريخ النهاية" type="date" />
                                        <select name="status" value={contractForm.status} onChange={handleContractFormChange}>
                                            {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                                        </select>
                                        <div className="contract-edit-actions">
                                            <button className="save-btn" onClick={handleContractSave}>حفظ</button>
                                            <button className="cancel-btn" onClick={handleContractCancel}>إلغاء</button>
                                        </div>
                                    </div>
                                );
                            }
                            return (
                                <div className="contract-card" key={contract.id}>
                                    <div className="contract-tenant"><strong>المستأجر:</strong> {contract.tenant}</div>
                                    <div className="contract-dates">
                                        <span><strong>البداية:</strong> {contract.start}</span>
                                        <span><strong>النهاية:</strong> {contract.end}</span>
                                    </div>
                                    <div className="contract-status">
                                        الحالة: <span className="status-badge">{contract.status}</span>
                                    </div>
                                    <div className="contract-actions">
                                        <button className="edit-btn" onClick={() => handleContractEdit(contract)}>تعديل</button>
                                        {!isActive && (
                                            <button className="cancel-btn" onClick={() => setExpandedContractId(null)}>إغلاق</button>
                                        )}
                                        <button className="delete-btn" onClick={() => setDeleteContractId(contract.id)}>حذف</button>
                                    </div>
                                    {deleteContractId === contract.id && (
                                        <div className="delete-confirm">
                                            <span>هل أنت متأكد من حذف العقد؟</span>
                                            <button className="delete-btn" onClick={() => handleContractDelete(contract.id)}>نعم</button>
                                            <button className="cancel-btn" onClick={() => setDeleteContractId(null)}>لا</button>
                                        </div>
                                    )}
                                </div>
                            );
                        } else {
                            // Collapsed summary for expired contracts
                            return (
                                <div className="contract-card collapsed" key={contract.id} onClick={() => handleExpandContract(contract.id)} style={{ cursor: 'pointer' }}>
                                    <span className="contract-summary">
                                        <strong>{contract.tenant}</strong> ({contract.start} إلى {contract.end}) - <span className="status-badge">{contract.status}</span>
                                    </span>
                                </div>
                            );
                        }
                    })}
                    {addingContract && (
                        <div className="contract-card contract-edit-card">
                            <input name="tenant" value={contractForm.tenant} onChange={handleContractFormChange} placeholder="المستأجر" />
                            <input name="start" value={contractForm.start} onChange={handleContractFormChange} placeholder="تاريخ البداية" type="date" />
                            <input name="end" value={contractForm.end} onChange={handleContractFormChange} placeholder="تاريخ النهاية" type="date" />
                            <select name="status" value={contractForm.status} onChange={handleContractFormChange}>
                                {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                            <div className="contract-edit-actions">
                                <button className="save-btn" onClick={handleAddContractSave}>إضافة</button>
                                <button className="cancel-btn" onClick={handleAddContractCancel}>إلغاء</button>
                            </div>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
} 