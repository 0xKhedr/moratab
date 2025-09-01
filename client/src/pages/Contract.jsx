import './Contract.css';
import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router';
import { server } from '@lib/index.js';

// Helper function to format dates consistently
const formatDate = (dateString) => {
    if (!dateString) return '-';
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('ar-EG', {
            year: 'numeric',
            month: 'numeric',
            day: 'numeric'
        });
    } catch (error) {
        console.error('Error formatting date:', error);
        return dateString;
    }
};


const monthlyOrDailyOptions = ['Monthly', 'Daily'];
const purposeOptions = ['سكني', 'تجاري', 'إداري'];

export default function Contract() {
    const { contractId } = useParams();
    // Initial state values
    const initialContractForm = {
        client: '',
        unit: '',
        start: '',
        length: '',
        monthlyOrDaily: 'Monthly',
        interval: '',
        fee: '',
        purpose: 'سكني',
        isActive: true
    };
    
    const initialPaymentForm = {
        due: { date: '', amount: '' },
        paid: { date: '', amount: '' }
    };
    
    // State declarations
    const [editMode, setEditMode] = useState(false);
    const [contract, setContract] = useState(null);
    const [editContract, setEditContract] = useState(initialContractForm);
    const [payments, setPayments] = useState([]);
    const [paymentEditId, setPaymentEditId] = useState(null);
    const [paymentForm, setPaymentForm] = useState(initialPaymentForm);
    const [addingPayment, setAddingPayment] = useState(false);
    const [deletePaymentId, setDeletePaymentId] = useState(null);

    // Helper to refresh contract data
    const refreshContract = useCallback(async () => {
        try {
            const res = await server.get(`/api/contracts/${contractId}`);
            setContract(res.data);
            setEditContract({
                client: res.data.client || '',
                unit: res.data.unit._id || '',
                start: res.data.start || '',
                length: res.data.length || '',
                monthlyOrDaily: res.data.monthlyOrDaily || 'Monthly',
                interval: res.data.interval || '',
                fee: res.data.fee || '',
                purpose: res.data.purpose || 'سكني',
                isActive: res.data.isActive
            });
            // Sort payments by due date (ascending order)
            const sortedPayments = [...(res.data.payments || [])].sort((a, b) => {
                return new Date(a.due?.date) - new Date(b.due?.date);
            });
            setPayments(sortedPayments);
        } catch (error) {
            console.error('Error fetching contract data:', error);
        }
    }, [contractId]);
    
    useEffect(() => {
        refreshContract();
    }, [refreshContract]);

    if (!contract) return <div>Loading...</div>;

    // Handlers for contract info
    const handleEditChange = (e) => {
        const { name, value, type, checked } = e.target;
        const finalValue = type === 'checkbox' ? checked : value;
        
        setEditContract(prev => ({
            ...prev,
            [name]: finalValue
        }));
    };
    // Contract edit/save
    const handleSave = async () => {
        try {
            await server.put(`/api/contracts/${contractId}`, editContract);
            refreshContract();
            setEditMode(false);
        } catch (error) {
            console.error('Error updating contract:', error);
            // Could add user notification here
        }
    };
    // Contract delete
    const handleDeleteContract = async () => {
        if (window.confirm('هل أنت متأكد من حذف العقد؟')) {
            try {
                await server.delete(`/api/contracts/${contractId}`);
                window.location.href = '/properties';
            } catch (error) {
                console.error('Error deleting contract:', error);
                // Could add user notification here
            }
        }
    };
    const handleCancel = () => {
        // Reset form to original contract data
        setEditContract({
            client: contract.client || '',
            unit: contract.unit?._id || '',
            start: contract.start || '',
            length: contract.length || '',
            monthlyOrDaily: contract.monthlyOrDaily || 'Monthly',
            interval: contract.interval || '',
            fee: contract.fee || '',
            purpose: contract.purpose || 'سكني',
            isActive: contract.isActive
        });
        setEditMode(false);
    };

    // Handlers for payments CRUD
    const handlePaymentEdit = (payment) => {
        setPaymentEditId(payment._id);
        
        // Format dates for the form (YYYY-MM-DD format for input type="date")
        const formatDateForInput = (dateString) => {
            if (!dateString) return '';
            const date = new Date(dateString);
            return date.toISOString().split('T')[0];
        };
        
        setPaymentForm({
            due: { 
                date: formatDateForInput(payment.due?.date),
                amount: payment.due?.amount || ''
            },
            paid: payment.paid ? { 
                date: formatDateForInput(payment.paid.date),
                amount: payment.paid.amount || ''
            } : { date: '', amount: '' },
        });
    };
    
    const handlePaymentFormChange = (e) => {
        const { name, value } = e.target;
        if (name.startsWith('due.')) {
            const field = name.split('.')[1];
            setPaymentForm(prev => ({
                ...prev,
                due: { ...prev.due, [field]: value }
            }));
        } else if (name.startsWith('paid.')) {
            const field = name.split('.')[1];
            setPaymentForm(prev => ({
                ...prev,
                paid: { ...prev.paid, [field]: value }
            }));
        }
    };
    
    const handlePaymentSave = async () => {
        try {
            // Validate required fields
            if (!paymentForm.due.date || !paymentForm.due.amount) {
                alert('يرجى ملء تاريخ الاستحقاق والمبلغ المستحق');
                return;
            }
            
            // Format the payment data
            const paymentData = {
                due: {
                    date: paymentForm.due.date,
                    amount: Number(paymentForm.due.amount)
                }
            };
            
            // Add paid information if available
            if (paymentForm.paid.date && paymentForm.paid.amount) {
                paymentData.paid = {
                    date: paymentForm.paid.date,
                    amount: Number(paymentForm.paid.amount)
                };
            }
            
            await server.put(`/api/payments/${paymentEditId}`, paymentData);
            setPaymentEditId(null);
            setPaymentForm(initialPaymentForm);
            refreshContract();
        } catch (error) {
            console.error('Error updating payment:', error);
            alert('حدث خطأ أثناء تحديث الدفعة');
        }
    };
    
    const handlePaymentCancel = () => {
        setPaymentEditId(null);
        setPaymentForm(initialPaymentForm);
    };
    
    const handlePaymentDelete = async (id) => {
        try {
            await server.delete(`/api/payments/${id}`);
            setDeletePaymentId(null);
            refreshContract();
        } catch (error) {
            console.error('Error deleting payment:', error);
            // Could add user notification here
        }
    };
    
    const handleAddPayment = () => {
        setAddingPayment(true);
        setPaymentForm(initialPaymentForm);
    };
    
    const handleAddPaymentSave = async () => {
        try {
            // Validate required fields
            if (!paymentForm.due.date || !paymentForm.due.amount) {
                alert('يرجى ملء تاريخ الاستحقاق والمبلغ المستحق');
                return;
            }
            
            // Format the payment data
            const paymentData = {
                due: {
                    date: paymentForm.due.date,
                    amount: Number(paymentForm.due.amount)
                },
                contract: contractId
            };
            
            // Add paid information if available
            if (paymentForm.paid.date && paymentForm.paid.amount) {
                paymentData.paid = {
                    date: paymentForm.paid.date,
                    amount: Number(paymentForm.paid.amount)
                };
            }
            
            await server.post('/api/payments', paymentData);
            setAddingPayment(false);
            setPaymentForm(initialPaymentForm);
            refreshContract();
        } catch (error) {
            console.error('Error adding payment:', error);
            alert('حدث خطأ أثناء إضافة الدفعة');
        }
    };
    
    const handleAddPaymentCancel = () => {
        setAddingPayment(false);
        setPaymentForm(initialPaymentForm);
    };

    const handleMarkAsPaid = async (payment) => {
        try {
            const paymentData = {
                due: payment.due,
                paid: {
                    date: payment.due.date,
                    amount: payment.due.amount
                }
            };
            await server.put(`/api/payments/${payment._id}`, paymentData);
            refreshContract();
        } catch (error) {
            console.error('Error marking payment as paid:', error);
            alert('حدث خطأ أثناء تحديد الدفعة كمدفوعة');
        }
    };

    return (
        <div className="contract-page">
            <section className="contract-details">
                <div className="contract-edit-bar">
                    {!editMode ? (
                        <>
                        <button className="edit-btn" onClick={() => setEditMode(true)}>
                            تعديل
                        </button>
                        <button className="delete-btn" onClick={handleDeleteContract} style={{ marginRight: '1rem' }}>
                            حذف العقد
                        </button>
                        </>
                    ) : (
                        <>
                            <button className="save-btn" onClick={handleSave}>حفظ</button>
                            <button className="cancel-btn" onClick={handleCancel}>إلغاء</button>
                        </>
                    )}
                </div>
                <h2 className="contract-title">{editMode ? (
                    <input
                        className="input-title"
                        name="client"
                        value={editContract.client}
                        onChange={handleEditChange}
                        required
                    />
                ) : `عقد مع ${contract.client}`}</h2>
                <div className="contract-info-grid">
                    <div><strong>العميل:</strong> {editMode ? (
                        <input name="client" value={editContract.client} onChange={handleEditChange} required />
                    ) : contract.client}</div>
                    <div><strong>الوحدة:</strong> {editMode ? (
                        <input name="unit" value={editContract.unit} onChange={handleEditChange} required />
                    ) : contract.unit?.position?.number ? `Unit ${contract.unit.position.number}` : 'N/A'}</div>
                    <div><strong>البداية:</strong> {editMode ? (
                        <input name="start" value={editContract.start} onChange={handleEditChange} type="date" required />
                    ) : formatDate(contract.start)}</div>
                    <div><strong>المدة:</strong> {editMode ? (
                        <input name="length" value={editContract.length} onChange={handleEditChange} type="number" required />
                    ) : contract.length}</div>
                    <div><strong>النوع:</strong> {editMode ? (
                        <select name="monthlyOrDaily" value={editContract.monthlyOrDaily} onChange={handleEditChange} required>
                            {monthlyOrDailyOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                        </select>
                    ) : contract.monthlyOrDaily}</div>
                    <div><strong>فترة الدفع:</strong> {editMode ? (
                        <input name="interval" value={editContract.interval} onChange={handleEditChange} type="number" required />
                    ) : contract.interval}</div>
                    <div><strong>الرسوم:</strong> {editMode ? (
                        <input name="fee" value={editContract.fee} onChange={handleEditChange} required />
                    ) : `${contract.fee} ج.م.`}</div>
                    <div><strong>الغرض:</strong> {editMode ? (
                        <select name="purpose" value={editContract.purpose} onChange={handleEditChange}>
                            {purposeOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                        </select>
                    ) : contract.purpose}</div>
                    <div><strong>الحالة:</strong> {editMode ? (
                        <input type="checkbox" name="isActive" checked={editContract.isActive} onChange={handleEditChange} />
                    ) : <span className={`status-badge ${contract.isActive ? 'active' : 'inactive'}`}>{contract.isActive ? 'نشط' : 'منتهي'}</span>}</div>
                </div>
            </section>
            <section className="payments-section">
                <div className="payments-header">
                    <h3>المدفوعات</h3>
                    <button className="add-payment-btn" onClick={handleAddPayment}>+ إضافة دفعة</button>
                </div>
                <div className="payments-summary">
                    <div className="summary-item">
                        <span className="summary-label">إجمالي المستحق:</span>
                        <span className="summary-value">
                            {payments.reduce((total, payment) => total + (payment.due?.amount || 0), 0)} ج.م.
                        </span>
                    </div>
                    <div className="summary-item">
                        <span className="summary-label">إجمالي المدفوع:</span>
                        <span className="summary-value">
                            {payments.reduce((total, payment) => total + (payment.paid?.amount || 0), 0)} ج.م.
                        </span>
                    </div>
                    <div className="summary-item">
                        <span className="summary-label">المتبقي:</span>
                        <span className="summary-value">
                            {payments.reduce((total, payment) => total + (payment.due?.amount || 0), 0) - 
                             payments.reduce((total, payment) => total + (payment.paid?.amount || 0), 0)} ج.م.
                        </span>
                    </div>
                </div>
                <table className="payments-table">
                    <thead>
                        <tr>
                            <th>تاريخ الاستحقاق</th>
                            <th>المبلغ المستحق</th>
                            <th>تاريخ الدفع</th>
                            <th>المبلغ المدفوع والحالة</th>
                            <th>إجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
                        {payments.map(payment => (
                            paymentEditId === payment._id ? (
                                <tr key={payment._id} className="payment-edit-row">
                                    <td><input name="due.date" value={paymentForm.due.date} onChange={handlePaymentFormChange} type="date" /></td>
                                    <td><input name="due.amount" value={paymentForm.due.amount} onChange={handlePaymentFormChange} type="number" /></td>
                                    <td><input name="paid.date" value={paymentForm.paid.date} onChange={handlePaymentFormChange} type="date" /></td>
                                    <td>
                                        <input name="paid.amount" value={paymentForm.paid.amount} onChange={handlePaymentFormChange} type="number" />
                                        <span className="payment-status-note">* سيتم تحديث الحالة تلقائيًا</span>
                                    </td>
                                    <td>
                                        <button className="save-btn" onClick={handlePaymentSave}>حفظ</button>
                                        <button className="cancel-btn" onClick={handlePaymentCancel}>إلغاء</button>
                                    </td>
                                </tr>
                            ) : (
                                <tr key={payment._id} className={payment.paid ? 'paid' : 'unpaid'}>
                                    <td>{formatDate(payment.due?.date)}</td>
                                    <td>{payment.due?.amount ? `${payment.due.amount} ج.م.` : '-'}</td>
                                    <td>{formatDate(payment.paid?.date)}</td>
                                    <td>
                                        {payment.paid?.amount ? `${payment.paid.amount} ج.م.` : '-'}
                                        {payment.paid ? 
                                            <span className="payment-status paid-status">مدفوع</span> : 
                                            <span className="payment-status unpaid-status">غير مدفوع</span>
                                        }
                                    </td>
                                    <td>
                                        <button className="edit-btn" onClick={() => handlePaymentEdit(payment)}>
                                            تعديل
                                        </button>
                                        <button className="delete-btn" onClick={() => setDeletePaymentId(payment._id)}>
                                            حذف
                                        </button>
                                        {!payment.paid && (
                                            <button
                                                className="mark-paid-btn"
                                                onClick={() => handleMarkAsPaid(payment)}
                                                style={{ background: '#4CAF50', color: '#fff', border: 'none', borderRadius: '0.5rem', padding: '0.3rem 0.8rem', cursor: 'pointer', marginLeft: '0.5rem' }}
                                            >
                                                تم الدفع
                                            </button>
                                        )}
                                        {deletePaymentId === payment._id && (
                                            <div className="delete-confirm">
                                                <span>هل أنت متأكد من حذف الدفعة؟</span>
                                                <button className="delete-btn" onClick={() => handlePaymentDelete(payment._id)}>
                                                    نعم
                                                </button>
                                                <button className="cancel-btn" onClick={() => setDeletePaymentId(null)}>
                                                    لا
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            )
                        ))}
                        {addingPayment && (
                            <tr className="payment-edit-row">
                                <td><input name="due.date" value={paymentForm.due.date} onChange={handlePaymentFormChange} type="date" /></td>
                                <td><input name="due.amount" value={paymentForm.due.amount} onChange={handlePaymentFormChange} type="number" /></td>
                                <td><input name="paid.date" value={paymentForm.paid.date} onChange={handlePaymentFormChange} type="date" /></td>
                                <td>
                                    <input name="paid.amount" value={paymentForm.paid.amount} onChange={handlePaymentFormChange} type="number" />
                                    <span className="payment-status-note">* إذا تم تعبئة تاريخ ومبلغ الدفع، سيتم تحديد الحالة كمدفوع</span>
                                </td>
                                <td>
                                    <button className="save-btn" onClick={handleAddPaymentSave}>إضافة</button>
                                    <button className="cancel-btn" onClick={handleAddPaymentCancel}>إلغاء</button>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </section>
        </div>
    );
}