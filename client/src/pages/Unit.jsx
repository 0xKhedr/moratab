import './Unit.css';
import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router';
import axios from 'axios';
import { Link } from 'react-router';

const monthlyOrDailyOptions = ['Monthly', 'Daily'];
const purposeOptions = ['سكني', 'تجاري', 'إداري', 'صناعي', 'زراعي', 'أخرى'];

export default function Unit() {
    const { unitId } = useParams();
    
    // Initial state values
    const initialContractForm = { 
        client: '', 
        start: '', 
        length: '', 
        monthlyOrDaily: 'Monthly', 
        interval: '', 
        fee: '', 
        purpose: 'سكني', 
        isActive: true 
    };
    
    // State declarations
    const [editMode, setEditMode] = useState(false);
    const [unit, setUnit] = useState(null);
    const [editUnit, setEditUnit] = useState(null);
    const [contracts, setContracts] = useState([]);
    const [contractEditId, setContractEditId] = useState(null);
    const [contractForm, setContractForm] = useState(initialContractForm);
    const [addingContract, setAddingContract] = useState(false);
    const [deleteContractId, setDeleteContractId] = useState(null);
    const [expandedContractId, setExpandedContractId] = useState(null);

    // Helper to refresh unit data
    const refreshUnit = useCallback(async () => {
        try {
            const response = await axios.get(`/api/units/${unitId}`);
            const data = response.data;
            
            setUnit(data);
            setEditUnit(data);
            const fetchedContracts = data.contracts || [];
            setContracts(fetchedContracts);
            
            // Automatically expand the active contract if there is one
            const activeContract = fetchedContracts.find(contract => contract.isActive === true);
            if (activeContract) {
                setExpandedContractId(activeContract._id);
            }
        } catch (error) {
            console.error('Error fetching unit data:', error);
            // Could add user notification here
        }
    }, [unitId]);

    // Load unit data on component mount
    useEffect(() => {
        refreshUnit();
    }, [refreshUnit]);

    if (!unit) return <div>Loading...</div>;

    // Handler for deleting the unit
    const handleDeleteUnit = async () => {
        if (window.confirm('هل أنت متأكد من حذف الوحدة؟')) {
            try {
                await axios.delete(`/api/units/${unitId}`);
                // Redirect to the parent property page after deletion
                window.location.href = `/properties/${unit.property}`;
            } catch (error) {
                console.error('Error deleting unit:', error);
                // Could add user notification here
            }
        }
    };

    // Handlers for unit info
    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditUnit((prev) => ({ ...prev, [name]: value }));
    };
    
    // Unit edit/save
    const handleSave = async () => {
        try {
            await axios.put(`/api/units/${unitId}`, editUnit);
            refreshUnit();
            setEditMode(false);
        } catch (error) {
            console.error('Error saving unit:', error);
            // Could add user notification here
        }
    };
    
    const handleCancel = () => {
        setEditUnit(unit);
        setEditMode(false);
    };

    // Handlers for contracts CRUD
    const handleContractEdit = (contract) => {
        setContractEditId(contract._id);
        setContractForm({
            client: contract.client || '',
            start: contract.start ? new Date(contract.start).toISOString().split('T')[0] : '',
            length: contract.length || '',
            monthlyOrDaily: contract.monthlyOrDaily || 'Monthly',
            interval: contract.interval || '',
            fee: contract.fee || '',
            purpose: contract.purpose || 'سكني',
            status: contract.status || 'نشط'
        });
    };
    
    const handleContractFormChange = (e) => {
        const { name, value } = e.target;
        setContractForm((prev) => ({ ...prev, [name]: value }));
    };
    
    const handleContractSave = async () => {
        try {
            await axios.put(`/api/contracts/${contractEditId}`, {
                ...contractForm,
                interval: Number(contractForm.interval),
                fee: Number(contractForm.fee)
            });
            
            setContractEditId(null);
            setContractForm(initialContractForm);
            refreshUnit();
        } catch (error) {
            console.error('Error saving contract:', error);
            // Could add user notification here
        }
    };
    
    const handleContractCancel = () => {
        setContractEditId(null);
        setContractForm(initialContractForm);
    };
    
    const handleContractDelete = async (id) => {
        try {
            await axios.delete(`/api/contracts/${id}`);
            setDeleteContractId(null);
            refreshUnit();
        } catch (error) {
            console.error('Error deleting contract:', error);
            // Could add user notification here
        }
    };
    const handleAddContract = () => {
        setAddingContract(true);
        setContractForm(initialContractForm);
    };
    
    const handleAddContractSave = async () => {
        try {
            await axios.post('/api/contracts', {
                ...contractForm,
                interval: Number(contractForm.interval),
                fee: Number(contractForm.fee),
                unit: unitId
            });
            
            setAddingContract(false);
            setContractForm(initialContractForm);
            refreshUnit();
        } catch (error) {
            console.error('Error adding contract:', error);
            // Could add user notification here
        }
    };
    
    const handleAddContractCancel = () => {
        setAddingContract(false);
        setContractForm(initialContractForm);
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
                        <>
                        <button className="edit-btn" onClick={() => setEditMode(true)}>
                            تعديل
                        </button>
                        <button className="delete-btn" onClick={handleDeleteUnit} style={{ marginRight: '1rem' }}>
                            حذف الوحدة
                        </button>
                        </>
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
                        value={editUnit.position?.number || ''}
                        onChange={handleEditChange}
                        required
                    />
                ) : `وحدة ${unit.position?.number ?? ''}`}</h2>
                <div className="unit-details">
                    <div><strong>العقار:</strong> {editMode ? (
                        <input name="property" value={editUnit.property?._id || editUnit.property || ''} onChange={handleEditChange} required />
                    ) : unit.property?.name || ''}</div>
                    <div><strong>الطابق:</strong> {editMode ? (
                        <input name="floor" value={editUnit.floor} onChange={handleEditChange} required />
                    ) : unit.floor}</div>
                </div>
            </section>
            <section className="contracts-section">
                <div className="contracts-header">
                    <h3>العقود</h3>
                    <button className="add-contract-btn" onClick={handleAddContract}>+ إضافة عقد</button>
                </div>
                <div className="contracts-list">
                    {contracts.map((contract) => {
                        const isActive = contract.isActive;
                        const isExpanded = expandedContractId === contract._id;
                        if (isActive || isExpanded) {
                            if (contractEditId === contract._id) {
                                return (
                                    <div className="contract-card contract-edit-card" key={contract._id}>
                                        <input name="client" value={contractForm.client} onChange={handleContractFormChange} placeholder="العميل" />
                                        <input name="start" value={contractForm.start} onChange={handleContractFormChange} placeholder="تاريخ البداية" type="date" />
                                        <input name="length" value={contractForm.length} onChange={handleContractFormChange} placeholder="المدة" />
                                        <select name="monthlyOrDaily" value={contractForm.monthlyOrDaily} onChange={handleContractFormChange}>
                                            {monthlyOrDailyOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                                        </select>
                                        <input name="interval" value={contractForm.interval} onChange={handleContractFormChange} placeholder="فترة الدفع" type="number" />
                                        <input name="fee" value={contractForm.fee} onChange={handleContractFormChange} placeholder="الرسوم" type="number" />
                                        <select name="purpose" value={contractForm.purpose} onChange={handleContractFormChange}>
                                            {purposeOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                                        </select>
                                        <label>
                                            <input type="checkbox" name="isActive" checked={contractForm.isActive} onChange={(e) => handleContractFormChange({ target: { name: 'isActive', value: e.target.checked } })} />
                                            نشط
                                        </label>
                                        <div className="contract-edit-actions">
                                            <button className="save-btn" onClick={handleContractSave}>حفظ</button>
                                            <button className="cancel-btn" onClick={handleContractCancel}>إلغاء</button>
                                        </div>
                                    </div>
                                );
                            }
                            return (
                                <Link to={`contracts/${contract._id}`} className="contract-card" key={contract._id} style={{ textDecoration: 'none', color: 'inherit' }}>
                                    <div className="contract-card-header">
                                        <h4>عقد مع {contract.client}</h4>
                                        <div className="contract-actions">
                                            <button className="edit-btn" onClick={(e) => { e.preventDefault(); handleContractEdit(contract); }}>تعديل</button>
                                            <button className="delete-btn" onClick={(e) => { e.preventDefault(); handleContractDelete(contract._id); }}>حذف</button>
                                            <button className="expand-btn" onClick={(e) => { e.preventDefault(); handleExpandContract(contract._id); }}>{isExpanded ? 'طي' : 'توسيع'}</button>
                                        </div>
                                    </div>
                                    <div className="contract-card-body">
                                        <p><strong>تاريخ البدء:</strong> {new Date(contract.start).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                                        <p><strong>المدة:</strong> {contract.length} {contract.monthlyOrDaily}</p>
                                        <p><strong>فترة الدفع:</strong> {contract.interval}</p>
                                        <p><strong>الرسوم:</strong> {contract.fee} ج.م.</p>
                                        <p><strong>الغرض:</strong> {contract.purpose}</p>
                                        <p><strong>الحالة:</strong> {contract.isActive ? 'نشط' : 'منتهي'}</p>
                                    </div>
                                </Link>
                            );
                        } else {
                            // Collapsed summary for expired contracts
                            return (
                                <div className="contract-card collapsed" key={contract._id} onClick={() => handleExpandContract(contract._id)} style={{ cursor: 'pointer' }}>
                                    <span className="contract-summary">
                                        <strong>{contract.client}</strong> ({new Date(contract.start).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })} - {contract.length} {contract.monthlyOrDaily}) - <span className="status-badge">{contract.isActive ? 'نشط' : 'منتهي'}</span>
                                    </span>
                                </div>
                            );
                        }
                    })}
                    {addingContract && (
                        <div className="contract-card contract-edit-card">
                            <input name="client" value={contractForm.client} onChange={handleContractFormChange} placeholder="العميل" />
                            <input name="start" value={contractForm.start} onChange={handleContractFormChange} placeholder="تاريخ البداية" type="date" />
                            <input name="length" value={contractForm.length} onChange={handleContractFormChange} placeholder="المدة" />
                            <select name="monthlyOrDaily" value={contractForm.monthlyOrDaily} onChange={handleContractFormChange}>
                                {monthlyOrDailyOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                            </select>
                            <input name="interval" value={contractForm.interval} onChange={handleContractFormChange} placeholder="فترة الدفع" type="number" />
                            <input name="fee" value={contractForm.fee} onChange={handleContractFormChange} placeholder="الرسوم" type="number" />
                            <select name="purpose" value={contractForm.purpose} onChange={handleContractFormChange}>
                                {purposeOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                            </select>
                            <label>
                                <input type="checkbox" name="isActive" checked={contractForm.isActive} onChange={(e) => handleContractFormChange({ target: { name: 'isActive', value: e.target.checked } })} />
                                نشط
                            </label>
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