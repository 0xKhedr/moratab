//- React Ecosystem
import { useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router';

//- TanStack Query
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

//- Globals
import {
    server,
} from '@lib/index.js';

//- Assets & Styles
import './Unit.css';
import { 
    Home,
    FileText,
    Plus,
    Edit2,
    Trash2,
    Calendar,
    DollarSign,
    User,
    Clock,
    CheckCircle2,
    XCircle,
    ArrowUpLeft,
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
  'agricultural': 'زراعي',
  'other': 'أخرى',
};

const purposeOptions = [
    { value: 'residential', label: 'سكني' },
    { value: 'commercial', label: 'تجاري' },
    { value: 'administrative', label: 'إداري' },
    { value: 'medical', label: 'طبي' },
    { value: 'agricultural', label: 'زراعي' },
    { value: 'other', label: 'أخرى' },
];

export default function Unit() {
    const { unitId } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const addContractModalRef = useRef();
    const editContractModalRef = useRef();
    
    // Initial state values
    const initialContractForm = { 
        client: '', 
        start: '', 
        end: '', 
        interval: '', 
        isMonthly: true, 
        fee: '', 
        purpose: 'residential', 
        isActive: true 
    };
    
    // State declarations
    const [contractForm, setContractForm] = useState(initialContractForm);
    const [editingContractId, setEditingContractId] = useState(null);
    const [isEditingUnit, setIsEditingUnit] = useState(false);
    const [unitForm, setUnitForm] = useState({ name: '', position: '', purpose: '' });

    // Fetch unit data
    const { data: unitData, isLoading: isLoadingUnit } = useQuery({
        queryKey: ['unit', unitId],
        queryFn: async () => {
            const response = await server.get(`units/${unitId}`);
            return response.data.data.unit;
        },
    });

    // Fetch contracts data
    const { data: contractsData, isLoading: isLoadingContracts } = useQuery({
        queryKey: ['contracts', unitId],
        queryFn: async () => {
            const response = await server.get(`units/${unitId}/contracts`);
            return response.data.data;
        },
        enabled: !!unitId,
    });

    // Delete unit mutation
    const deleteUnitMutation = useMutation({
        mutationFn: async () => {
            await server.delete(`units/${unitId}`);
        },
        onSuccess: () => {
            navigate(`/properties/${unitData?.property?._id || unitData?.property}`);
        },
        onError: (error) => {
            console.error('Error deleting unit:', error);
        },
    });

    // Update unit mutation
    const updateUnitMutation = useMutation({
        mutationFn: async (unitData) => {
            await server.patch(`units/${unitId}`, unitData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['unit', unitId] });
            setIsEditingUnit(false);
        },
        onError: (error) => {
            console.error('Error updating unit:', error);
        },
    });

    // Add contract mutation
    const addContractMutation = useMutation({
        mutationFn: async (contractData) => {
            await server.post(`units/${unitId}/contracts`, {
                ...contractData,
                unit: unitId,
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['unit', unitId] });
            queryClient.invalidateQueries({ queryKey: ['contracts', unitId] });
            addContractModalRef.current?.close();
            setContractForm(initialContractForm);
        },
        onError: (error) => {
            console.error('Error adding contract:', error);
        },
    });

    // Update contract mutation
    const updateContractMutation = useMutation({
        mutationFn: async ({ contractId, contractData }) => {
            await server.put(`contracts/${contractId}`, contractData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['unit', unitId] });
            queryClient.invalidateQueries({ queryKey: ['contracts', unitId] });
            editContractModalRef.current?.close();
            setContractForm(initialContractForm);
            setEditingContractId(null);
        },
        onError: (error) => {
            console.error('Error updating contract:', error);
        },
    });

    // Delete contract mutation
    const deleteContractMutation = useMutation({
        mutationFn: async (contractId) => {
            await server.delete(`contracts/${contractId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['unit', unitId] });
            queryClient.invalidateQueries({ queryKey: ['contracts', unitId] });
        },
        onError: (error) => {
            console.error('Error deleting contract:', error);
        },
    });

    // Use contracts from contracts data or unit data as fallback
    const contracts = contractsData?.contracts || unitData?.contracts || [];
    const unit = unitData;

    // Get active and inactive contracts based on end date
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to midnight for accurate comparison
    
    const activeContracts = contracts.filter(c => new Date(c.end) >= today);
    const inactiveContracts = contracts.filter(c => new Date(c.end) < today);

    // Handlers
    const handleDeleteUnit = () => {
        if (window.confirm('هل أنت متأكد من حذف الوحدة؟')) {
            deleteUnitMutation.mutate();
        }
    };

    const handleEditUnit = () => {
        setUnitForm({
            name: unit.name || '',
            position: unit.position.number,
            purpose: unit.purpose || 'residential',
        });
        setIsEditingUnit(true);
    };

    const handleSaveUnit = () => {
        const updatedData = {
            name: unitForm.name.trim(),
            position: { number: Number(unitForm.position) },
            purpose: unitForm.purpose,
        };
        updateUnitMutation.mutate(updatedData);
    };

    const handleCancelEdit = () => {
        setIsEditingUnit(false);
        setUnitForm({ name: '', position: '', purpose: '' });
    };

    const handleAddContract = (e) => {
        e.preventDefault();
        if (!contractForm.client.trim()) return;
        
        addContractMutation.mutate({
            ...contractForm,
            interval: Number(contractForm.interval),
            fee: Number(contractForm.fee),
        });
    };

    const handleEditContract = (contract) => {
        setEditingContractId(contract._id);
        setContractForm({
            client: contract.client || '',
            start: contract.start ? new Date(contract.start).toISOString().split('T')[0] : '',
            end: contract.end ? new Date(contract.end).toISOString().split('T')[0] : '',
            interval: contract.interval || '',
            isMonthly: contract.isMonthly !== undefined ? contract.isMonthly : true,
            fee: contract.fee || '',
            purpose: contract.purpose || 'residential',
            isActive: contract.isActive !== undefined ? contract.isActive : true,
        });
        editContractModalRef.current?.showModal();
    };

    const handleUpdateContract = (e) => {
        e.preventDefault();
        if (!editingContractId) return;
        
        updateContractMutation.mutate({
            contractId: editingContractId,
            contractData: {
                ...contractForm,
                interval: Number(contractForm.interval),
                fee: Number(contractForm.fee),
            },
        });
    };

    const handleDeleteContract = (contractId) => {
        if (window.confirm('هل أنت متأكد من حذف العقد؟')) {
            deleteContractMutation.mutate(contractId);
        }
    };

    const handleFormChange = (e) => {
        const { name, value, type, checked } = e.target;
        setContractForm(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }));
    };

    if (isLoadingUnit || isLoadingContracts) return (
        <div className="unit-page">
            <div className="loading-state">
                <Home size={48} strokeWidth={1} className="empty-icon" />
                <p>جاري تحميل بيانات الوحدة...</p>
            </div>
        </div>
    );

    if (!unit) return (
        <div className="unit-page">
            <div className="loading-state">
                <Home size={48} strokeWidth={1} className="empty-icon" />
                <p>الوحدة غير موجودة</p>
            </div>
        </div>
    );

    return (
        <div className="unit-page">
            <div className="unit-header">
                {isEditingUnit ? (
                    <div className="unit-edit-form">
                        <input
                            type="text"
                            className="unit-name-input"
                            value={unitForm.name}
                            onChange={(e) => setUnitForm(prev => ({ ...prev, name: e.target.value }))}
                            placeholder={`وحدة ${unitForm.position}`}
                        />
                        <input
                            type="number"
                            className="unit-position-input"
                            value={unitForm.position}
                            onChange={(e) => setUnitForm(prev => ({ ...prev, position: e.target.value }))}
                            placeholder="رقم الوحدة"
                        />
                        <select
                            className="unit-purpose-select"
                            value={unitForm.purpose}
                            onChange={(e) => setUnitForm(prev => ({ ...prev, purpose: e.target.value }))}
                        >
                            {purposeOptions.map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                        </select>
                    </div>
                ) : (
                    <div className="unit-header-content">
                        <h1 className="unit-title">{unit.name || `وحدة ${unit.position.number}`}</h1>
                        <span className="unit-purpose-badge">{PURP[unit.purpose] || 'غير محدد'}</span>
                    </div>
                )}
                
                <div className="unit-actions">
                    {isEditingUnit ? (
                        <>
                            <button className="action-btn success" onClick={handleSaveUnit}>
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
                            <button className="action-btn secondary" onClick={handleEditUnit}>
                                <Edit2 size={16} strokeWidth={1.5} />
                                تعديل
                            </button>
                            <button className="action-btn danger" onClick={handleDeleteUnit}>
                                <Trash2 size={16} strokeWidth={1.5} />
                                حذف الوحدة
                            </button>
                        </>
                    )}
                </div>
            </div>

            <div className="contracts-section">
                <div className="section-header">
                    <div className="section-header-content">
                        <FileText className="section-icon" size={28} strokeWidth={1} />
                        <div>
                            <h2 className="section-title">العقود</h2>
                            <p className="section-subtitle">ادر عقود الوحدة</p>
                        </div>
                    </div>
                    
                    <button className="action-btn primary" onClick={() => { 
                        setContractForm(initialContractForm);
                        addContractModalRef.current?.showModal();
                    }}>
                        <Plus size={18} strokeWidth={2} />
                        إضافة عقد
                    </button>
                </div>


                {/* Active Contracts */}
                {activeContracts.length > 0 && (
                    <div className="contracts-group">
                        <h3 className="contracts-group-title">العقود النشطة</h3>
                        <div className="contracts-list">
                            {activeContracts.map((contract) => (
                                <Link
                                    key={contract._id}
                                    to={`contracts/${contract._id}`}
                                    className="contract-card redesigned active"
                                >
                                    <div className="contract-card-section contract-card-client">
                                        <User size={20} className="contract-card-icon" />
                                        <div>
                                            <div className="contract-card-label">العميل</div>
                                            <div className="contract-card-value client-name">{contract.client}</div>
                                        </div>
                                    </div>
                                    <div className="contract-card-section contract-card-dates">
                                        <Calendar size={18} className="contract-card-icon" />
                                        <div>
                                            <div className="contract-card-label">من</div>
                                            <div className="contract-card-value">{FMT.date.format(new Date(contract.start))}</div>
                                        </div>
                                        <ArrowUpLeft size={16} className="contract-card-arrow" />
                                        <div>
                                            <div className="contract-card-label">إلى</div>
                                            <div className="contract-card-value">{FMT.date.format(new Date(contract.end))}</div>
                                        </div>
                                    </div>
                                    <div className="contract-card-section contract-card-payment">
                                        <DollarSign size={18} className="contract-card-icon" />
                                        <div>
                                            <div className="contract-card-label">الرسوم</div>
                                            <div className="contract-card-value">
                                                {FMT.money.format(contract.fee)} 
                                                <span className="currency-eg">
                                                    <span className="currency-line">جنيه</span>
                                                    <span className="currency-line">مصري</span>
                                                </span>
                                            </div>
                                        </div>
                                        <Clock size={16} className="contract-card-icon" />
                                        <div>
                                            <div className="contract-card-label">الدورية</div>
                                            <div className="contract-card-value">{contract.interval} {contract.isMonthly ? 'شهر' : 'يوم'}</div>
                                        </div>
                                    </div>
                                    <div className="contract-card-section contract-card-purpose">
                                        <FileText size={16} className="contract-card-icon" />
                                        <div>
                                            <div className="contract-card-label">الغرض</div>
                                            <div className="contract-card-value">{PURP[contract.purpose] || contract.purpose}</div>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}

                {/* Inactive Contracts */}
                {inactiveContracts.length > 0 && (
                    <div className="contracts-group">
                        <h3 className="contracts-group-title">العقود المنتهية</h3>
                        <div className="contracts-list">
                            {inactiveContracts.map((contract) => (
                                <Link
                                    key={contract._id}
                                    to={`contracts/${contract._id}`}
                                    className="contract-card redesigned inactive"
                                >
                                    <div className="contract-card-section contract-card-client">
                                        <User size={20} className="contract-card-icon" />
                                        <div>
                                            <div className="contract-card-label">العميل</div>
                                            <div className="contract-card-value client-name">{contract.client?.name || contract.client}</div>
                                        </div>
                                    </div>
                                    <div className="contract-card-section contract-card-dates">
                                        <Calendar size={18} className="contract-card-icon" />
                                        <div>
                                            <div className="contract-card-label">من</div>
                                            <div className="contract-card-value">{FMT.date.format(new Date(contract.start))}</div>
                                        </div>
                                        <ArrowUpLeft size={16} className="contract-card-arrow" />
                                        <div>
                                            <div className="contract-card-label">إلى</div>
                                            <div className="contract-card-value">{FMT.date.format(new Date(contract.end))}</div>
                                        </div>
                                    </div>
                                    <div className="contract-card-section contract-card-payment">
                                        <DollarSign size={18} className="contract-card-icon" />
                                        <div>
                                            <div className="contract-card-label">الرسوم</div>
                                            <div className="contract-card-value">
                                                {FMT.money.format(contract.fee)} 
                                                <span className="currency-eg">
                                                    <span className="currency-line">جنيه</span>
                                                    <span className="currency-line">مصري</span>
                                                </span>
                                            </div>
                                        </div>
                                        <Clock size={16} className="contract-card-icon" />
                                        <div>
                                            <div className="contract-card-label">الدورية</div>
                                            <div className="contract-card-value">{contract.interval} {contract.isMonthly ? 'شهر' : 'يوم'}</div>
                                        </div>
                                    </div>
                                    <div className="contract-card-section contract-card-purpose">
                                        <FileText size={16} className="contract-card-icon" />
                                        <div>
                                            <div className="contract-card-label">الغرض</div>
                                            <div className="contract-card-value">{PURP[contract.purpose] || contract.purpose}</div>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}
                
                {contracts.length === 0 && (
                    <div className="empty-state">
                        <FileText className="empty-icon" size={48} strokeWidth={1} />
                        <h3>لا توجد عقود</h3>
                        <p>لم يتم إضافة أي عقود لهذه الوحدة حتى الآن. ابدأ بإضافة العقد الأول.</p>
                    </div>
                )}
            </div>

            {/* Add Contract Modal */}
            <dialog ref={addContractModalRef} className="modal add-contract-modal">
                <h3 className="modal-title">إضافة عقد جديد</h3>
                
                <form className="modal-form" onSubmit={handleAddContract}>
                    <div className="form-row">
                        <label htmlFor="contract-client">العميل</label>
                        <input 
                            required 
                            id="contract-client" 
                            type="text" 
                            name="client" 
                            className="form-input" 
                            placeholder="اسم العميل"
                            value={contractForm.client}
                            onChange={handleFormChange}
                            autoComplete="off" 
                        />
                    </div>

                    <div className="form-row">
                        <label htmlFor="contract-start">تاريخ البدء</label>
                        <input 
                            required 
                            id="contract-start" 
                            type="date" 
                            name="start" 
                            className="form-input"
                            value={contractForm.start}
                            onChange={handleFormChange}
                        />
                    </div>

                    <div className="form-row">
                        <label htmlFor="contract-end">تاريخ الانتهاء</label>
                        <input 
                            required 
                            id="contract-end" 
                            type="date" 
                            name="end" 
                            className="form-input"
                            value={contractForm.end}
                            onChange={handleFormChange}
                        />
                    </div>

                    <div className="form-row-split">
                        <div className="form-col">
                            <label htmlFor="contract-interval">فترة الدفع (أشهر)</label>
                            <input 
                                required 
                                id="contract-interval" 
                                type="number" 
                                name="interval" 
                                className="form-input"
                                value={contractForm.interval}
                                onChange={handleFormChange}
                            />
                        </div>
                        <div className="form-col">
                            <label htmlFor="contract-fee">الرسوم</label>
                            <input 
                                required 
                                id="contract-fee" 
                                type="number" 
                                name="fee" 
                                className="form-input"
                                value={contractForm.fee}
                                onChange={handleFormChange}
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <label htmlFor="contract-purpose">الغرض</label>
                        <select 
                            id="contract-purpose" 
                            name="purpose" 
                            className="form-select"
                            value={contractForm.purpose}
                            onChange={handleFormChange}
                        >
                            {purposeOptions.map(option => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="form-checkbox">
                        <input 
                            id="contract-monthly" 
                            type="checkbox" 
                            name="isMonthly" 
                            checked={contractForm.isMonthly}
                            onChange={handleFormChange}
                        />
                        <label htmlFor="contract-monthly">دفع شهري (إذا لم يتم التحديد، سيكون دفع يومي)</label>
                    </div>

                    <div className="form-checkbox">
                        <input 
                            id="contract-active" 
                            type="checkbox" 
                            name="isActive" 
                            checked={contractForm.isActive}
                            onChange={handleFormChange}
                        />
                        <label htmlFor="contract-active">عقد نشط</label>
                    </div>

                    <div className="modal-actions">
                        <button type="button" className="btn-secondary" onClick={() => { 
                            addContractModalRef.current?.close();
                            setContractForm(initialContractForm);
                        }}>إلغاء</button>
                        <button type="submit" className="btn-primary">إضافة العقد</button>
                    </div>
                </form>
            </dialog>

            {/* Edit Contract Modal */}
            <dialog ref={editContractModalRef} className="modal edit-contract-modal">
                <h3 className="modal-title">تعديل العقد</h3>
                
                <form className="modal-form" onSubmit={handleUpdateContract}>
                    <div className="form-row">
                        <label htmlFor="edit-contract-client">العميل</label>
                        <input 
                            required 
                            id="edit-contract-client" 
                            type="text" 
                            name="client" 
                            className="form-input" 
                            placeholder="اسم العميل"
                            value={contractForm.client}
                            onChange={handleFormChange}
                            autoComplete="off" 
                        />
                    </div>

                    <div className="form-row">
                        <label htmlFor="edit-contract-start">تاريخ البدء</label>
                        <input 
                            required 
                            id="edit-contract-start" 
                            type="date" 
                            name="start" 
                            className="form-input"
                            value={contractForm.start}
                            onChange={handleFormChange}
                        />
                    </div>

                    <div className="form-row">
                        <label htmlFor="edit-contract-end">تاريخ الانتهاء</label>
                        <input 
                            required 
                            id="edit-contract-end" 
                            type="date" 
                            name="end" 
                            className="form-input"
                            value={contractForm.end}
                            onChange={handleFormChange}
                        />
                    </div>

                    <div className="form-row-split">
                        <div className="form-col">
                            <label htmlFor="edit-contract-interval">فترة الدفع (أشهر)</label>
                            <input 
                                required 
                                id="edit-contract-interval" 
                                type="number" 
                                name="interval" 
                                className="form-input"
                                placeholder="1"
                                value={contractForm.interval}
                                onChange={handleFormChange}
                            />
                        </div>
                        <div className="form-col">
                            <label htmlFor="edit-contract-fee">الرسوم</label>
                            <input 
                                required 
                                id="edit-contract-fee" 
                                type="number" 
                                name="fee" 
                                className="form-input"
                                placeholder="5000"
                                value={contractForm.fee}
                                onChange={handleFormChange}
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <label htmlFor="edit-contract-purpose">الغرض</label>
                        <select 
                            id="edit-contract-purpose" 
                            name="purpose" 
                            className="form-select"
                            value={contractForm.purpose}
                            onChange={handleFormChange}
                        >
                            {purposeOptions.map(option => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="form-checkbox">
                        <input 
                            id="edit-contract-monthly" 
                            type="checkbox" 
                            name="isMonthly" 
                            checked={contractForm.isMonthly}
                            onChange={handleFormChange}
                        />
                        <label htmlFor="edit-contract-monthly">دفع شهري (إذا لم يتم التحديد، سيكون دفع يومي)</label>
                    </div>

                    <div className="form-checkbox">
                        <input 
                            id="edit-contract-active" 
                            type="checkbox" 
                            name="isActive" 
                            checked={contractForm.isActive}
                            onChange={handleFormChange}
                        />
                        <label htmlFor="edit-contract-active">عقد نشط</label>
                    </div>

                    <div className="modal-actions">
                        <button type="button" className="btn-secondary" onClick={() => { 
                            editContractModalRef.current?.close();
                            setContractForm(initialContractForm);
                            setEditingContractId(null);
                        }}>إلغاء</button>
                        <button type="submit" className="btn-primary">حفظ التغييرات</button>
                    </div>
                </form>
            </dialog>
        </div>
    );
}
