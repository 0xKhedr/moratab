import './Contract.css';
import { useState, useEffect } from 'react';
import { useParams } from 'react-router';
import axios from 'axios';

const statusOptions = ['نشط', 'منتهي'];

export default function Contract() {
    const { contractId } = useParams();
    const [editMode, setEditMode] = useState(false);
    const [contract, setContract] = useState(null);
    const [editContract, setEditContract] = useState(null);
    const [payments, setPayments] = useState([]);
    const [paymentEditId, setPaymentEditId] = useState(null);
    const [paymentForm, setPaymentForm] = useState({ due: { date: '', amount: '' }, paid: { date: '', amount: '' } });
    const [addingPayment, setAddingPayment] = useState(false);
    const [deletePaymentId, setDeletePaymentId] = useState(null);

    useEffect(() => {
        axios.get(`/api/contracts/${contractId}`).then(res => {
            setContract(res.data);
            setEditContract(res.data);
            setPayments(res.data.payments || []);
        });
    }, [contractId]);

    if (!contract) return <div>Loading...</div>;

    // Add a helper to refresh contract data
    const refreshContract = () => {
        axios.get(`/api/contracts/${contractId}`).then(res => {
            setContract(res.data);
            setEditContract(res.data);
            setPayments(res.data.payments || []);
        });
    };

    // Handlers for contract info
    const handleEditChange = (e) => {
        const { name, value, type, checked } = e.target;
        if (name === 'isMonthly') {
            setEditContract((prev) => ({ ...prev, isMonthly: checked }));
        } else {
            setEditContract((prev) => ({ ...prev, [name]: value }));
        }
    };
    // Contract edit/save
    const handleSave = () => {
        axios.put(`/api/contracts/${contractId}`, editContract).then(() => {
            refreshContract();
            setEditMode(false);
        });
    };
    // Contract delete
    const handleDeleteContract = () => {
        if (window.confirm('هل أنت متأكد من حذف العقد؟')) {
            axios.delete(`/api/contracts/${contractId}`).then(() => {
                window.location.href = '/properties';
            });
        }
    };
    const handleCancel = () => {
        setEditContract(contract);
        setEditMode(false);
    };

    // Handlers for payments CRUD
    const handlePaymentEdit = (payment) => {
        setPaymentEditId(payment._id);
        setPaymentForm({
            due: { ...payment.due },
            paid: payment.paid ? { ...payment.paid } : { date: '', amount: '' },
        });
    };
    const handlePaymentFormChange = (e) => {
        const { name, value } = e.target;
        if (name.startsWith('due.')) {
            setPaymentForm((prev) => ({ ...prev, due: { ...prev.due, [name.split('.')[1]]: value } }));
        } else if (name.startsWith('paid.')) {
            setPaymentForm((prev) => ({ ...prev, paid: { ...prev.paid, [name.split('.')[1]]: value } }));
        }
    };
    const handlePaymentSave = () => {
        axios.put(`/api/payments/${paymentEditId}`, paymentForm).then(() => {
            setPaymentEditId(null);
            setPaymentForm({ due: { date: '', amount: '' }, paid: { date: '', amount: '' } });
            refreshContract();
        });
    };
    const handlePaymentCancel = () => {
        setPaymentEditId(null);
        setPaymentForm({ due: { date: '', amount: '' }, paid: { date: '', amount: '' } });
    };
    const handlePaymentDelete = (id) => {
        axios.delete(`/api/payments/${id}`).then(() => {
            setDeletePaymentId(null);
            refreshContract();
        });
    };
    const handleAddPayment = () => {
        setAddingPayment(true);
        setPaymentForm({ due: { date: '', amount: '' }, paid: { date: '', amount: '' } });
    };
    const handleAddPaymentSave = () => {
        axios.post('/api/payments', {
            ...paymentForm,
            contract: contractId
        }).then(() => {
            setAddingPayment(false);
            setPaymentForm({ due: { date: '', amount: '' }, paid: { date: '', amount: '' } });
            refreshContract();
        });
    };
    const handleAddPaymentCancel = () => {
        setAddingPayment(false);
        setPaymentForm({ due: { date: '', amount: '' }, paid: { date: '', amount: '' } });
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
                        name="unit"
                        value={editContract.unit}
                        onChange={handleEditChange}
                        required
                    />
                ) : `عقد للوحدة ${contract.unit}`}</h2>
                <div className="contract-info-grid">
                    <div><strong>العميل:</strong> {editMode ? (
                        <input name="client" value={editContract.client} onChange={handleEditChange} required />
                    ) : contract.client}</div>
                    <div><strong>الوحدة:</strong> {editMode ? (
                        <input name="unit" value={editContract.unit} onChange={handleEditChange} required />
                    ) : contract.unit}</div>
                    <div><strong>البداية:</strong> {editMode ? (
                        <input name="start" value={editContract.start} onChange={handleEditChange} type="date" required />
                    ) : contract.start}</div>
                    <div><strong>المدة:</strong> {editMode ? (
                        <input name="length" value={editContract.length} onChange={handleEditChange} required />
                    ) : contract.length}</div>
                    <div><strong>الفترة:</strong> {editMode ? (
                        <input name="interval" value={editContract.interval} onChange={handleEditChange} required />
                    ) : contract.interval}</div>
                    <div><strong>شهري:</strong> {editMode ? (
                        <input type="checkbox" name="isMonthly" checked={editContract.isMonthly} onChange={handleEditChange} />
                    ) : (contract.isMonthly ? 'نعم' : 'لا')}</div>
                    <div><strong>الرسوم:</strong> {editMode ? (
                        <input name="fee" value={editContract.fee} onChange={handleEditChange} required />
                    ) : `${contract.fee} ر.س`}</div>
                    <div><strong>الغرض:</strong> {editMode ? (
                        <input name="purpose" value={editContract.purpose} onChange={handleEditChange} required />
                    ) : contract.purpose}</div>
                    <div><strong>الحالة:</strong> {editMode ? (
                        <select name="status" value={editContract.status} onChange={handleEditChange}>
                            {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                    ) : <span className={`status-badge ${contract.status}`}>{contract.status}</span>}</div>
                </div>
            </section>
            <section className="payments-section">
                <div className="payments-header">
                    <h3>المدفوعات</h3>
                    <button className="add-payment-btn" onClick={handleAddPayment}>+ إضافة دفعة</button>
                </div>
                <table className="payments-table">
                    <thead>
                        <tr>
                            <th>تاريخ الاستحقاق</th>
                            <th>المبلغ المستحق</th>
                            <th>تاريخ الدفع</th>
                            <th>المبلغ المدفوع</th>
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
                                    <td><input name="paid.amount" value={paymentForm.paid.amount} onChange={handlePaymentFormChange} type="number" /></td>
                                    <td>
                                        <button className="save-btn" onClick={handlePaymentSave}>حفظ</button>
                                        <button className="cancel-btn" onClick={handlePaymentCancel}>إلغاء</button>
                                    </td>
                                </tr>
                            ) : (
                                <tr key={payment._id} className={payment.paid ? 'paid' : 'unpaid'}>
                                    <td>{payment.due?.date}</td>
                                    <td>{payment.due?.amount} ر.س</td>
                                    <td>{payment.paid ? payment.paid.date : '-'}</td>
                                    <td>{payment.paid ? `${payment.paid.amount} ر.س` : '-'}</td>
                                    <td>
                                        <button className="edit-btn" onClick={() => handlePaymentEdit(payment)}>
                                            تعديل
                                        </button>
                                        <button className="delete-btn" onClick={() => setDeletePaymentId(payment._id)}>
                                            حذف
                                        </button>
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
                                <td><input name="paid.amount" value={paymentForm.paid.amount} onChange={handlePaymentFormChange} type="number" /></td>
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