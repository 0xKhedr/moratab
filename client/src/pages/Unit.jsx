//- React Ecosystem
import { useState, useRef, useEffect } from 'react';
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
import tafqit from '@lib/tafqit';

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
  money: new Intl.NumberFormat('en-US', { maximumFractionDigits: 0, minimumFractionDigits: 0 }),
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
    const [transactionSearch, setTransactionSearch] = useState('');
    const [transactionTypeFilter, setTransactionTypeFilter] = useState('all'); // all, credit, debit
    const [transactionDateFilter, setTransactionDateFilter] = useState('all'); // all, thisMonth, lastMonth, thisYear
    const [editingTransactionId, setEditingTransactionId] = useState(null);
    const [editingTransactionData, setEditingTransactionData] = useState({});
    const [showInvoiceMonthDropdown, setShowInvoiceMonthDropdown] = useState(false);
    const [invoiceMonth, setInvoiceMonth] = useState('thisMonth'); // thisMonth, nextMonth, prevMonth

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

    // Update transaction mutation
    const updateTransactionMutation = useMutation({
        mutationFn: async ({ transactionId, data }) => {
            await server.put(`transactions/${transactionId}`, data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['transactions', unitId] });
            queryClient.invalidateQueries({ queryKey: ['statistics', unitId] });
            setEditingTransactionId(null);
            setEditingTransactionData(null);
        },
        onError: (error) => {
            console.error('Error updating transaction:', error);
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

    const handleEditTransaction = (transaction) => {
        setEditingTransactionId(transaction._id);
        setEditingTransactionData({
            date: new Date(transaction.date).toISOString().split('T')[0],
            type: transaction.type,
            amount: transaction.amount,
            method: transaction.method || '',
            memo: transaction.memo || ''
        });
    };

    const handleSaveTransaction = (transactionId) => {
        updateTransactionMutation.mutate({
            transactionId,
            data: {
                date: editingTransactionData.date,
                type: editingTransactionData.type,
                amount: Number(editingTransactionData.amount),
                method: editingTransactionData.method,
                memo: editingTransactionData.memo
            }
        });
    };

    const handleCancelTransactionEdit = () => {
        setEditingTransactionId(null);
        setEditingTransactionData(null);
    };

    // Generate PDF Invoice for all due payments in selected month
    const generateInvoicePDF = async (selectedMonth = invoiceMonth) => {
        try {
            // Calculate month based on selection
            const now = new Date();
            let targetMonth = now.getMonth();
            let targetYear = now.getFullYear();
            
            if (selectedMonth === 'nextMonth') {
                targetMonth += 1;
                if (targetMonth > 11) {
                    targetMonth = 0;
                    targetYear += 1;
                }
            } else if (selectedMonth === 'prevMonth') {
                targetMonth -= 1;
                if (targetMonth < 0) {
                    targetMonth = 11;
                    targetYear -= 1;
                }
            }
            
            const monthStart = new Date(targetYear, targetMonth, 1);
            const monthEnd = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59);

            // Fetch all payments
            const response = await server.get(`payments`);
            const allPayments = response.data?.data?.payments || [];

            if (allPayments.length === 0) {
                alert('لا توجد دفعات في النظام');
                return;
            }

            // Get contract IDs for this unit
            const unitContractIds = contracts.map(c => c._id);

            // Filter payments due in selected month for this unit (both paid and unpaid)
            const monthPayments = allPayments.filter(payment => {
                const dueDate = new Date(payment.due?.date);
                const isInSelectedMonth = dueDate >= monthStart && dueDate <= monthEnd;
                const paymentContractId = typeof payment.contract === 'string' 
                    ? payment.contract 
                    : payment.contract?._id;
                const belongsToUnit = unitContractIds.includes(paymentContractId);
                return isInSelectedMonth && belongsToUnit;
            });

            if (monthPayments.length === 0) {
                alert('لا توجد دفعات مستحقة لهذا الشهر');
                return;
            }

            // Prepare data for invoices - generate one invoice per payment
            const unitName = unit?.name || `وحدة ${unit?.position?.number || unitId}`;
            const todayEn = new Date().toLocaleDateString('en-GB');
            const currentDate = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
            const monthName = new Date(targetYear, targetMonth, 1).toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' });
            
            // Build invoice receipts for each payment
            const invoiceReceipts = monthPayments.map(payment => {
                const paymentContractId = typeof payment.contract === 'string' 
                    ? payment.contract 
                    : payment.contract?._id;
                const contract = contracts.find(c => c._id === paymentContractId);
                
                let clientName = contract?.client || 'غير محدد';
                // Remove trailing numbers
                clientName = clientName.replace(/\s*\d+\s*$/, '');
                // For medical units: remove any existing doctor prefix and add د/
                if (unit?.purpose === 'medical') {
                    // Remove existing doctor prefixes
                    clientName = clientName.replace(/^(دكتور|دكتوره|د\.|د\/|د |Dr\.|Dr\/|Dr )\s*/i, '');
                    // Add د/ prefix
                    clientName = 'د/ ' + clientName;
                }
                const dueAmount = payment.due?.amount || 0;
                const extrasAmount = payment.extras?.reduce((sum, extra) => sum + (extra.amount || 0), 0) || 0;
                const totalAmount = Math.round(dueAmount + extrasAmount);
                const interval = contract?.interval || 1;
                const startMonth = new Date(payment.due.date).getMonth() + 1; // 1-12
                const dueDate = new Date(payment.due.date).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
                
                // Generate month numbers based on interval
                const monthNumbers = [];
                for (let i = 0; i < interval; i++) {
                    const month = ((startMonth - 1 + i) % 12) + 1;
                    monthNumbers.push(month);
                }
                const monthsDisplay = `(${monthNumbers.join('، ')})`;
                
                return { clientName, totalAmount, interval, monthsDisplay, dueDate };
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

                        * {
                            box-sizing: border-box;
                        }

                        @page {
                            margin: 0;
                        }

                        body {
                            display: flex;
                            flex-wrap: wrap;
                            margin: 0;
                            padding: 0;
                        }

                        .receipt-container {
                            width: 50%;
                            height: 50vh;
                            background-color: var(--paper-color);
                            padding: 15px;
                            margin: 0;
                            border: 1px dashed #666;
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
                        
                        .data-combo .data-field {
                            font-size: 1rem;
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
                            font-size: 1.3rem;
                        }
                        
                        .shadow-field {
                            flex: 1;
                            text-align: center;
                            background: #b2b598;
                            font-size: 1rem;
                            font-weight: 600;
                        }

                        .row {
                            display: flex;
                            margin-bottom: 18px;
                        }
                        
                        .bedaya-row {
                            justify-content: space-between;
                        }
                        
                        .bedaya-row .data-field {
                            flex: 1 1 auto;
                            min-width: 0;
                            font-size: 1.1rem;
                        }
                        
                        .istihkak-row {
                            margin-top: -10px;
                        }
                        
                        .istihkak-row .data-field {
                            text-align: right;
                            
                        }
                        
                        .bedaya-row .rental-info {
                            
                            border-bottom: none;
                        }
                        
                        .bedaya-row .due-date {
                            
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
                            <span class="shadow-field">${tafqit(receipt.totalAmount)} جنيه مصري فقط لا غير</span>
                            <span class="data-label">:La Somme de</span>
                        </div>

                        <div class="row bedaya-row">
                            <span class="data-label">وذلك :</span>
                            <span class="data-field">ايجار ${unitName} عدد ${receipt.interval} شهور ${receipt.monthsDisplay}</span>
                            <span class="data-label">:En reglement de</span>
                        </div>

                        <div class="row bedaya-row istihkak-row">
                            <span class="data-field">استحقاق ${receipt.dueDate}</span>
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
                                <div style={{ position: 'relative', display: 'inline-block' }}>
                                    <button 
                                        className="action-btn secondary"
                                        onClick={() => setShowInvoiceMonthDropdown(!showInvoiceMonthDropdown)}
                                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                                    >
                                        <Download size={18} strokeWidth={2} />
                                        فاتورة الدفعات
                                        <span style={{ fontSize: '10px' }}>▼</span>
                                    </button>
                                    {showInvoiceMonthDropdown && (
                                        <div style={{
                                            position: 'absolute',
                                            top: '100%',
                                            right: 0,
                                            marginTop: '4px',
                                            backgroundColor: 'white',
                                            border: '1px solid #e2e8f0',
                                            borderRadius: '6px',
                                            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                                            zIndex: 1000,
                                            minWidth: '180px'
                                        }}>
                                            <button
                                                onClick={() => {
                                                    generateInvoicePDF('prevMonth');
                                                    setShowInvoiceMonthDropdown(false);
                                                }}
                                                style={{
                                                    width: '100%',
                                                    padding: '12px 16px',
                                                    border: 'none',
                                                    background: 'transparent',
                                                    textAlign: 'right',
                                                    cursor: 'pointer',
                                                    fontSize: '14px',
                                                    color: '#1e293b'
                                                }}
                                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f1f5f9'}
                                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                            >
                                                الشهر الماضي
                                            </button>
                                            <button
                                                onClick={() => {
                                                    generateInvoicePDF('thisMonth');
                                                    setShowInvoiceMonthDropdown(false);
                                                }}
                                                style={{
                                                    width: '100%',
                                                    padding: '12px 16px',
                                                    border: 'none',
                                                    background: 'transparent',
                                                    textAlign: 'right',
                                                    cursor: 'pointer',
                                                    fontSize: '14px',
                                                    color: '#1e293b',
                                                    borderTop: '1px solid #e2e8f0',
                                                    borderBottom: '1px solid #e2e8f0'
                                                }}
                                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f1f5f9'}
                                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                            >
                                                هذا الشهر
                                            </button>
                                            <button
                                                onClick={() => {
                                                    generateInvoicePDF('nextMonth');
                                                    setShowInvoiceMonthDropdown(false);
                                                }}
                                                style={{
                                                    width: '100%',
                                                    padding: '12px 16px',
                                                    border: 'none',
                                                    background: 'transparent',
                                                    textAlign: 'right',
                                                    cursor: 'pointer',
                                                    fontSize: '14px',
                                                    color: '#1e293b'
                                                }}
                                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f1f5f9'}
                                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                            >
                                                الشهر القادم
                                            </button>
                                        </div>
                                    )}
                                </div>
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
            {activeTab === 'transactions' && (() => {
                // Filter transactions based on search and filters
                const filteredTransactions = transactionsData ? transactionsData.filter(transaction => {
                    // Search filter
                    const searchLower = transactionSearch.toLowerCase();
                    const matchesSearch = !transactionSearch || 
                        (transaction.memo && transaction.memo.toLowerCase().includes(searchLower)) ||
                        (transaction.method && transaction.method.toLowerCase().includes(searchLower)) ||
                        transaction.amount.toString().includes(searchLower);
                    
                    // Type filter
                    const matchesType = transactionTypeFilter === 'all' || transaction.type === transactionTypeFilter;
                    
                    // Date filter
                    let matchesDate = true;
                    if (transactionDateFilter !== 'all') {
                        const transDate = new Date(transaction.date);
                        const now = new Date();
                        
                        if (transactionDateFilter === 'thisMonth') {
                            matchesDate = transDate.getMonth() === now.getMonth() && 
                                         transDate.getFullYear() === now.getFullYear();
                        } else if (transactionDateFilter === 'lastMonth') {
                            const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                            matchesDate = transDate.getMonth() === lastMonth.getMonth() && 
                                         transDate.getFullYear() === lastMonth.getFullYear();
                        } else if (transactionDateFilter === 'thisYear') {
                            matchesDate = transDate.getFullYear() === now.getFullYear();
                        }
                    }
                    
                    return matchesSearch && matchesType && matchesDate;
                }) : [];

                return (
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

                        {/* Filters Section */}
                        {transactionsData && transactionsData.length > 0 && (
                            <div style={{
                                display: 'flex',
                                gap: '12px',
                                marginBottom: '24px',
                                padding: '16px',
                                backgroundColor: '#f8fafc',
                                borderRadius: '8px',
                                flexWrap: 'wrap',
                                alignItems: 'center'
                            }}>
                                <input
                                    type="text"
                                    placeholder="بحث في المعاملات..."
                                    value={transactionSearch}
                                    onChange={(e) => setTransactionSearch(e.target.value)}
                                    style={{
                                        flex: '1 1 250px',
                                        padding: '10px 14px',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '6px',
                                        fontSize: '14px',
                                        outline: 'none',
                                        transition: 'border-color 0.2s',
                                    }}
                                    onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                                    onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
                                />
                                
                                <select
                                    value={transactionTypeFilter}
                                    onChange={(e) => setTransactionTypeFilter(e.target.value)}
                                    style={{
                                        padding: '10px 14px',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '6px',
                                        fontSize: '14px',
                                        backgroundColor: 'white',
                                        cursor: 'pointer',
                                        outline: 'none',
                                    }}
                                >
                                    <option value="all">كل الأنواع</option>
                                    <option value="debit">دائن فقط (دخل)</option>
                                    <option value="credit">مدين فقط (مصروف)</option>
                                </select>

                                <select
                                    value={transactionDateFilter}
                                    onChange={(e) => setTransactionDateFilter(e.target.value)}
                                    style={{
                                        padding: '10px 14px',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '6px',
                                        fontSize: '14px',
                                        backgroundColor: 'white',
                                        cursor: 'pointer',
                                        outline: 'none',
                                    }}
                                >
                                    <option value="all">كل الفترات</option>
                                    <option value="thisMonth">هذا الشهر</option>
                                    <option value="lastMonth">الشهر الماضي</option>
                                    <option value="thisYear">هذا العام</option>
                                </select>

                                <div style={{ fontSize: '14px', color: '#64748b', marginRight: 'auto' }}>
                                    {filteredTransactions.length} معاملة
                                </div>
                            </div>
                        )}

                        {isLoadingTransactions ? (
                            <div className="loading-state">
                                <p>جاري تحميل المعاملات...</p>
                            </div>
                        ) : filteredTransactions.length > 0 ? (
                            <div style={{
                                border: '1px solid #e2e8f0',
                                borderRadius: '8px',
                                overflow: 'hidden',
                                backgroundColor: 'white'
                            }}>
                                {/* Table Header */}
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: '140px 100px 1fr 150px 140px 60px',
                                    gap: '12px',
                                    padding: '16px',
                                    backgroundColor: '#f8fafc',
                                    borderBottom: '2px solid #e2e8f0',
                                    fontWeight: '600',
                                    fontSize: '14px',
                                    color: '#475569'
                                }}>
                                    <div>التاريخ</div>
                                    <div>النوع</div>
                                    <div>الملاحظات</div>
                                    <div>الطريقة</div>
                                    <div style={{ textAlign: 'left' }}>المبلغ</div>
                                    <div></div>
                                </div>
                                
                                {/* Table Body */}
                                {filteredTransactions.map((transaction) => {
                                    const isEditing = editingTransactionId === transaction._id;
                                    const editData = isEditing ? editingTransactionData : transaction;
                                    
                                    return (
                                        <div key={transaction._id} style={{
                                            display: 'grid',
                                            gridTemplateColumns: '140px 100px 1fr 150px 140px 60px',
                                            gap: '12px',
                                            padding: '16px',
                                            borderBottom: '1px solid #f1f5f9',
                                            alignItems: 'center',
                                            transition: 'background-color 0.2s',
                                            backgroundColor: isEditing ? '#f0f9ff' : 'transparent'
                                        }}
                                        onMouseEnter={(e) => !isEditing && (e.currentTarget.style.backgroundColor = '#f8fafc')}
                                        onMouseLeave={(e) => !isEditing && (e.currentTarget.style.backgroundColor = 'transparent')}>
                                            {/* Date */}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px' }}>
                                                {isEditing ? (
                                                    <input
                                                        type="date"
                                                        value={editData.date}
                                                        onChange={(e) => setEditingTransactionData({...editData, date: e.target.value})}
                                                        style={{
                                                            width: '100%',
                                                            padding: '4px 6px',
                                                            border: '1px solid #3b82f6',
                                                            borderRadius: '4px',
                                                            fontSize: '13px'
                                                        }}
                                                    />
                                                ) : (
                                                    <>
                                                        <Calendar size={14} color="#64748b" />
                                                        {FMT.date.format(new Date(transaction.date))}
                                                    </>
                                                )}
                                            </div>
                                            
                                            {/* Type */}
                                            <div>
                                                {isEditing ? (
                                                    <select
                                                        value={editData.type}
                                                        onChange={(e) => setEditingTransactionData({...editData, type: e.target.value})}
                                                        style={{
                                                            width: '100%',
                                                            padding: '4px 6px',
                                                            border: '1px solid #3b82f6',
                                                            borderRadius: '4px',
                                                            fontSize: '13px'
                                                        }}
                                                    >
                                                        <option value="debit">دائن</option>
                                                        <option value="credit">مدين</option>
                                                    </select>
                                                ) : (
                                                    <span style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '4px',
                                                        padding: '4px 10px',
                                                        borderRadius: '4px',
                                                        fontSize: '13px',
                                                        fontWeight: '500',
                                                        backgroundColor: transaction.type === 'debit' ? '#dcfce7' : '#fee2e2',
                                                        color: transaction.type === 'debit' ? '#16a34a' : '#dc2626'
                                                    }}>
                                                        {transaction.type === 'debit' ? (
                                                            <>
                                                                <ArrowDownRight size={14} />
                                                                <span>دائن</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <ArrowUpRight size={14} />
                                                                <span>مدين</span>
                                                            </>
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                            
                                            {/* Memo */}
                                            <div style={{ fontSize: '14px', color: '#475569' }}>
                                                {isEditing ? (
                                                    <input
                                                        type="text"
                                                        value={editData.memo}
                                                        onChange={(e) => setEditingTransactionData({...editData, memo: e.target.value})}
                                                        placeholder="الملاحظات"
                                                        style={{
                                                            width: '100%',
                                                            padding: '4px 8px',
                                                            border: '1px solid #3b82f6',
                                                            borderRadius: '4px',
                                                            fontSize: '13px'
                                                        }}
                                                    />
                                                ) : (
                                                    transaction.memo || '-'
                                                )}
                                            </div>
                                            
                                            {/* Method */}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', color: '#64748b' }}>
                                                {isEditing ? (
                                                    <input
                                                        type="text"
                                                        value={editData.method}
                                                        onChange={(e) => setEditingTransactionData({...editData, method: e.target.value})}
                                                        placeholder="الطريقة"
                                                        style={{
                                                            width: '100%',
                                                            padding: '4px 8px',
                                                            border: '1px solid #3b82f6',
                                                            borderRadius: '4px',
                                                            fontSize: '13px'
                                                        }}
                                                    />
                                                ) : transaction.method ? (
                                                    <>
                                                        <DollarSign size={14} />
                                                        {transaction.method}
                                                    </>
                                                ) : '-'}
                                            </div>
                                            
                                            {/* Amount */}
                                            <div style={{ 
                                                textAlign: 'left', 
                                                fontWeight: '600', 
                                                fontSize: '15px',
                                                color: (isEditing ? editData.type : transaction.type) === 'debit' ? '#16a34a' : '#dc2626'
                                            }}>
                                                {isEditing ? (
                                                    <input
                                                        type="number"
                                                        value={editData.amount}
                                                        onChange={(e) => setEditingTransactionData({...editData, amount: parseFloat(e.target.value) || 0})}
                                                        style={{
                                                            width: '100%',
                                                            padding: '4px 8px',
                                                            border: '1px solid #3b82f6',
                                                            borderRadius: '4px',
                                                            fontSize: '13px',
                                                            textAlign: 'left'
                                                        }}
                                                    />
                                                ) : (
                                                    <>
                                                        {FMT.money.format(transaction.amount)}
                                                        <span style={{ fontSize: '11px', fontWeight: '400', marginRight: '4px' }}>ج.م</span>
                                                    </>
                                                )}
                                            </div>
                                            
                                            {/* Actions */}
                                            <div style={{ display: 'flex', justifyContent: 'center', gap: '4px' }}>
                                                {userCanAct && (
                                                    isEditing ? (
                                                        <>
                                                            <button 
                                                                onClick={() => handleSaveTransaction(transaction._id)}
                                                                style={{
                                                                    padding: '6px',
                                                                    border: 'none',
                                                                    background: 'transparent',
                                                                    cursor: 'pointer',
                                                                    color: '#16a34a',
                                                                    borderRadius: '4px',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    transition: 'background-color 0.2s'
                                                                }}
                                                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#dcfce7'}
                                                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                                                title="حفظ"
                                                            >
                                                                <Save size={16} />
                                                            </button>
                                                            <button 
                                                                onClick={handleCancelTransactionEdit}
                                                                style={{
                                                                    padding: '6px',
                                                                    border: 'none',
                                                                    background: 'transparent',
                                                                    cursor: 'pointer',
                                                                    color: '#64748b',
                                                                    borderRadius: '4px',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    transition: 'background-color 0.2s'
                                                                }}
                                                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f1f5f9'}
                                                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                                                title="إلغاء"
                                                            >
                                                                <X size={16} />
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <button 
                                                                onClick={() => handleEditTransaction(transaction)}
                                                                style={{
                                                                    padding: '6px',
                                                                    border: 'none',
                                                                    background: 'transparent',
                                                                    cursor: 'pointer',
                                                                    color: '#3b82f6',
                                                                    borderRadius: '4px',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    transition: 'background-color 0.2s'
                                                                }}
                                                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#dbeafe'}
                                                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                                                title="تعديل المعاملة"
                                                            >
                                                                <Edit2 size={16} />
                                                            </button>
                                                            <button 
                                                                onClick={() => handleDeleteTransaction(transaction._id)}
                                                                style={{
                                                                    padding: '6px',
                                                                    border: 'none',
                                                                    background: 'transparent',
                                                                    cursor: 'pointer',
                                                                    color: '#ef4444',
                                                                    borderRadius: '4px',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    transition: 'background-color 0.2s'
                                                                }}
                                                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#fee2e2'}
                                                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                                                title="حذف المعاملة"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </>
                                                    )
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : transactionsData && transactionsData.length > 0 ? (
                            <div className="empty-state">
                                <Receipt className="empty-icon" size={48} strokeWidth={1} />
                                <h3>لا توجد نتائج</h3>
                                <p>لم يتم العثور على معاملات تطابق البحث والفلاتر المحددة.</p>
                            </div>
                        ) : (
                            <div className="empty-state">
                                <Receipt className="empty-icon" size={48} strokeWidth={1} />
                                <h3>لا توجد معاملات</h3>
                                <p>لم يتم تسجيل أي معاملات مالية لهذه الوحدة حتى الآن.</p>
                            </div>
                        )}
                    </div>
                );
            })()}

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
