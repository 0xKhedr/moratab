//- React Ecosystem
import { useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router';

//- Tanstack
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

//- Icons
import { Home, Edit3, Trash2, Plus, Save, X, Building2, Calendar, DollarSign, Clock, User, FileText, CheckCircle2, AlertCircle, XCircle, TrendingUp } from 'lucide-react';

//- Globals
import {
    server,
    canPerformActions,
} from '@lib/index.js';

//- Assets & Styles
import './Contract.css';

//- Constants
const format = {
    money: new Intl.NumberFormat('en-US'),
    date: new Intl.DateTimeFormat('ar-EG', { dateStyle: 'long' }),
};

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

export default function Contract() {
    const { contractId } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const userCanAct = canPerformActions();
    
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState({});
    const [isAddPaymentModalOpen, setIsAddPaymentModalOpen] = useState(false);
    const [isEditPaymentModalOpen, setIsEditPaymentModalOpen] = useState(false);
    const [editingPaymentId, setEditingPaymentId] = useState(null);
    const [isManagingExtras, setIsManagingExtras] = useState(false);
    const [extrasForm, setExtrasForm] = useState([]);
    const [paymentForm, setPaymentForm] = useState({
        dueDate: '',
        dueAmount: '',
        paidDate: '',
        paidAmount: '',
        extras: []
    });

    // Fetch contract data
    const contractQuery = useQuery({
        queryKey: ['contract', contractId],
        queryFn: async () => {
            const { contract } = (await server.get(`contracts/${contractId}`)).data.data;
            return contract;
        }
    });

    // Fetch payments data
    const paymentsQuery = useQuery({
        queryKey: ['payments', contractId],
        queryFn: async () => {
            const { payments } = (await server.get(`contracts/${contractId}/payments`)).data.data;
            return payments.sort((a, b) => new Date(a.due?.date) - new Date(b.due?.date));
        },
    });

    // Delete contract mutation
    const deleteContractMutation = useMutation({
        mutationFn: async () => {
            await server.delete(`contracts/${contractId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['contracts']);
            navigate('/dashboard');
        }
    });

    // Update contract mutation
    const updateContractMutation = useMutation({
        mutationFn: async (updatedData) => {
            await server.patch(`contracts/${contractId}`, updatedData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['contract', contractId]);
            queryClient.invalidateQueries(['payments']); // Invalidate all payment queries
            setIsEditing(false);
        }
    });

    // Add payment mutation
    const addPaymentMutation = useMutation({
        mutationFn: async (paymentData) => {
            await server.post('payments', paymentData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['payments']); // Invalidate all payment queries
            setIsAddPaymentModalOpen(false);
            setPaymentForm({
                dueDate: '',
                dueAmount: '',
                paidDate: '',
                paidAmount: ''
            });
        }
    });

    // Mark payment as paid mutation
    const markPaidMutation = useMutation({
        mutationFn: async ({ paymentId, paymentData }) => {
            await server.patch(`payments/${paymentId}`, paymentData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['payments']); // Invalidate all payment queries
        }
    });

    // Update payment mutation
    const updatePaymentMutation = useMutation({
        mutationFn: async ({ paymentId, paymentData }) => {
            await server.patch(`payments/${paymentId}`, paymentData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['payments']); // Invalidate all payment queries
            setIsEditPaymentModalOpen(false);
            setEditingPaymentId(null);
            setPaymentForm({
                dueDate: '',
                dueAmount: '',
                paidDate: '',
                paidAmount: ''
            });
        }
    });

    // Unpay payment mutation
    const unpayPaymentMutation = useMutation({
        mutationFn: async (paymentId) => {
            await server.patch(`payments/${paymentId}`, { $unset: { actual: "" } });
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['payments']); // Invalidate all payment queries
        }
    });

    // Delete payment mutation
    const deletePaymentMutation = useMutation({
        mutationFn: async (paymentId) => {
            await server.delete(`payments/${paymentId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['payments']); // Invalidate all payment queries
        }
    });

    const handleEdit = useCallback(() => {
        if (contractQuery.data) {
            setEditForm({
                client: contractQuery.data.client || '',
                start: contractQuery.data.start ? new Date(contractQuery.data.start).toISOString().split('T')[0] : '',
                end: contractQuery.data.end ? new Date(contractQuery.data.end).toISOString().split('T')[0] : '',
                fee: contractQuery.data.fee || '',
                interval: contractQuery.data.interval || '',
                purpose: contractQuery.data.purpose || 'residential',
                isMonthly: contractQuery.data.isMonthly !== undefined ? contractQuery.data.isMonthly : true,
                inflationRate: contractQuery.data.inflationRate || 0,
                tax: contractQuery.data.tax || 0,
                extras: Array.isArray(contractQuery.data.extras) ? contractQuery.data.extras : []
            });
            setIsEditing(true);
        }
    }, [contractQuery.data]);

    const handleSave = useCallback((e) => {
        e.preventDefault();
        
        // Build the full updated data with proper types
        const fullUpdatedData = {
            client: editForm.client,
            start: new Date(editForm.start),
            end: new Date(editForm.end),
            fee: parseFloat(editForm.fee),
            interval: parseInt(editForm.interval),
            inflationRate: parseFloat(editForm.inflationRate) || 0,
            tax: parseFloat(editForm.tax) || 0,
            purpose: editForm.purpose,
            isMonthly: editForm.isMonthly,
            extras: Array.isArray(editForm.extras) ? editForm.extras.filter(e => e.name && e.name.trim()) : []
        };

        // Compare with original data and only include changed fields
        const changedData = {};
        const original = contractQuery.data;

        if (original) {
            // Compare each field
            if (fullUpdatedData.client !== original.client) {
                changedData.client = fullUpdatedData.client;
            }
            if (fullUpdatedData.start.getTime() !== new Date(original.start).getTime()) {
                changedData.start = fullUpdatedData.start;
            }
            if (fullUpdatedData.end.getTime() !== new Date(original.end).getTime()) {
                changedData.end = fullUpdatedData.end;
            }
            if (fullUpdatedData.fee !== original.fee) {
                changedData.fee = fullUpdatedData.fee;
            }
            if (fullUpdatedData.interval !== original.interval) {
                changedData.interval = fullUpdatedData.interval;
            }
            if (fullUpdatedData.inflationRate !== (original.inflationRate || 0)) {
                changedData.inflationRate = fullUpdatedData.inflationRate;
            }
            if (fullUpdatedData.tax !== (original.tax || 0)) {
                changedData.tax = fullUpdatedData.tax;
            }
            if (fullUpdatedData.purpose !== original.purpose) {
                changedData.purpose = fullUpdatedData.purpose;
            }
            if (fullUpdatedData.isMonthly !== original.isMonthly) {
                changedData.isMonthly = fullUpdatedData.isMonthly;
            }
            
            // Compare extras array
            const originalExtras = Array.isArray(original.extras) ? original.extras : [];
            const hasExtrasChanged = JSON.stringify(fullUpdatedData.extras) !== JSON.stringify(originalExtras);
            if (hasExtrasChanged) {
                changedData.extras = fullUpdatedData.extras;
            }
        }

        // Only send request if there are actual changes
        if (Object.keys(changedData).length > 0) {
            updateContractMutation.mutate(changedData);
        } else {
            // No changes, just exit edit mode
            setIsEditing(false);
        }
    }, [editForm, updateContractMutation, contractQuery.data]);

    const handleCancel = useCallback(() => {
        setIsEditing(false);
        setEditForm({});
    }, []);

    const handleDelete = useCallback(() => {
        if (window.confirm('هل أنت متأكد من حذف هذا العقد؟')) {
            deleteContractMutation.mutate();
        }
    }, [deleteContractMutation]);

    const handleFormChange = useCallback((e) => {
        const { name, value, type, checked } = e.target;
        setEditForm(prev => ({ 
            ...prev, 
            [name]: type === 'checkbox' ? checked : value 
        }));
    }, []);

    const handleAddExtra = useCallback(() => {
        setEditForm(prev => {
            const currentExtras = Array.isArray(prev.extras) ? prev.extras : [];
            const newExtras = [...currentExtras, { name: '', amount: 0 }];
            return {
                ...prev,
                extras: newExtras
            };
        });
    }, []);

    const handleRemoveExtra = useCallback((index) => {
        setEditForm(prev => {
            const currentExtras = Array.isArray(prev.extras) ? prev.extras : [];
            return {
                ...prev,
                extras: currentExtras.filter((_, i) => i !== index)
            };
        });
    }, []);

    const handleExtraChange = useCallback((index, field, value) => {
        setEditForm(prev => {
            const currentExtras = Array.isArray(prev.extras) ? prev.extras : [];
            return {
                ...prev,
                extras: currentExtras.map((extra, i) => 
                    i === index ? { ...extra, [field]: value } : extra
                )
            };
        });
    }, []);

    const handlePaymentFormChange = useCallback((e) => {
        const { name, value } = e.target;
        setPaymentForm(prev => ({ ...prev, [name]: value }));
    }, []);

    const handleAddPayment = useCallback(() => {
        setIsAddPaymentModalOpen(true);
    }, []);

    const handleClosePaymentModal = useCallback(() => {
        setIsAddPaymentModalOpen(false);
        setPaymentForm({
            dueDate: '',
            dueAmount: '',
            paidDate: '',
            paidAmount: '',
            extras: []
        });
    }, []);

    const handlePaymentSave = useCallback((e) => {
        e.preventDefault();
        if (!paymentForm.dueDate || !paymentForm.dueAmount) {
            return;
        }
        
        const paymentData = {
            contract: contractId,
            due: {
                date: new Date(paymentForm.dueDate),
                amount: parseFloat(paymentForm.dueAmount)
            },
            extras: Array.isArray(paymentForm.extras) ? paymentForm.extras.filter(e => e.name && e.name.trim()) : []
        };

        if (paymentForm.paidDate && paymentForm.paidAmount) {
            paymentData.paid = {
                date: new Date(paymentForm.paidDate),
                amount: parseFloat(paymentForm.paidAmount)
            };
        }

        addPaymentMutation.mutate(paymentData);
    }, [paymentForm, addPaymentMutation, contractId]);

    const handleMarkAsPaid = useCallback((payment) => {
        const extrasTotal = payment.extras?.reduce((sum, e) => sum + (e.amount || 0), 0) || 0;
        const paymentData = {
            actual: {
                date: new Date(),
                amount: payment.due.amount + extrasTotal
            }
        };
        markPaidMutation.mutate({ paymentId: payment._id, paymentData });
    }, [markPaidMutation]);

    const handleEditPayment = useCallback((payment) => {
        setEditingPaymentId(payment._id);
        setPaymentForm({
            dueDate: new Date(payment.due.date).toISOString().split('T')[0],
            dueAmount: payment.due.amount.toString(),
            paidDate: payment.actual ? new Date(payment.actual.date).toISOString().split('T')[0] : '',
            paidAmount: payment.actual ? payment.actual.amount.toString() : '',
            extras: Array.isArray(payment.extras) ? [...payment.extras] : []
        });
        setIsEditPaymentModalOpen(true);
    }, []);

    const handleUpdatePayment = useCallback((e) => {
        e.preventDefault();
        if (!paymentForm.dueDate || !paymentForm.dueAmount || !editingPaymentId) {
            return;
        }
        
        const paymentData = {
            due: {
                date: new Date(paymentForm.dueDate),
                amount: parseFloat(paymentForm.dueAmount)
            },
            extras: Array.isArray(paymentForm.extras) ? paymentForm.extras.filter(e => e.name && e.name.trim()) : []
        };

        if (paymentForm.paidDate && paymentForm.paidAmount) {
            paymentData.actual = {
                date: new Date(paymentForm.paidDate),
                amount: parseFloat(paymentForm.paidAmount)
            };
        } else {
            paymentData.$unset = { actual: "" };
        }

        updatePaymentMutation.mutate({ paymentId: editingPaymentId, paymentData });
    }, [paymentForm, editingPaymentId, updatePaymentMutation]);

    const handleCloseEditPaymentModal = useCallback(() => {
        setIsEditPaymentModalOpen(false);
        setEditingPaymentId(null);
        setPaymentForm({
            dueDate: '',
            dueAmount: '',
            paidDate: '',
            paidAmount: '',
            extras: []
        });
    }, []);

    // Payment extras handlers
    const handleAddPaymentExtra = useCallback(() => {
        setPaymentForm(prev => ({
            ...prev,
            extras: [...(prev.extras || []), { name: '', amount: 0 }]
        }));
    }, []);

    const handleRemovePaymentExtra = useCallback((index) => {
        setPaymentForm(prev => ({
            ...prev,
            extras: (prev.extras || []).filter((_, i) => i !== index)
        }));
    }, []);

    const handlePaymentExtraChange = useCallback((index, field, value) => {
        setPaymentForm(prev => ({
            ...prev,
            extras: (prev.extras || []).map((extra, i) => 
                i === index ? { ...extra, [field]: value } : extra
            )
        }));
    }, []);

    const handleUnpayPayment = useCallback((paymentId) => {
        if (window.confirm('هل أنت متأكد من إلغاء حالة الدفع؟')) {
            unpayPaymentMutation.mutate(paymentId);
        }
    }, [unpayPaymentMutation]);

    const handleDeletePayment = useCallback((paymentId) => {
        if (window.confirm('هل أنت متأكد من حذف هذه الدفعة؟')) {
            deletePaymentMutation.mutate(paymentId);
        }
    }, [deletePaymentMutation]);

    // Extras management handlers
    const handleManageExtras = useCallback(() => {
        if (contractQuery.data) {
            setExtrasForm(Array.isArray(contractQuery.data.extras) ? [...contractQuery.data.extras] : []);
            setIsManagingExtras(true);
        }
    }, [contractQuery.data]);

    const handleAddExtraQuick = useCallback(() => {
        setExtrasForm(prev => [...prev, { name: '', amount: 0 }]);
    }, []);

    const handleRemoveExtraQuick = useCallback((index) => {
        setExtrasForm(prev => prev.filter((_, i) => i !== index));
    }, []);

    const handleExtraChangeQuick = useCallback((index, field, value) => {
        setExtrasForm(prev => prev.map((extra, i) => 
            i === index ? { ...extra, [field]: value } : extra
        ));
    }, []);

    const handleSaveExtras = useCallback(() => {
        const filteredExtras = extrasForm.filter(e => e.name && e.name.trim());
        updateContractMutation.mutate({ extras: filteredExtras });
        setIsManagingExtras(false);
    }, [extrasForm, updateContractMutation]);

    const handleCancelExtras = useCallback(() => {
        setIsManagingExtras(false);
        setExtrasForm([]);
    }, []);

    if (contractQuery.isLoading) {
        return (
            <div className="contract-page">
                <div className="loading-state">
                    <FileText className="loading-icon" size={48} strokeWidth={1} />
                    <h3>جاري تحميل بيانات العقد...</h3>
                </div>
            </div>
        );
    }

    if (contractQuery.error) {
        return (
            <div className="contract-page">
                <div className="error-state">
                    <FileText className="error-icon" size={48} strokeWidth={1} />
                    <h3>خطأ في تحميل بيانات العقد</h3>
                    <p>حدث خطأ أثناء تحميل بيانات العقد. يرجى المحاولة مرة أخرى.</p>
                </div>
            </div>
        );
    }

    const contract = contractQuery.data;
    const payments = paymentsQuery.data || [];

    // Calculate payment summary including extras
    const totalDue = payments.reduce((sum, payment) => {
        const baseAmount = payment.due?.amount || 0;
        const extrasTotal = payment.extras ? payment.extras.reduce((s, e) => s + (e.amount || 0), 0) : 0;
        return sum + baseAmount + extrasTotal;
    }, 0);
    
    const totalPaid = payments.reduce((sum, payment) => {
        if (!payment.actual) return sum;
        // actual.amount already includes extras (recorded at mark-as-paid time)
        return sum + (payment.actual?.amount || 0);
    }, 0);
    
    const remaining = totalDue - totalPaid;

    // Calculate payment latency score using EWMA
    let latencyScore = 0;
    const paidPayments = payments.filter(p => p.actual && p.actual.date)
        .sort((a, b) => new Date(a.due.date) - new Date(b.due.date)); // Sort chronologically
    
    if (paidPayments.length > 0) {
        const max_n = 36;
        const n = paidPayments.length;
        
        // Transform raw lateness to score
        const transformLateness = (days) => {
            if (days <= 3) return 0.3;
            if (days <= 10) return 1;
            return 2 + 0.05 * (days - 10);
        };
        
        // Initialize EWMA values
        let shortEWMA = 0;
        let longEWMA = 0;
        
        // Process payments incrementally
        for (let i = 0; i < paidPayments.length; i++) {
            const payment = paidPayments[i];
            const dueDate = new Date(payment.due.date);
            const actualDate = new Date(payment.actual.date);
            
            const diffTime = actualDate.getTime() - dueDate.getTime();
            const diffDays = diffTime / (1000 * 60 * 60 * 24);
            const latenessDays = Math.max(0, diffDays); // Only count positive lateness
            
            // Transform lateness to score
            const transformedScore = transformLateness(latenessDays);
            
            // Update EWMAs
            const alpha_short = 0.35;
            const current_n = i + 1;
            const alpha_long = 1.2 / Math.min(current_n, max_n);
            
            if (i === 0) {
                // First payment initializes both EWMAs
                shortEWMA = transformedScore;
                longEWMA = transformedScore;
            } else {
                // Incremental EWMA update
                shortEWMA = alpha_short * transformedScore + (1 - alpha_short) * shortEWMA;
                longEWMA = alpha_long * transformedScore + (1 - alpha_long) * longEWMA;
            }
        }
        
        // Calculate final weighted score
        const w = 0.25 + 0.45 * Math.pow(n / max_n, 1.5);
        const ewmaScore = w * shortEWMA + (1 - w) * longEWMA;
        
        // Convert EWMA score back to approximate days
        // Inverse transformation: score -> days estimate
        if (ewmaScore <= 0.3) {
            latencyScore = ewmaScore / 0.1; // 0-3 days range
        } else if (ewmaScore <= 1) {
            latencyScore = 3 + (ewmaScore - 0.3) * (7 / 0.7); // 3-10 days range
        } else {
            latencyScore = 10 + (ewmaScore - 1) / 0.05; // >10 days
        }
        
        console.log('Payment Latency Analysis:', {
            totalPayments: n,
            shortEWMA: shortEWMA.toFixed(3),
            longEWMA: longEWMA.toFixed(3),
            weight: w.toFixed(3),
            ewmaScore: ewmaScore.toFixed(3),
            estimatedDays: latencyScore.toFixed(2)
        });
    }

    return (
        <div className="contract-page">
            {/* Contract Header */}
            <div className="contract-header">
                <div className="contract-info">
                    {isEditing ? (
                        <form onSubmit={handleSave} className="contract-edit-form">
                            <input
                                type="text"
                                name="client"
                                value={editForm.client}
                                onChange={handleFormChange}
                                className="contract-title-input"
                                placeholder="اسم العميل"
                                required
                            />
                            <div className="contract-details-edit">
                                <div className="detail-row">
                                    <div className="detail-group">
                                        <label className="detail-label">تاريخ البداية</label>
                                        <input
                                            type="date"
                                            name="start"
                                            value={editForm.start}
                                            onChange={handleFormChange}
                                            className="detail-input"
                                            required
                                        />
                                    </div>
                                    <div className="detail-group">
                                        <label className="detail-label">تاريخ النهاية</label>
                                        <input
                                            type="date"
                                            name="end"
                                            value={editForm.end}
                                            onChange={handleFormChange}
                                            className="detail-input"
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="detail-row">
                                    <div className="detail-group">
                                        <label className="detail-label">قيمة الإيجار</label>
                                        <input
                                            type="number"
                                            name="fee"
                                            value={editForm.fee}
                                            onChange={handleFormChange}
                                            className="detail-input"
                                            placeholder="أدخل قيمة الإيجار"
                                            min="0"
                                            step="0.01"
                                            required
                                        />
                                    </div>
                                    <div className="detail-group">
                                        <label className="detail-label">فترة الدفع</label>
                                        <input
                                            type="number"
                                            name="interval"
                                            value={editForm.interval}
                                            onChange={handleFormChange}
                                            className="detail-input"
                                            min="1"
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="detail-row">
                                    <div className="detail-group">
                                        <label className="detail-label">معدل التضخم السنوي (%)</label>
                                        <input
                                            type="number"
                                            name="inflationRate"
                                            value={editForm.inflationRate}
                                            onChange={handleFormChange}
                                            className="detail-input"
                                            placeholder="0"
                                            min="0"
                                            max="100"
                                            step="0.1"
                                        />
                                        <small className="detail-hint">سيتم زيادة الإيجار بهذه النسبة كل سنة</small>
                                    </div>
                                    <div className="detail-group">
                                        <label className="detail-label">نسبة الضريبة (%)</label>
                                        <input
                                            type="number"
                                            name="tax"
                                            value={editForm.tax}
                                            onChange={handleFormChange}
                                            className="detail-input"
                                            placeholder="0"
                                            min="0"
                                            max="100"
                                            step="0.1"
                                        />
                                        <small className="detail-hint">نسبة الضريبة المضافة على الإيجار</small>
                                    </div>
                                </div>
                                <div className="detail-row">
                                    <div className="detail-group">
                                        <label className="checkbox-label">
                                            <input
                                                type="checkbox"
                                                name="isMonthly"
                                                checked={editForm.isMonthly}
                                                onChange={handleFormChange}
                                            />
                                            <span>دفع شهري</span>
                                        </label>
                                    </div>
                                </div>
                                <div className="detail-row">
                                    <div className="detail-group">
                                        <label className="detail-label">نوع العقد</label>
                                        <select
                                            name="purpose"
                                            value={editForm.purpose}
                                            onChange={handleFormChange}
                                            className="detail-select"
                                        >
                                            {purposeOptions.map(option => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <div className="extras-section">
                                    <div className="extras-header">
                                        <label className="detail-label">إضافات</label>
                                        <button type="button" className="action-btn small primary" onClick={handleAddExtra}>
                                            <Plus size={14} strokeWidth={1.5} />
                                            إضافة
                                        </button>
                                    </div>
                                    {editForm.extras && editForm.extras.length > 0 ? (
                                        <div className="extras-list">
                                            {editForm.extras.map((extra, index) => (
                                                <div key={index} className="extra-item">
                                                    <input
                                                        type="text"
                                                        value={extra.name}
                                                        onChange={(e) => handleExtraChange(index, 'name', e.target.value)}
                                                        className="detail-input"
                                                        placeholder="اسم الإضافة"
                                                        maxLength={100}
                                                    />
                                                    <input
                                                        type="number"
                                                        value={extra.amount}
                                                        onChange={(e) => handleExtraChange(index, 'amount', parseFloat(e.target.value) || 0)}
                                                        className="detail-input"
                                                        placeholder="المبلغ"
                                                        min="0"
                                                        step="0.01"
                                                    />
                                                    <button
                                                        type="button"
                                                        className="action-btn small danger"
                                                        onClick={() => handleRemoveExtra(index)}
                                                    >
                                                        <X size={14} strokeWidth={1.5} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="no-extras">لا توجد إضافات</p>
                                    )}
                                </div>
                            </div>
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
                            <div className="contract-header-row">
                                <h1 className="contract-title">
                                    عقد مع {contract.client || 'عميل غير محدد'}
                                </h1>
                                {contract.tax > 0 && (
                                    <span className="contract-badge tax-badge">ضريبي</span>
                                )}
                            </div>
                            <div className="contract-details">
                                <div className="contract-detail">
                                    <Building2 size={16} strokeWidth={1.5} />
                                    <span>{contract.unit?.name || `وحدة رقم ${contract.unit?.position?.number || 'غير محدد'}`}</span>
                                </div>
                                <div className="contract-detail">
                                    <Calendar size={16} strokeWidth={1.5} />
                                    <span>من {format.date.format(new Date(contract.start))} إلى {format.date.format(new Date(contract.end))}</span>
                                </div>
                                <div className="contract-detail">
                                    <DollarSign size={16} strokeWidth={1.5} />
                                    <span>
                                        {format.money.format(contract.fee)} 
                                        <span className="currency-eg">
                                            <span className="currency-line">جنيه</span>
                                            <span className="currency-line">مصري</span>
                                        </span>
                                        {' '}كل {contract.interval} {contract.isMonthly ? 'شهر' : 'يوم'}
                                    </span>
                                </div>
                                {contract.inflationRate > 0 && (
                                    <div className="contract-detail">
                                        <TrendingUp size={16} strokeWidth={1.5} />
                                        <span>زيادة سنوية بنسبة {contract.inflationRate}%</span>
                                    </div>
                                )}
                                {contract.tax > 0 && (
                                    <div className="contract-detail">
                                        <FileText size={16} strokeWidth={1.5} />
                                        <span>ضريبة {contract.tax}%</span>
                                    </div>
                                )}
                                <div className="contract-detail">
                                    <FileText size={16} strokeWidth={1.5} />
                                    <span>{PURP[contract.purpose] || contract.purpose || 'غير محدد'}</span>
                                </div>
                            </div>
                            
                            {/* Extras Section with Quick Manage */}
                            <div className="contract-extras-section">
                                <div className="extras-section-header">
                                    <h4 className="extras-section-title">
                                        <Plus size={18} strokeWidth={1.5} />
                                        الإضافات
                                    </h4>
                                    {userCanAct && (
                                        <button className="action-btn small primary" onClick={handleManageExtras}>
                                            <Plus size={14} strokeWidth={1.5} />
                                            إدارة الإضافات
                                        </button>
                                    )}
                                </div>
                                {contract.extras && contract.extras.length > 0 ? (
                                    <div className="extras-items">
                                        {contract.extras.map((extra, index) => (
                                            <div key={index} className="extra-display">
                                                <span className="extra-name">{extra.name}</span>
                                                <span className="extra-amount">
                                                    {format.money.format(extra.amount)} 
                                                    <span className="currency-eg-small">جنيه</span>
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="no-extras-message">لا توجد إضافات</p>
                                )}
                            </div>
                        </>
                    )}
                </div>
                
                {!isEditing && userCanAct && (
                    <div className="contract-actions">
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

            {/* Payments Section */}
            <div className="payments-section">
                <div className="payments-header">
                    <h3>المدفوعات</h3>
                    {userCanAct && (
                        <button className="add-payment-btn" onClick={handleAddPayment}>
                            <Plus size={16} strokeWidth={1.5} />
                            إضافة مدفوع
                        </button>
                    )}
                </div>

                {/* Payment Summary */}
                <div className="payments-summary">
                    <div className="summary-item">
                        <span className="summary-label">إجمالي المستحق:</span>
                        <span className="summary-value">
                            {format.money.format(totalDue)} 
                            <span className="currency-eg">
                                <span className="currency-line">جنيه</span>
                                <span className="currency-line">مصري</span>
                            </span>
                        </span>
                    </div>
                    <div className="summary-item">
                        <span className="summary-label">إجمالي المدفوع:</span>
                        <span className="summary-value">
                            {format.money.format(totalPaid)} 
                            <span className="currency-eg">
                                <span className="currency-line">جنيه</span>
                                <span className="currency-line">مصري</span>
                            </span>
                        </span>
                    </div>
                    <div className="summary-item">
                        <span className="summary-label">المتبقي:</span>
                        <span className="summary-value">
                            {format.money.format(remaining)} 
                            <span className="currency-eg">
                                <span className="currency-line">جنيه</span>
                                <span className="currency-line">مصري</span>
                            </span>
                        </span>
                    </div>
                    <div className="summary-item">
                        <span className="summary-label">متوسط التأخير (EWMA):</span>
                        <span className="summary-value">
                            {paidPayments.length > 0 ? (
                                <>
                                    {latencyScore.toFixed(1)} يوم
                                </>
                            ) : (
                                'لا توجد دفعات'
                            )}
                        </span>
                    </div>
                </div>

                {/* Payments Table */}
                {payments.length > 0 ? (
                    <table className="payments-table">
                        <thead>
                            <tr>
                                <th>تاريخ الاستحقاق</th>
                                <th>قيمة الدفعة</th>
                                <th>الإضافات</th>
                                <th>المبلغ المستحق</th>
                                <th>تاريخ الدفع</th>
                                <th>المبلغ المدفوع والحالة</th>
                                <th>إجراءات</th>
                            </tr>
                        </thead>
                        <tbody>
                            {payments.map((payment) => (
                                <tr key={payment._id} className={payment.actual ? 'paid' : 'unpaid'}>
                                    <td>{format.date.format(new Date(payment.due.date))}</td>
                                    <td>
                                        {format.money.format(payment.due.amount)}
                                        <span className="currency-eg">
                                            <span className="currency-line">جنيه</span>
                                            <span className="currency-line">مصري</span>
                                        </span>
                                    </td>
                                    <td>
                                        {payment.extras && payment.extras.length > 0 ? (
                                            <div className="payment-extras-cell">
                                                {payment.extras.map((extra, idx) => (
                                                    <span key={idx} className="payment-extra-tag">
                                                        {extra.name}: {format.money.format(extra.amount)}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <span className="no-extras-indicator">-</span>
                                        )}
                                    </td>
                                    <td>
                                        {format.money.format(payment.due.amount + (payment.extras?.reduce((s, e) => s + (e.amount || 0), 0) || 0))}
                                        <span className="currency-eg">
                                            <span className="currency-line">جنيه</span>
                                            <span className="currency-line">مصري</span>
                                        </span>
                                    </td>
                                    <td>{payment.actual ? format.date.format(new Date(payment.actual.date)) : '-'}</td>
                                    <td>
                                        {payment.actual ? (
                                            <>
                                                {format.money.format(payment.actual.amount)} 
                                                <span className="currency-eg">
                                                    <span className="currency-line">جنيه</span>
                                                    <span className="currency-line">مصري</span>
                                                </span>
                                            </>
                                        ) : '-'}
                                        {payment.actual ? (
                                            <span className="payment-status paid-status">مدفوع</span>
                                        ) : (
                                            <span className="payment-status unpaid-status">غير مدفوع</span>
                                        )}
                                    </td>
                                    <td>
                                        {userCanAct && (
                                            <div className="payment-actions">
                                                <button
                                                    className="payment-action-btn edit-btn"
                                                    onClick={() => handleEditPayment(payment)}
                                                    title="تعديل"
                                                >
                                                    <Edit3 size={14} strokeWidth={1.5} />
                                                </button>
                                                {!payment.actual ? (
                                                    <button
                                                        className="payment-action-btn paid-btn"
                                                        onClick={() => handleMarkAsPaid(payment)}
                                                        title="تم الدفع"
                                                    >
                                                        <CheckCircle2 size={14} strokeWidth={1.5} />
                                                    </button>
                                                ) : (
                                                    <button
                                                        className="payment-action-btn unpay-btn"
                                                        onClick={() => handleUnpayPayment(payment._id)}
                                                        title="إلغاء الدفع"
                                                    >
                                                        <XCircle size={14} strokeWidth={1.5} />
                                                    </button>
                                                )}
                                                <button
                                                    className="payment-action-btn delete-btn"
                                                    onClick={() => handleDeletePayment(payment._id)}
                                                    title="حذف الدفعة"
                                                >
                                                    <Trash2 size={14} strokeWidth={1.5} />
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <div className="empty-state">
                        <DollarSign className="empty-icon" size={48} strokeWidth={1} />
                        <h3>لا توجد مدفوعات</h3>
                        <p>لم يتم إضافة أي مدفوعات لهذا العقد حتى الآن. ابدأ بإضافة الدفعة الأولى.</p>
                    </div>
                )}
            </div>

            {/* Add Payment Modal */}
            {isAddPaymentModalOpen && (
                <div className="modal-overlay" onClick={handleClosePaymentModal}>
                    <div className="modal-content payment-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3 className="modal-title">إضافة دفعة جديدة</h3>
                            <button className="modal-close" onClick={handleClosePaymentModal}>
                                <X size={20} strokeWidth={1.5} />
                            </button>
                        </div>
                        
                        <form className="modal-form" onSubmit={handlePaymentSave}>
                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="due-date" className="form-label">
                                        تاريخ الاستحقاق <span className="required">*</span>
                                    </label>
                                    <input
                                        id="due-date"
                                        type="date"
                                        name="dueDate"
                                        className="form-input"
                                        value={paymentForm.dueDate}
                                        onChange={handlePaymentFormChange}
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="due-amount" className="form-label">
                                        المبلغ المستحق <span className="required">*</span>
                                    </label>
                                    <input
                                        id="due-amount"
                                        type="number"
                                        name="dueAmount"
                                        className="form-input"
                                        placeholder="أدخل المبلغ"
                                        value={paymentForm.dueAmount}
                                        onChange={handlePaymentFormChange}
                                        min="0"
                                        step="0.01"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-separator">
                                <span>في حالة تم الدفع بالفعل (اختياري)</span>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="paid-date" className="form-label">
                                        تاريخ الدفع
                                    </label>
                                    <input
                                        id="paid-date"
                                        type="date"
                                        name="paidDate"
                                        className="form-input"
                                        value={paymentForm.paidDate}
                                        onChange={handlePaymentFormChange}
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="paid-amount" className="form-label">
                                        المبلغ المدفوع
                                    </label>
                                    <input
                                        id="paid-amount"
                                        type="number"
                                        name="paidAmount"
                                        className="form-input"
                                        placeholder="أدخل المبلغ المدفوع"
                                        value={paymentForm.paidAmount}
                                        onChange={handlePaymentFormChange}
                                        min="0"
                                        step="0.01"
                                    />
                                </div>
                            </div>

                            <div className="form-separator">
                                <span>الإضافات (اختياري)</span>
                            </div>

                            <div className="extras-section">
                                {paymentForm.extras && paymentForm.extras.length > 0 && (
                                    <div className="extras-list">
                                        {paymentForm.extras.map((extra, index) => (
                                            <div key={index} className="extra-item">
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    placeholder="اسم الإضافة"
                                                    value={extra.name}
                                                    onChange={(e) => handlePaymentExtraChange(index, 'name', e.target.value)}
                                                    maxLength={100}
                                                />
                                                <input
                                                    type="number"
                                                    className="form-input"
                                                    placeholder="المبلغ"
                                                    value={extra.amount}
                                                    onChange={(e) => handlePaymentExtraChange(index, 'amount', parseFloat(e.target.value) || 0)}
                                                    min="0"
                                                    step="0.01"
                                                />
                                                <button
                                                    type="button"
                                                    className="btn-icon-danger"
                                                    onClick={() => handleRemovePaymentExtra(index)}
                                                    title="إزالة"
                                                >
                                                    <Trash2 size={16} strokeWidth={1.5} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={handleAddPaymentExtra}
                                >
                                    <Plus size={16} strokeWidth={1.5} />
                                    إضافة عنصر جديد
                                </button>
                            </div>

                            <div className="modal-actions">
                                <button type="button" className="btn-secondary" onClick={handleClosePaymentModal}>
                                    إلغاء
                                </button>
                                <button 
                                    type="submit" 
                                    className="btn-primary" 
                                    disabled={!paymentForm.dueDate || !paymentForm.dueAmount}
                                >
                                    <Plus size={16} strokeWidth={1.5} />
                                    إضافة الدفعة
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Payment Modal */}
            {isEditPaymentModalOpen && (
                <div className="modal-overlay" onClick={handleCloseEditPaymentModal}>
                    <div className="modal-content payment-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3 className="modal-title">تعديل الدفعة</h3>
                            <button className="modal-close" onClick={handleCloseEditPaymentModal}>
                                <X size={20} strokeWidth={1.5} />
                            </button>
                        </div>
                        
                        <form className="modal-form" onSubmit={handleUpdatePayment}>
                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="edit-due-date" className="form-label">
                                        تاريخ الاستحقاق <span className="required">*</span>
                                    </label>
                                    <input
                                        id="edit-due-date"
                                        type="date"
                                        name="dueDate"
                                        className="form-input"
                                        value={paymentForm.dueDate}
                                        onChange={handlePaymentFormChange}
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="edit-due-amount" className="form-label">
                                        المبلغ المستحق <span className="required">*</span>
                                    </label>
                                    <input
                                        id="edit-due-amount"
                                        type="number"
                                        name="dueAmount"
                                        className="form-input"
                                        placeholder="أدخل المبلغ"
                                        value={paymentForm.dueAmount}
                                        onChange={handlePaymentFormChange}
                                        min="0"
                                        step="0.01"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-separator">
                                <span>معلومات الدفع (اختياري)</span>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="edit-paid-date" className="form-label">
                                        تاريخ الدفع
                                    </label>
                                    <input
                                        id="edit-paid-date"
                                        type="date"
                                        name="paidDate"
                                        className="form-input"
                                        value={paymentForm.paidDate}
                                        onChange={handlePaymentFormChange}
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="edit-paid-amount" className="form-label">
                                        المبلغ المدفوع
                                    </label>
                                    <input
                                        id="edit-paid-amount"
                                        type="number"
                                        name="paidAmount"
                                        className="form-input"
                                        placeholder="أدخل المبلغ المدفوع"
                                        value={paymentForm.paidAmount}
                                        onChange={handlePaymentFormChange}
                                        min="0"
                                        step="0.01"
                                    />
                                </div>
                            </div>

                            <div className="form-separator">
                                <span>الإضافات (اختياري)</span>
                            </div>

                            <div className="extras-section">
                                {paymentForm.extras && paymentForm.extras.length > 0 && (
                                    <div className="extras-list">
                                        {paymentForm.extras.map((extra, index) => (
                                            <div key={index} className="extra-item">
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    placeholder="اسم الإضافة"
                                                    value={extra.name}
                                                    onChange={(e) => handlePaymentExtraChange(index, 'name', e.target.value)}
                                                    maxLength={100}
                                                />
                                                <input
                                                    type="number"
                                                    className="form-input"
                                                    placeholder="المبلغ"
                                                    value={extra.amount}
                                                    onChange={(e) => handlePaymentExtraChange(index, 'amount', parseFloat(e.target.value) || 0)}
                                                    min="0"
                                                    step="0.01"
                                                />
                                                <button
                                                    type="button"
                                                    className="btn-icon-danger"
                                                    onClick={() => handleRemovePaymentExtra(index)}
                                                    title="إزالة"
                                                >
                                                    <Trash2 size={16} strokeWidth={1.5} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={handleAddPaymentExtra}
                                >
                                    <Plus size={16} strokeWidth={1.5} />
                                    إضافة عنصر جديد
                                </button>
                            </div>

                            <div className="modal-actions">
                                <button type="button" className="btn-secondary" onClick={handleCloseEditPaymentModal}>
                                    إلغاء
                                </button>
                                <button 
                                    type="submit" 
                                    className="btn-primary" 
                                    disabled={!paymentForm.dueDate || !paymentForm.dueAmount}
                                >
                                    <Save size={16} strokeWidth={1.5} />
                                    حفظ التعديلات
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Manage Extras Modal */}
            {isManagingExtras && (
                <div className="modal-overlay" onClick={handleCancelExtras}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3 className="modal-title">إدارة الإضافات</h3>
                            <button className="modal-close" onClick={handleCancelExtras}>
                                <X size={20} strokeWidth={1.5} />
                            </button>
                        </div>
                        
                        <div className="modal-form">
                            <div className="extras-modal-header">
                                <p className="extras-modal-description">أضف الرسوم الإضافية التي سيتم إضافتها لكل دفعة</p>
                                <button type="button" className="action-btn small primary" onClick={handleAddExtraQuick}>
                                    <Plus size={14} strokeWidth={1.5} />
                                    إضافة
                                </button>
                            </div>

                            {extrasForm.length > 0 ? (
                                <div className="extras-list">
                                    {extrasForm.map((extra, index) => (
                                        <div key={index} className="extra-item">
                                            <input
                                                type="text"
                                                value={extra.name}
                                                onChange={(e) => handleExtraChangeQuick(index, 'name', e.target.value)}
                                                className="form-input"
                                                placeholder="اسم الإضافة (مثال: رسوم صيانة)"
                                                maxLength={100}
                                            />
                                            <input
                                                type="number"
                                                value={extra.amount}
                                                onChange={(e) => handleExtraChangeQuick(index, 'amount', parseFloat(e.target.value) || 0)}
                                                className="form-input"
                                                placeholder="المبلغ"
                                                min="0"
                                                step="0.01"
                                            />
                                            <button
                                                type="button"
                                                className="action-btn small danger"
                                                onClick={() => handleRemoveExtraQuick(index)}
                                            >
                                                <X size={14} strokeWidth={1.5} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="no-extras">لا توجد إضافات. اضغط على زر "إضافة" لإضافة رسوم إضافية.</p>
                            )}

                            <div className="modal-actions">
                                <button type="button" className="btn-secondary" onClick={handleCancelExtras}>
                                    إلغاء
                                </button>
                                <button type="button" className="btn-primary" onClick={handleSaveExtras}>
                                    <Save size={16} strokeWidth={1.5} />
                                    حفظ الإضافات
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
