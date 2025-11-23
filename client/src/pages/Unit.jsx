//- React Ecosystem
import { useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router';

//- TanStack Query
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

//- Chart.js
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

//- PDF Generation
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

//- Globals
import {
    server,
    canPerformActions,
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
    TrendingUp,
    TrendingDown,
    Receipt,
    BarChart3,
    ArrowUpRight,
    ArrowDownRight,
    PieChart,
    Download,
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
    const addTransactionModalRef = useRef();
    const userCanAct = canPerformActions();
    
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

    const initialTransactionForm = {
        date: new Date().toISOString().split('T')[0],
        type: 'credit',
        amount: '',
        method: '',
        memo: ''
    };
    
    // State declarations
    const [activeTab, setActiveTab] = useState('contracts'); // contracts, transactions, statistics
    const [activeStatTab, setActiveStatTab] = useState('business-growth'); // business-growth, profit-loss, net-margin, top-customers, year-comparison
    const [contractForm, setContractForm] = useState(initialContractForm);
    const [transactionForm, setTransactionForm] = useState(initialTransactionForm);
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

    // Fetch transactions data
    const { data: transactionsData, isLoading: isLoadingTransactions } = useQuery({
        queryKey: ['transactions', unitId],
        queryFn: async () => {
            const response = await server.get(`transactions/unit/${unitId}`);
            return response.data.data.transactions;
        },
        enabled: !!unitId && activeTab === 'transactions',
    });

    // Fetch statistics data
    const { data: statisticsData, isLoading: isLoadingStatistics } = useQuery({
        queryKey: ['statistics', unitId],
        queryFn: async () => {
            const response = await server.get(`statistics/unit/${unitId}`);
            return response.data.data;
        },
        enabled: !!unitId && activeTab === 'statistics',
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

    // Add transaction mutation
    const addTransactionMutation = useMutation({
        mutationFn: async (transactionData) => {
            await server.post('transactions', {
                ...transactionData,
                unitId: unitId,
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['transactions', unitId] });
            queryClient.invalidateQueries({ queryKey: ['statistics', unitId] });
            addTransactionModalRef.current?.close();
            setTransactionForm(initialTransactionForm);
        },
        onError: (error) => {
            console.error('Error adding transaction:', error);
        },
    });

    // Delete transaction mutation
    const deleteTransactionMutation = useMutation({
        mutationFn: async (transactionId) => {
            await server.delete(`transactions/${transactionId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['transactions', unitId] });
            queryClient.invalidateQueries({ queryKey: ['statistics', unitId] });
        },
        onError: (error) => {
            console.error('Error deleting transaction:', error);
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

    const handleTransactionFormChange = (e) => {
        const { name, value } = e.target;
        setTransactionForm(prev => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleAddTransaction = (e) => {
        e.preventDefault();
        addTransactionMutation.mutate({
            ...transactionForm,
            amount: Number(transactionForm.amount),
        });
    };

    const handleDeleteTransaction = (transactionId) => {
        if (window.confirm('هل أنت متأكد من حذف هذه المعاملة؟')) {
            deleteTransactionMutation.mutate(transactionId);
        }
    };

    // Generate PDF Invoice for unpaid payments this month
    const generateInvoicePDF = async () => {
        try {
            // Get current month's start and end dates
            const now = new Date();
            const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
            const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

            // Fetch all payments
            const response = await server.get(`payments`);
            const allPayments = response.data?.data?.payments || [];

            if (allPayments.length === 0) {
                alert('لا توجد دفعات في النظام');
                return;
            }

            // Get contract IDs for this unit
            const unitContractIds = contracts.map(c => c._id);

            // Filter unpaid payments for this month for this unit
            const unpaidPayments = allPayments.filter(payment => {
                const dueDate = new Date(payment.due?.date);
                const isThisMonth = dueDate >= monthStart && dueDate <= monthEnd;
                const isUnpaid = !payment.actual;
                const paymentContractId = typeof payment.contract === 'string' 
                    ? payment.contract 
                    : payment.contract?._id;
                const belongsToUnit = unitContractIds.includes(paymentContractId);
                return isThisMonth && isUnpaid && belongsToUnit;
            });

            if (unpaidPayments.length === 0) {
                alert('لا توجد دفعات غير مدفوعة لهذا الشهر');
                return;
            }

            // Prepare data for invoices - generate one invoice per payment
            const unitName = unit?.name || `وحدة ${unit?.position?.number || unitId}`;
            const todayEn = new Date().toLocaleDateString('en-GB');
            const currentDate = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
            
            // Build invoice receipts for each payment
            const invoiceReceipts = unpaidPayments.map(payment => {
                const paymentContractId = typeof payment.contract === 'string' 
                    ? payment.contract 
                    : payment.contract?._id;
                const contract = contracts.find(c => c._id === paymentContractId);
                
                const clientName = contract?.client || 'غير محدد';
                const dueAmount = payment.due?.amount || 0;
                const extrasAmount = payment.extras?.reduce((sum, extra) => sum + (extra.amount || 0), 0) || 0;
                const totalAmount = dueAmount + extrasAmount;
                const interval = contract?.interval || 1;
                const startMonth = new Date(payment.due.date).getMonth() + 1; // 1-12
                
                // Generate month numbers based on interval
                const monthNumbers = [];
                for (let i = 0; i < interval; i++) {
                    const month = ((startMonth - 1 + i) % 12) + 1;
                    monthNumbers.push(month);
                }
                const monthsDisplay = monthNumbers.join('، ');
                
                return { clientName, totalAmount, interval, monthsDisplay };
            });
            
            // Generate HTML invoice preview
            const printWindow = window.open('', '_blank');
            
            const htmlContent = `
                <!DOCTYPE html>
                <html lang="ar" dir="rtl">
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>إيصالات إستلام نقدية</title>
                    <style>
                        :root {
                            --paper-color: #e6eac0;
                            --ink-color: #1a2e40;
                            --pen-color: #2b45a3;
                        }

                        body {
                            display: flex;
                            flex-direction: column;
                            align-items: center;
                            margin: 0;
                            padding: 0;
                        }

                        .receipt-container {
                            width: 700px;
                            background-color: var(--paper-color);
                            padding: 30px;
                            margin-bottom: 0;
                            page-break-after: avoid;
                        }
                        
                        .cut-line {
                            width: 700px;
                            border-top: 2px dashed #666;
                            margin: 0;
                            padding: 10px 0;
                            text-align: center;
                            font-size: 0.8rem;
                            color: #666;
                            page-break-after: always;
                        }
                        
                        .receipt-title {
                            text-align: center;
                            margin: 0 0 20px 0;
                        }
                        
                        .header-row {
                            display: flex;
                            justify-content: space-between;
                            margin-bottom: 15px;
                            width: 100%;
                        }
                        
                        .data-combo {
                            display: flex;
                        }
                        
                        .data-label {
                            font-weight: bold;
                        }
                        
                        .data-field {
                            min-width: 100px;
                            flex: 1;
                            display: inline-block;
                            text-align: center;
                            border-bottom: 1px dotted;
                        }
                        
                        .shadow-field {
                            flex: 1;
                            text-align: center;
                            background: #b2b598;
                        }

                        .row {
                            display: flex;
                            margin-bottom: 18px;
                        }

                        .money-box {
                            display: flex;
                            align-items: last baseline;
                            margin-bottom: 1rem;
                        }

                        .money-col {
                            min-width: 80px;
                            display: flex;
                            flex-direction: column;
                            text-align: center;
                            padding: 0 3px;
                        }
                        
                        .money-header {
                            font-size: 0.85rem;
                            font-weight: bold;
                        }

                        .money-value {
                            font-size: 1.4rem;
                            background: #b2b598;
                        }

                        .signature-section {
                            margin-top: 30px;
                            display: flex;
                            justify-content: space-between;
                            padding: 0 40px;
                        }

                        .sig-block {
                            width: 150px;
                            display: flex;
                            flex-direction: column;
                            gap: 20px;
                            text-align: center;
                        }

                        .action-buttons {
                            text-align: center;
                            margin: 2rem 0;
                            position: sticky;
                            top: 0;
                            background: white;
                            padding: 1rem;
                            z-index: 100;
                        }
                        
                        .btn {
                            padding: 0.75rem 2rem;
                            border: none;
                            border-radius: 6px;
                            font-size: 1rem;
                            cursor: pointer;
                            margin: 0 0.5rem;
                        }
                        
                        .btn-print {
                            background: #2563eb;
                            color: white;
                        }
                        
                        .btn-close {
                            background: #64748b;
                            color: white;
                        }
                        
                        @media print {
                            .action-buttons {
                                display: none;
                            }
                            .cut-line {
                                border-top: 2px dashed #999;
                            }
                        }
                    </style>
                </head>
                <body>

                <div class="action-buttons">
                    <button class="btn btn-print" onclick="window.print()">
                        طباعة / حفظ كـ PDF
                    </button>
                    <button class="btn btn-close" onclick="window.close()">
                        إغلاق
                    </button>
                </div>

                ${invoiceReceipts.map((receipt, index) => `
                    <div class="receipt-container">
                        <h1 class="receipt-title">إيصال إستلام نقدية</h1>
                        
                        <div class="header-row">
                            <div class="data-combo">
                                <span class="data-label">رقم :</span>
                                <span class="data-field">407</span>
                                <span class="data-label">:.No</span>
                            </div>
                            
                            <div class="data-combo">
                                <span class="data-label">تحريرا في :</span>
                                <span class="data-field">${todayEn}</span>
                                <span class="data-label">: To</span>
                            </div>
                        </div>

                        <div class="money-box">
                            <span class="data-label">مبلغ و قدره :</span>
                            
                            <div class="money-col" style="min-width: 40px;">
                                <span class="money-header">قرش</span>
                                <span class="money-value">-</span>
                            </div>
                            
                            <div class="money-col">
                                <span class="money-header">جنيــــــــه</span>
                                <span class="money-value">${FMT.money.format(receipt.totalAmount)}</span>
                            </div>
                        </div>
                                
                        <div class="row">
                            <span class="data-label">إستلمنا من السيد :</span>
                            <span class="data-field">${receipt.clientName}</span>
                            <span class="data-label">:.Reçu de Mr</span>
                        </div>

                        <div class="row">
                            <span class="data-label">مبلغ وقدره :</span>
                            <span class="shadow-field">${FMT.money.format(receipt.totalAmount)} جنيه مصري</span>
                            <span class="data-label">:La Somme de</span>
                        </div>

                        <div class="row">
                            <span class="data-label">وذلك :</span>
                            <span class="data-field">ايجار ${unitName} عدد ${receipt.interval} شهور ${receipt.monthsDisplay}</span>
                            <span class="data-label">:En reglement de</span>
                        </div>

                        <div class="row">
                            <span class="data-field"></span>
                        </div>

                        <div class="signature-section">
                            <div class="sig-block">
                                <span class="data-label">الامضاء</span>
                                <span class="data-field"></span>
                            </div>
                            
                            <div class="sig-block">
                                <span class="data-label">Signature</span>
                                <span class="data-field"></span>
                            </div>
                        </div>
                    </div>
                    
                    ${index < invoiceReceipts.length - 1 ? '<div class="cut-line">✂ قص هنا / Cut here ✂</div>' : ''}
                `).join('')}

                </body>
                </html>
            `;            printWindow.document.write(htmlContent);
            printWindow.document.close();

        } catch (error) {
            console.error('Error generating invoice:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack
            });
            alert(`خطأ في إنشاء الفاتورة: ${error.message || 'الرجاء المحاولة مرة أخرى'}`);
        }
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
                
                {userCanAct && (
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
                )}
            </div>

            {/* Tab Navigation */}
            <div className="unit-tabs">
                <button 
                    className={`tab-button ${activeTab === 'contracts' ? 'active' : ''}`}
                    onClick={() => setActiveTab('contracts')}
                >
                    <FileText size={20} />
                    العقود
                </button>
                <button 
                    className={`tab-button ${activeTab === 'transactions' ? 'active' : ''}`}
                    onClick={() => setActiveTab('transactions')}
                >
                    <Receipt size={20} />
                    المعاملات
                </button>
                <button 
                    className={`tab-button ${activeTab === 'statistics' ? 'active' : ''}`}
                    onClick={() => setActiveTab('statistics')}
                >
                    <BarChart3 size={20} />
                    الإحصائيات
                </button>
            </div>

            {/* Contracts Tab */}
            {activeTab === 'contracts' && (
                <div className="contracts-section">
                    <div className="section-header">
                        <div className="section-header-content">
                            <FileText className="section-icon" size={28} strokeWidth={1} />
                            <div>
                                <h2 className="section-title">العقود</h2>
                                <p className="section-subtitle">ادر عقود الوحدة</p>
                            </div>
                        </div>
                        
                        {userCanAct && (
                            <div className="section-actions">
                                <button className="action-btn secondary" onClick={generateInvoicePDF}>
                                    <Download size={18} strokeWidth={2} />
                                    فاتورة الدفعات المستحقة
                                </button>
                                <button className="action-btn primary" onClick={() => { 
                                    setContractForm(initialContractForm);
                                    addContractModalRef.current?.showModal();
                                }}>
                                    <Plus size={18} strokeWidth={2} />
                                    إضافة عقد
                                </button>
                            </div>
                        )}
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
            )}

            {/* Transactions Tab */}
            {activeTab === 'transactions' && (
                <div className="transactions-section">
                    <div className="section-header">
                        <div className="section-header-content">
                            <Receipt className="section-icon" size={28} strokeWidth={1} />
                            <div>
                                <h2 className="section-title">المعاملات المالية</h2>
                                <p className="section-subtitle">سجل المعاملات المدينة والدائنة</p>
                            </div>
                        </div>
                        
                        {userCanAct && (
                            <button className="action-btn primary" onClick={() => { 
                                setTransactionForm(initialTransactionForm);
                                addTransactionModalRef.current?.showModal();
                            }}>
                                <Plus size={18} strokeWidth={2} />
                                إضافة معاملة
                            </button>
                        )}
                    </div>

                    {isLoadingTransactions ? (
                        <div className="loading-state">
                            <p>جاري تحميل المعاملات...</p>
                        </div>
                    ) : transactionsData && transactionsData.length > 0 ? (
                        <div className="transactions-list">
                            {transactionsData.map((transaction) => (
                                <div key={transaction._id} className={`transaction-card ${transaction.type}`}>
                                    <div className="transaction-header">
                                        <div className="transaction-type-badge">
                                            {transaction.type === 'debit' ? (
                                                <>
                                                    <ArrowUpRight size={16} />
                                                    <span>مدين</span>
                                                </>
                                            ) : (
                                                <>
                                                    <ArrowDownRight size={16} />
                                                    <span>دائن</span>
                                                </>
                                            )}
                                        </div>
                                        <div className="transaction-date">
                                            <Calendar size={16} />
                                            {FMT.date.format(new Date(transaction.date))}
                                        </div>
                                    </div>
                                    
                                    <div className="transaction-amount">
                                        {FMT.money.format(transaction.amount)}
                                        <span className="currency-eg">
                                            <span className="currency-line">جنيه</span>
                                            <span className="currency-line">مصري</span>
                                        </span>
                                    </div>

                                    {transaction.method && (
                                        <div className="transaction-method">
                                            <DollarSign size={14} />
                                            <span>{transaction.method}</span>
                                        </div>
                                    )}

                                    {transaction.memo && (
                                        <div className="transaction-memo">{transaction.memo}</div>
                                    )}

                                    {userCanAct && (
                                        <button 
                                            className="transaction-delete"
                                            onClick={() => handleDeleteTransaction(transaction._id)}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="empty-state">
                            <Receipt className="empty-icon" size={48} strokeWidth={1} />
                            <h3>لا توجد معاملات</h3>
                            <p>لم يتم تسجيل أي معاملات مالية لهذه الوحدة حتى الآن.</p>
                        </div>
                    )}
                </div>
            )}

            {/* Statistics Tab */}
            {activeTab === 'statistics' && (
                <div className="statistics-section">
                    <div className="section-header">
                        <div className="section-header-content">
                            <BarChart3 className="section-icon" size={28} strokeWidth={1} />
                            <div>
                                <h2 className="section-title">الإحصائيات المالية</h2>
                                <p className="section-subtitle">تحليل أداء الوحدة</p>
                            </div>
                        </div>
                    </div>

                    {isLoadingStatistics ? (
                        <div className="loading-state">
                            <p>جاري تحميل الإحصائيات...</p>
                        </div>
                    ) : statisticsData ? (
                        <>
                            {/* Statistics Sub-tabs */}
                            <div className="stat-subtabs">
                                <button 
                                    className={`stat-subtab ${activeStatTab === 'business-growth' ? 'active' : ''}`}
                                    onClick={() => setActiveStatTab('business-growth')}
                                >
                                    <TrendingUp size={18} />
                                    نمو الأعمال
                                </button>
                                <button 
                                    className={`stat-subtab ${activeStatTab === 'profit-loss' ? 'active' : ''}`}
                                    onClick={() => setActiveStatTab('profit-loss')}
                                >
                                    <DollarSign size={18} />
                                    الأرباح والخسائر
                                </button>
                                <button 
                                    className={`stat-subtab ${activeStatTab === 'net-margin' ? 'active' : ''}`}
                                    onClick={() => setActiveStatTab('net-margin')}
                                >
                                    <BarChart3 size={18} />
                                    هامش الربح
                                </button>
                                <button 
                                    className={`stat-subtab ${activeStatTab === 'top-customers' ? 'active' : ''}`}
                                    onClick={() => setActiveStatTab('top-customers')}
                                >
                                    <User size={18} />
                                    أفضل العملاء
                                </button>
                                <button 
                                    className={`stat-subtab ${activeStatTab === 'year-comparison' ? 'active' : ''}`}
                                    onClick={() => setActiveStatTab('year-comparison')}
                                >
                                    <Calendar size={18} />
                                    مقارنة سنوية
                                </button>
                            </div>

                            {/* Business Growth Chart */}
                            {activeStatTab === 'business-growth' && (
                                <div className="stat-content">
                                    <div className="stat-summary">
                                        <div className="stat-value-large">
                                            {statisticsData.businessGrowth.value}%
                                        </div>
                                        <div className="stat-label-large">نمو الأعمال (مقارنة بالسنة السابقة)</div>
                                    </div>
                                    <div className="chart-container">
                                        <Bar
                                            data={{
                                                labels: ['السنة السابقة', 'السنة الحالية'],
                                                datasets: [{
                                                    label: 'الدخل (ج.م)',
                                                    data: [
                                                        statisticsData.businessGrowth.previousIncome,
                                                        statisticsData.businessGrowth.currentIncome
                                                    ],
                                                    backgroundColor: [
                                                        'rgba(100, 116, 139, 0.7)',
                                                        'rgba(59, 130, 246, 0.7)',
                                                    ],
                                                    borderColor: [
                                                        'rgb(100, 116, 139)',
                                                        'rgb(59, 130, 246)',
                                                    ],
                                                    borderWidth: 2,
                                                }]
                                            }}
                                            options={{
                                                responsive: true,
                                                maintainAspectRatio: false,
                                                plugins: {
                                                    legend: {
                                                        display: false,
                                                    },
                                                    tooltip: {
                                                        callbacks: {
                                                            label: (context) => `${FMT.money.format(context.raw)} ج.م`
                                                        }
                                                    }
                                                },
                                                scales: {
                                                    y: {
                                                        beginAtZero: true,
                                                        ticks: {
                                                            callback: (value) => FMT.money.format(value)
                                                        }
                                                    }
                                                }
                                            }}
                                        />
                                    </div>
                                    <div className="stat-details-grid">
                                        <div className="stat-detail-card">
                                            <div className="stat-detail-label">الدخل الحالي</div>
                                            <div className="stat-detail-value">{FMT.money.format(statisticsData.businessGrowth.currentIncome)} ج.م</div>
                                        </div>
                                        <div className="stat-detail-card">
                                            <div className="stat-detail-label">الدخل السابق</div>
                                            <div className="stat-detail-value">{FMT.money.format(statisticsData.businessGrowth.previousIncome)} ج.م</div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Profit & Loss Chart */}
                            {activeStatTab === 'profit-loss' && (
                                <div className="stat-content">
                                    <div className="stat-summary">
                                        <div className={`stat-value-large ${statisticsData.profitAndLoss.current.profit >= 0 ? 'profit' : 'loss'}`}>
                                            {FMT.money.format(statisticsData.profitAndLoss.current.profit)} ج.م
                                        </div>
                                        <div className="stat-label-large">الربح الصافي (السنة الحالية)</div>
                                    </div>
                                    <div className="chart-container">
                                        <Bar
                                            data={{
                                                labels: ['السنة الحالية', 'السنة السابقة'],
                                                datasets: [
                                                    {
                                                        label: 'الدخل',
                                                        data: [
                                                            statisticsData.profitAndLoss.current.income,
                                                            statisticsData.profitAndLoss.previous.income
                                                        ],
                                                        backgroundColor: 'rgba(16, 185, 129, 0.7)',
                                                        borderColor: 'rgb(16, 185, 129)',
                                                        borderWidth: 2,
                                                    },
                                                    {
                                                        label: 'المصروفات',
                                                        data: [
                                                            statisticsData.profitAndLoss.current.expenses,
                                                            statisticsData.profitAndLoss.previous.expenses
                                                        ],
                                                        backgroundColor: 'rgba(239, 68, 68, 0.7)',
                                                        borderColor: 'rgb(239, 68, 68)',
                                                        borderWidth: 2,
                                                    },
                                                    {
                                                        label: 'الربح',
                                                        data: [
                                                            statisticsData.profitAndLoss.current.profit,
                                                            statisticsData.profitAndLoss.previous.profit
                                                        ],
                                                        backgroundColor: 'rgba(59, 130, 246, 0.7)',
                                                        borderColor: 'rgb(59, 130, 246)',
                                                        borderWidth: 2,
                                                    }
                                                ]
                                            }}
                                            options={{
                                                responsive: true,
                                                maintainAspectRatio: false,
                                                plugins: {
                                                    tooltip: {
                                                        callbacks: {
                                                            label: (context) => `${context.dataset.label}: ${FMT.money.format(context.raw)} ج.م`
                                                        }
                                                    }
                                                },
                                                scales: {
                                                    y: {
                                                        beginAtZero: true,
                                                        ticks: {
                                                            callback: (value) => FMT.money.format(value)
                                                        }
                                                    }
                                                }
                                            }}
                                        />
                                    </div>
                                    <div className="stat-details-grid">
                                        <div className="stat-detail-card income">
                                            <div className="stat-detail-label">الدخل</div>
                                            <div className="stat-detail-value">{FMT.money.format(statisticsData.profitAndLoss.current.income)} ج.م</div>
                                        </div>
                                        <div className="stat-detail-card expense">
                                            <div className="stat-detail-label">المصروفات</div>
                                            <div className="stat-detail-value">{FMT.money.format(statisticsData.profitAndLoss.current.expenses)} ج.م</div>
                                        </div>
                                        <div className="stat-detail-card profit">
                                            <div className="stat-detail-label">الربح الصافي</div>
                                            <div className="stat-detail-value">{FMT.money.format(statisticsData.profitAndLoss.current.profit)} ج.م</div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Net Profit Margin Chart */}
                            {activeStatTab === 'net-margin' && (
                                <div className="stat-content">
                                    <div className="stat-summary">
                                        <div className="stat-value-large">
                                            {statisticsData.netProfitMargin.current}%
                                        </div>
                                        <div className="stat-label-large">هامش الربح الصافي (السنة الحالية)</div>
                                    </div>
                                    <div className="chart-container">
                                        <Line
                                            data={{
                                                labels: ['السنة السابقة', 'السنة الحالية'],
                                                datasets: [{
                                                    label: 'هامش الربح الصافي (%)',
                                                    data: [
                                                        parseFloat(statisticsData.netProfitMargin.previous),
                                                        parseFloat(statisticsData.netProfitMargin.current)
                                                    ],
                                                    backgroundColor: 'rgba(59, 130, 246, 0.2)',
                                                    borderColor: 'rgb(59, 130, 246)',
                                                    borderWidth: 3,
                                                    fill: true,
                                                    tension: 0.4,
                                                    pointRadius: 6,
                                                    pointHoverRadius: 8,
                                                }]
                                            }}
                                            options={{
                                                responsive: true,
                                                maintainAspectRatio: false,
                                                plugins: {
                                                    legend: {
                                                        display: false,
                                                    },
                                                    tooltip: {
                                                        callbacks: {
                                                            label: (context) => `${context.raw}%`
                                                        }
                                                    }
                                                },
                                                scales: {
                                                    y: {
                                                        beginAtZero: true,
                                                        ticks: {
                                                            callback: (value) => `${value}%`
                                                        }
                                                    }
                                                }
                                            }}
                                        />
                                    </div>
                                    <div className="stat-details-grid">
                                        <div className="stat-detail-card">
                                            <div className="stat-detail-label">السنة الحالية</div>
                                            <div className="stat-detail-value">{statisticsData.netProfitMargin.current}%</div>
                                        </div>
                                        <div className="stat-detail-card">
                                            <div className="stat-detail-label">السنة السابقة</div>
                                            <div className="stat-detail-value">{statisticsData.netProfitMargin.previous}%</div>
                                        </div>
                                        <div className={`stat-detail-card ${parseFloat(statisticsData.netProfitMargin.change) >= 0 ? 'positive' : 'negative'}`}>
                                            <div className="stat-detail-label">التغيير</div>
                                            <div className="stat-detail-value">
                                                {parseFloat(statisticsData.netProfitMargin.change) >= 0 ? '+' : ''}{statisticsData.netProfitMargin.change}%
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Top Customers Chart */}
                            {activeStatTab === 'top-customers' && (
                                <div className="stat-content">
                                    <div className="stat-summary">
                                        <div className="stat-label-large">أفضل العملاء حسب المبيعات</div>
                                    </div>
                                    {statisticsData.topCustomers.length > 0 ? (
                                        <>
                                            <div className="chart-container">
                                                <Bar
                                                    data={{
                                                        labels: statisticsData.topCustomers.map(c => c.client),
                                                        datasets: [{
                                                            label: 'إجمالي المبيعات (ج.م)',
                                                            data: statisticsData.topCustomers.map(c => c.totalSales),
                                                            backgroundColor: 'rgba(59, 130, 246, 0.7)',
                                                            borderColor: 'rgb(59, 130, 246)',
                                                            borderWidth: 2,
                                                        }]
                                                    }}
                                                    options={{
                                                        responsive: true,
                                                        maintainAspectRatio: false,
                                                        indexAxis: 'y',
                                                        plugins: {
                                                            legend: {
                                                                display: false,
                                                            },
                                                            tooltip: {
                                                                callbacks: {
                                                                    label: (context) => `${FMT.money.format(context.raw)} ج.م`
                                                                }
                                                            }
                                                        },
                                                        scales: {
                                                            x: {
                                                                beginAtZero: true,
                                                                ticks: {
                                                                    callback: (value) => FMT.money.format(value)
                                                                }
                                                            }
                                                        }
                                                    }}
                                                />
                                            </div>
                                            <div className="customers-list">
                                                {statisticsData.topCustomers.map((customer, index) => (
                                                    <div key={index} className="customer-item">
                                                        <span className="customer-rank">{index + 1}</span>
                                                        <span className="customer-name">{customer.client}</span>
                                                        <span className="customer-sales">
                                                            {FMT.money.format(customer.totalSales)} ج.م
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    ) : (
                                        <p className="no-data">لا توجد بيانات</p>
                                    )}
                                </div>
                            )}

                            {/* Year Comparison Chart */}
                            {activeStatTab === 'year-comparison' && (
                                <div className="stat-content">
                                    <div className="stat-summary">
                                        <div className={`stat-value-large ${parseFloat(statisticsData.yearComparison.incomeChange) >= 0 ? 'profit' : 'loss'}`}>
                                            {parseFloat(statisticsData.yearComparison.incomeChange) >= 0 ? '+' : ''}{statisticsData.yearComparison.incomeChange}%
                                        </div>
                                        <div className="stat-label-large">التغيير في الدخل مقارنة بالعام الماضي</div>
                                    </div>
                                    <div className="chart-container">
                                        <Bar
                                            data={{
                                                labels: [
                                                    statisticsData.yearComparison.previousYear.year.toString(),
                                                    statisticsData.yearComparison.currentYear.year.toString()
                                                ],
                                                datasets: [
                                                    {
                                                        label: 'الدخل',
                                                        data: [
                                                            statisticsData.yearComparison.previousYear.income,
                                                            statisticsData.yearComparison.currentYear.income
                                                        ],
                                                        backgroundColor: 'rgba(16, 185, 129, 0.7)',
                                                        borderColor: 'rgb(16, 185, 129)',
                                                        borderWidth: 2,
                                                    },
                                                    {
                                                        label: 'المصروفات',
                                                        data: [
                                                            statisticsData.yearComparison.previousYear.expenses,
                                                            statisticsData.yearComparison.currentYear.expenses
                                                        ],
                                                        backgroundColor: 'rgba(239, 68, 68, 0.7)',
                                                        borderColor: 'rgb(239, 68, 68)',
                                                        borderWidth: 2,
                                                    },
                                                    {
                                                        label: 'الربح',
                                                        data: [
                                                            statisticsData.yearComparison.previousYear.profit,
                                                            statisticsData.yearComparison.currentYear.profit
                                                        ],
                                                        backgroundColor: 'rgba(59, 130, 246, 0.7)',
                                                        borderColor: 'rgb(59, 130, 246)',
                                                        borderWidth: 2,
                                                    }
                                                ]
                                            }}
                                            options={{
                                                responsive: true,
                                                maintainAspectRatio: false,
                                                plugins: {
                                                    tooltip: {
                                                        callbacks: {
                                                            label: (context) => `${context.dataset.label}: ${FMT.money.format(context.raw)} ج.م`
                                                        }
                                                    }
                                                },
                                                scales: {
                                                    y: {
                                                        beginAtZero: true,
                                                        ticks: {
                                                            callback: (value) => FMT.money.format(value)
                                                        }
                                                    }
                                                }
                                            }}
                                        />
                                    </div>
                                    <div className="year-comparison-details">
                                        <div className="year-detail-card current">
                                            <h4>{statisticsData.yearComparison.currentYear.year}</h4>
                                            <div className="year-detail-stats">
                                                <div className="year-detail-item">
                                                    <span className="label">الدخل:</span>
                                                    <span className="value">{FMT.money.format(statisticsData.yearComparison.currentYear.income)} ج.م</span>
                                                </div>
                                                <div className="year-detail-item">
                                                    <span className="label">المصروفات:</span>
                                                    <span className="value">{FMT.money.format(statisticsData.yearComparison.currentYear.expenses)} ج.م</span>
                                                </div>
                                                <div className="year-detail-item">
                                                    <span className="label">الربح:</span>
                                                    <span className="value">{FMT.money.format(statisticsData.yearComparison.currentYear.profit)} ج.م</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="year-detail-card previous">
                                            <h4>{statisticsData.yearComparison.previousYear.year}</h4>
                                            <div className="year-detail-stats">
                                                <div className="year-detail-item">
                                                    <span className="label">الدخل:</span>
                                                    <span className="value">{FMT.money.format(statisticsData.yearComparison.previousYear.income)} ج.م</span>
                                                </div>
                                                <div className="year-detail-item">
                                                    <span className="label">المصروفات:</span>
                                                    <span className="value">{FMT.money.format(statisticsData.yearComparison.previousYear.expenses)} ج.م</span>
                                                </div>
                                                <div className="year-detail-item">
                                                    <span className="label">الربح:</span>
                                                    <span className="value">{FMT.money.format(statisticsData.yearComparison.previousYear.profit)} ج.م</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="empty-state">
                            <BarChart3 className="empty-icon" size={48} strokeWidth={1} />
                            <h3>لا توجد إحصائيات</h3>
                            <p>لا توجد بيانات كافية لعرض الإحصائيات.</p>
                        </div>
                    )}
                </div>
            )}

            {/* Add Transaction Modal */}
            <dialog ref={addTransactionModalRef} className="modal add-transaction-modal">
                <h3 className="modal-title">إضافة معاملة مالية</h3>
                
                <form className="modal-form" onSubmit={handleAddTransaction}>
                    <div className="form-row">
                        <label htmlFor="transaction-date">التاريخ</label>
                        <input 
                            required 
                            id="transaction-date" 
                            type="date" 
                            name="date" 
                            className="form-input"
                            value={transactionForm.date}
                            onChange={handleTransactionFormChange}
                        />
                    </div>

                    <div className="form-row">
                        <label htmlFor="transaction-type">النوع</label>
                        <select 
                            required
                            id="transaction-type" 
                            name="type" 
                            className="form-select"
                            value={transactionForm.type}
                            onChange={handleTransactionFormChange}
                        >
                            <option value="credit">دائن (مصروفات)</option>
                            <option value="debit">مدين (دخل)</option>
                        </select>
                    </div>

                    <div className="form-row">
                        <label htmlFor="transaction-amount">المبلغ</label>
                        <input 
                            required 
                            id="transaction-amount" 
                            type="number" 
                            name="amount" 
                            className="form-input"
                            placeholder="1000"
                            min="0"
                            step="0.01"
                            value={transactionForm.amount}
                            onChange={handleTransactionFormChange}
                        />
                    </div>

                    <div className="form-row">
                        <label htmlFor="transaction-method">طريقة الدفع</label>
                        <input 
                            id="transaction-method" 
                            type="text" 
                            name="method" 
                            className="form-input"
                            placeholder="نقدي، بنك، تحويل..."
                            value={transactionForm.method}
                            onChange={handleTransactionFormChange}
                        />
                    </div>

                    <div className="form-row">
                        <label htmlFor="transaction-memo">ملاحظات</label>
                        <textarea 
                            id="transaction-memo" 
                            name="memo" 
                            className="form-textarea"
                            placeholder="ملاحظات إضافية..."
                            rows="3"
                            value={transactionForm.memo}
                            onChange={handleTransactionFormChange}
                        />
                    </div>

                    <div className="modal-actions">
                        <button type="button" className="btn-secondary" onClick={() => { 
                            addTransactionModalRef.current?.close();
                            setTransactionForm(initialTransactionForm);
                        }}>إلغاء</button>
                        <button type="submit" className="btn-primary">إضافة المعاملة</button>
                    </div>
                </form>
            </dialog>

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
