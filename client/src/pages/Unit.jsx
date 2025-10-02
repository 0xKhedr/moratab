//- React Ecosystem
import { useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router';

//- Tanstack
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

//- Icons
import { Home, Edit3, Trash2, Plus, Save, X, Building2, Calendar, DollarSign, Clock, User } from 'lucide-react';

//- Globals
import {
    server,
} from '@lib/index.js';

//- Assets & Styles
import './Unit.css';

//- Constants
const format = {
    money: new Intl.NumberFormat('en-US'),
    date: new Intl.DateTimeFormat('ar-EG', { dateStyle: 'long' }),
};

export default function Unit() {
    const { unitId } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState({});
    const [isAddContractModalOpen, setIsAddContractModalOpen] = useState(false);
    const [contractForm, setContractForm] = useState({
        clientName: '',
        start: '',
        end: '',
        fee: '',
        interval: '1',
        isMonthly: true
    });

    // Fetch unit data
    const unitQuery = useQuery({
        queryKey: ['unit', unitId],
        queryFn: async () => {
            const { unit } = (await server.get(`units/${unitId}`)).data.data;
            return unit;
        }
    });

    // Fetch contracts data
    const contractsQuery = useQuery({
        queryKey: ['contracts', unitId],
        queryFn: async () => {
            const { contracts } = (await server.get(`units/${unitId}/contracts`, {
                params: { unit: unitId },
            })).data.data;
            return contracts;
        },
    });

    // Delete unit mutation
    const deleteUnitMutation = useMutation({
        mutationFn: async () => {
            await server.delete(`units/${unitId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['units']);
            navigate('/properties'); // Navigate back to properties
        }
    });

    // Update unit mutation
    const updateUnitMutation = useMutation({
        mutationFn: async (updatedData) => {
            await server.patch(`units/${unitId}`, updatedData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['unit', unitId]);
            setIsEditing(false);
        }
    });

    // Add contract mutation
    const addContractMutation = useMutation({
        mutationFn: async (contractData) => {
            await server.post(`units/${unitId}/contracts`, { ...contractData, unit: unitId });
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['contracts', unitId]);
            setIsAddContractModalOpen(false);
            setContractForm({
                clientName: '',
                start: '',
                end: '',
                fee: '',
                interval: '1',
                isMonthly: true
            });
        }
    });

    const handleEdit = useCallback(() => {
        if (unitQuery.data) {
            setEditForm({
                number: unitQuery.data.number || '',
                purpose: unitQuery.data.purpose || ''
            });
            setIsEditing(true);
        }
    }, [unitQuery.data]);

    const handleSave = useCallback((e) => {
        e.preventDefault();
        updateUnitMutation.mutate(editForm);
    }, [editForm, updateUnitMutation]);

    const handleCancel = useCallback(() => {
        setIsEditing(false);
        setEditForm({});
    }, []);

    const handleDelete = useCallback(() => {
        if (window.confirm('هل أنت متأكد من حذف هذه الوحدة؟')) {
            deleteUnitMutation.mutate();
        }
    }, [deleteUnitMutation]);

    const handleFormChange = useCallback((e) => {
        const { name, value } = e.target;
        setEditForm(prev => ({ ...prev, [name]: value }));
    }, []);

    const handleContractFormChange = useCallback((e) => {
        const { name, value, type, checked } = e.target;
        setContractForm(prev => ({ 
            ...prev, 
            [name]: type === 'checkbox' ? checked : value 
        }));
    }, []);

    const handleAddContract = useCallback(() => {
        setIsAddContractModalOpen(true);
    }, []);

    const handleCloseContractModal = useCallback(() => {
        setIsAddContractModalOpen(false);
        setContractForm({
            clientName: '',
            start: '',
            end: '',
            fee: '',
            interval: '1',
            isMonthly: true
        });
    }, []);

    const handleContractSave = useCallback((e) => {
        e.preventDefault();
        if (!contractForm.clientName.trim() || !contractForm.start || !contractForm.end || !contractForm.fee) {
            return;
        }
        
        addContractMutation.mutate({
            client: contractForm.clientName,
            unit: unitId,
            start: new Date(contractForm.start.trim()),
            end: new Date(contractForm.end),
            fee: parseFloat(contractForm.fee),
            interval: parseInt(contractForm.interval),
            isMonthly: contractForm.isMonthly,
            purpose: "residential",
        });
    }, [contractForm, addContractMutation, unitId]);

    if (unitQuery.isLoading) {
        return (
            <div className="unit-page">
                <div className="loading-state">
                    <Building2 className="loading-icon" size={48} strokeWidth={1} />
                    <h3>جاري تحميل بيانات الوحدة...</h3>
                </div>
            </div>
        );
    }

    if (unitQuery.error) {
        return (
            <div className="unit-page">
                <div className="error-state">
                    <Building2 className="error-icon" size={48} strokeWidth={1} />
                    <h3>خطأ في تحميل بيانات الوحدة</h3>
                    <p>حدث خطأ أثناء تحميل بيانات الوحدة. يرجى المحاولة مرة أخرى.</p>
                </div>
            </div>
        );
    }

    const unit = unitQuery.data;
    const contracts = contractsQuery.data || [];

    return (
        <div className="unit-page">
            {/* Unit Header */}
            <div className="unit-header">
                <div className="unit-info">
                    {isEditing ? (
                        <form onSubmit={handleSave} className="unit-edit-form">
                            <input
                                type="text"
                                name="number"
                                value={editForm.number}
                                onChange={handleFormChange}
                                className="unit-title-input"
                                placeholder="رقم الوحدة"
                                required
                            />
                            <input
                                type="text"
                                name="purpose"
                                value={editForm.purpose}
                                onChange={handleFormChange}
                                className="unit-purpose-input"
                                placeholder="نوع الوحدة"
                            />
                            <div className="edit-actions">
                                <button type="submit" className="action-btn success">
                                    <Save size={16} strokeWidth={1.5} />
                                    حفظ
                                </button>
                                <button type="button" className="action-btn secondary" onClick={handleCancel}>
                                    <X size={16} strokeWidth={1.5} />
                                    إلغاء
                                </button>
                            </div>
                        </form>
                    ) : (
                        <>
                            <h1 className="unit-title">
                                وحدة رقم {unit.number}
                            </h1>
                            <div className="unit-details">
                                <div className="unit-detail">
                                    <Building2 size={16} strokeWidth={1.5} />
                                    <span>{unit.purpose || 'غير محدد'}</span>
                                </div>
                            </div>
                        </>
                    )}
                </div>
                
                {!isEditing && (
                    <div className="unit-actions">
                        <button className="action-btn primary" onClick={handleEdit}>
                            <Edit3 size={16} strokeWidth={1.5} />
                            تعديل
                        </button>
                        <button className="action-btn danger" onClick={handleDelete}>
                            <Trash2 size={16} strokeWidth={1.5} />
                            حذف
                        </button>
                    </div>
                )}
            </div>

            {/* Contracts Section */}
            <div className="contracts-section">
                <div className="contracts-header">
                    <h2 className="section-title">العقود</h2>
                    <button className="action-btn primary" onClick={handleAddContract}>
                        <Plus size={16} strokeWidth={1.5} />
                        إضافة عقد
                    </button>
                </div>

                <div className="contracts-list">
                    {contracts.map((contract, index) => (
                        <div key={contract._id || index} className="contract-card">
                            <div className="contract-header">
                                <div className="contract-client">
                                    <User size={18} strokeWidth={1.5} />
                                    <Link to={`contracts/${contract._id}`} className="client-link">
                                        {contract.client?.name || 'غير محدد'}
                                    </Link>
                                </div>
                                <div className="contract-fee">
                                    <DollarSign size={16} strokeWidth={1.5} />
                                    <span>{format.money.format(contract.fee)} ج.م</span>
                                </div>
                            </div>
                            
                            <div className="contract-details">
                                <div className="contract-dates">
                                    <div className="date-item">
                                        <Calendar size={16} strokeWidth={1.5} />
                                        <span>من: {format.date.format(new Date(contract.start))}</span>
                                    </div>
                                    <div className="date-item">
                                        <Calendar size={16} strokeWidth={1.5} />
                                        <span>إلى: {format.date.format(new Date(contract.end))}</span>
                                    </div>
                                </div>
                                
                                <div className="contract-interval">
                                    <Clock size={16} strokeWidth={1.5} />
                                    <span>كل {contract.interval} {contract.isMonthly ? 'شهر' : 'يوم'}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                    
                    {contracts.length === 0 && (
                        <div className="empty-state">
                            <Home className="empty-icon" size={48} strokeWidth={1} />
                            <h3>لا توجد عقود</h3>
                            <p>لم يتم إضافة أي عقود لهذه الوحدة حتى الآن. ابدأ بإضافة العقد الأول.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Add Contract Modal */}
            {isAddContractModalOpen && (
                <div className="modal-overlay" onClick={handleCloseContractModal}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3 className="modal-title">إضافة عقد جديد</h3>
                            <button className="modal-close" onClick={handleCloseContractModal}>
                                <X size={20} strokeWidth={1.5} />
                            </button>
                        </div>
                        
                        <form className="modal-form" onSubmit={handleContractSave}>
                            <div className="form-group">
                                <label htmlFor="client-name" className="form-label">
                                    اسم المستأجر <span className="required">*</span>
                                </label>
                                <input
                                    id="client-name"
                                    type="text"
                                    name="clientName"
                                    className="form-input"
                                    placeholder="أدخل اسم المستأجر"
                                    value={contractForm.clientName}
                                    onChange={handleContractFormChange}
                                    required
                                />
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="start-date" className="form-label">
                                        تاريخ البداية <span className="required">*</span>
                                    </label>
                                    <input
                                        id="start-date"
                                        type="date"
                                        name="start"
                                        className="form-input"
                                        value={contractForm.start}
                                        onChange={handleContractFormChange}
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="end-date" className="form-label">
                                        تاريخ النهاية <span className="required">*</span>
                                    </label>
                                    <input
                                        id="end-date"
                                        type="date"
                                        name="end"
                                        className="form-input"
                                        value={contractForm.end}
                                        onChange={handleContractFormChange}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="fee" className="form-label">
                                        قيمة الإيجار <span className="required">*</span>
                                    </label>
                                    <input
                                        id="fee"
                                        type="number"
                                        name="fee"
                                        className="form-input"
                                        placeholder="أدخل قيمة الإيجار"
                                        value={contractForm.fee}
                                        onChange={handleContractFormChange}
                                        min="0"
                                        step="0.01"
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="interval" className="form-label">
                                        فترة الدفع
                                    </label>
                                    <input
                                        id="interval"
                                        type="number"
                                        name="interval"
                                        className="form-input"
                                        value={contractForm.interval}
                                        onChange={handleContractFormChange}
                                        min="1"
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">نوع الفترة</label>
                                <div className="checkbox-group">
                                    <label className="checkbox-label">
                                        <input
                                            type="checkbox"
                                            name="isMonthly"
                                            checked={contractForm.isMonthly}
                                            onChange={handleContractFormChange}
                                        />
                                        <span>شهري</span>
                                    </label>
                                </div>
                            </div>

                            <div className="modal-actions">
                                <button type="button" className="btn-secondary" onClick={handleCloseContractModal}>
                                    إلغاء
                                </button>
                                <button 
                                    type="submit" 
                                    className="btn-primary" 
                                    disabled={!contractForm.clientName.trim() || !contractForm.start || !contractForm.end || !contractForm.fee}
                                >
                                    <Plus size={16} strokeWidth={1.5} />
                                    إضافة العقد
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}