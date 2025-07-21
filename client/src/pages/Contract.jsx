import './Contract.css';
import { useState } from 'react';

const initialContract = {
    client: 'أليس سميث',
    unit: '202',
    start: '2023-01-01',
    length: '12 شهر',
    interval: 'شهري',
    isMonthly: true,
    fee: 1200,
    purpose: 'إيجار سكني',
    status: 'نشط',
    payments: [
        { id: 1, due: { date: '2023-01-01', amount: 1200 }, paid: { date: '2023-01-01', amount: 1200 } },
        { id: 2, due: { date: '2023-02-01', amount: 1200 }, paid: { date: '2023-02-02', amount: 1200 } },
        { id: 3, due: { date: '2023-03-01', amount: 1200 }, paid: { date: '2023-03-05', amount: 1200 } },
        { id: 4, due: { date: '2023-04-01', amount: 1200 }, paid: null },
        { id: 5, due: { date: '2023-05-01', amount: 1200 }, paid: null },
    ],
};

const statusOptions = ['نشط', 'منتهي'];

export default function Contract() {
    const [editMode, setEditMode] = useState(false);
    const [contract, setContract] = useState(initialContract);
    const [editContract, setEditContract] = useState(initialContract);
    const [payments, setPayments] = useState(initialContract.payments);
    const [paymentEditId, setPaymentEditId] = useState(null);
    const [paymentForm, setPaymentForm] = useState({ due: { date: '', amount: '' }, paid: { date: '', amount: '' } });
    const [addingPayment, setAddingPayment] = useState(false);
    const [deletePaymentId, setDeletePaymentId] = useState(null);

    // Handlers for contract info
    const handleEditChange = (e) => {
        const { name, value, type, checked } = e.target;
        if (name === 'isMonthly') {
            setEditContract((prev) => ({ ...prev, isMonthly: checked }));
        } else {
            setEditContract((prev) => ({ ...prev, [name]: value }));
        }
    };
    const handleSave = () => {
        setContract({ ...editContract, payments });
        setEditMode(false);
    };
    const handleCancel = () => {
        setEditContract(contract);
        setEditMode(false);
    };

    // Handlers for payments CRUD
    const handlePaymentEdit = (payment) => {
        setPaymentEditId(payment.id);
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
        setPayments((prev) =>
            prev.map((p) => (p.id === paymentEditId ? { ...paymentForm, id: paymentEditId } : p))
        );
        setPaymentEditId(null);
        setPaymentForm({ due: { date: '', amount: '' }, paid: { date: '', amount: '' } });
    };
    const handlePaymentCancel = () => {
        setPaymentEditId(null);
        setPaymentForm({ due: { date: '', amount: '' }, paid: { date: '', amount: '' } });
    };
    const handlePaymentDelete = (id) => {
        setPayments((prev) => prev.filter((p) => p.id !== id));
        setDeletePaymentId(null);
    };
    const handleAddPayment = () => {
        setAddingPayment(true);
        setPaymentForm({ due: { date: '', amount: '' }, paid: { date: '', amount: '' } });
    };
    const handleAddPaymentSave = () => {
        const newId = Math.max(0, ...payments.map((p) => p.id)) + 1;
        setPayments((prev) => [...prev, { ...paymentForm, id: newId }]);
        setAddingPayment(false);
        setPaymentForm({ due: { date: '', amount: '' }, paid: { date: '', amount: '' } });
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
                            paymentEditId === payment.id ? (
                                <tr key={payment.id} className="payment-edit-row">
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
                                <tr key={payment.id} className={payment.paid ? 'paid' : 'unpaid'}>
                                    <td>{payment.due.date}</td>
                                    <td>{payment.due.amount} ر.س</td>
                                    <td>{payment.paid ? payment.paid.date : '-'}</td>
                                    <td>{payment.paid ? `${payment.paid.amount} ر.س` : '-'}</td>
                                    <td>
                                        <button className="edit-btn" onClick={() => handlePaymentEdit(payment)}>تعديل</button>
                                        <button className="delete-btn" onClick={() => setDeletePaymentId(payment.id)}>حذف</button>
                                        {deletePaymentId === payment.id && (
                                            <div className="delete-confirm">
                                                <span>هل أنت متأكد من حذف الدفعة؟</span>
                                                <button className="delete-btn" onClick={() => handlePaymentDelete(payment.id)}>نعم</button>
                                                <button className="cancel-btn" onClick={() => setDeletePaymentId(null)}>لا</button>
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