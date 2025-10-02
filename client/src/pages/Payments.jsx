import React from 'react';
import { CreditCard, Calendar, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import './Payments.css';

const upcomingPayments = [
  {
    id: 'pay-1',
    contract: 'عقد سكني 301',
    client: 'خالد يوسف',
    dueDate: '2025-10-05',
    amount: 7000,
    status: 'due',
  },
  {
    id: 'pay-2',
    contract: 'محل تجاري 12',
    client: 'مؤسسة الندى',
    dueDate: '2025-10-01',
    amount: 12000,
    status: 'overdue',
  },
  {
    id: 'pay-3',
    contract: 'مكتب إداري 22',
    client: 'بيزنس بلس',
    dueDate: '2025-10-18',
    amount: 9000,
    status: 'scheduled',
  },
  {
    id: 'pay-4',
    contract: 'مكتب إداري 22',
    client: 'بيزنس بلس',
    dueDate: '2025-10-18',
    amount: 9000,
    status: 'scheduled',
  },
  {
    id: 'pay-5',
    contract: 'مكتب إداري 22',
    client: 'بيزنس بلس',
    dueDate: '2025-10-18',
    amount: 9000,
    status: 'scheduled',
  },
  {
    id: 'pay-6',
    contract: 'مكتب إداري 22',
    client: 'بيزنس بلس',
    dueDate: '2025-10-18',
    amount: 9000,
    status: 'scheduled',
  },
];

const summary = {
  totalDue: 28000,
  overdue: 12000,
  scheduled: 9000,
};

const statusMap = {
  due: {
    label: 'مستحق قريبًا',
    icon: Clock,
  },
  overdue: {
    label: 'متأخر',
    icon: AlertCircle,
  },
  scheduled: {
    label: 'مجدول',
    icon: Calendar,
  },
};

function formatCurrency(amount) {
  return new Intl.NumberFormat('ar-EG').format(amount);
}

export default function Payments() {
  return (
    <section className="payments-page">
      <header className="page-header">
        <div>
          <h1>المدفوعات</h1>
          <p>متابعة ومعالجة المدفوعات المستحقة لكل عقود الإيجار.</p>
        </div>
      </header>

      <section className="summary-grid">
        <article className="summary-card">
          <div className="summary-icon neutral">
            <CreditCard strokeWidth={1.5} />
          </div>
          <div>
            <h2>{formatCurrency(summary.totalDue)} ج.م</h2>
            <p>إجمالي المستحقات الحالية</p>
          </div>
        </article>
        <article className="summary-card">
          <div className="summary-icon warning">
            <AlertCircle strokeWidth={1.5} />
          </div>
          <div>
            <h2>{formatCurrency(summary.overdue)} ج.م</h2>
            <p>المدفوعات المتأخرة</p>
          </div>
        </article>
        <article className="summary-card">
          <div className="summary-icon info">
            <Clock strokeWidth={1.5} />
          </div>
          <div>
            <h2>{formatCurrency(summary.scheduled)} ج.م</h2>
            <p>مدفوعات مجدولة</p>
          </div>
        </article>
      </section>

      <section className="payments-table">
        <div className="table-header">
          <span>العقد</span>
          <span>المستأجر</span>
          <span>تاريخ الاستحقاق</span>
          <span>القيمة</span>
          <span>الحالة</span>
          <span>إجراءات</span>
        </div>
        <div className="table-body">
          {upcomingPayments.map((payment) => {
            const meta = statusMap[payment.status];
            const StatusIcon = meta.icon;
            const dueDate = new Intl.DateTimeFormat('ar-EG', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            }).format(new Date(payment.dueDate));

            return (
              <div key={payment.id} className={`table-row status-${payment.status}`}>
                <span>{payment.contract}</span>
                <span>{payment.client}</span>
                <span>{dueDate}</span>
                <span>{formatCurrency(payment.amount)} ج.م</span>
                <span className="status-cell">
                  <StatusIcon strokeWidth={1.5} />
                  {meta.label}
                </span>
                <span className="actions">
                  <button type="button" className="text-button">
                    تفاصيل العقد
                  </button>
                  {payment.status !== 'scheduled' && (
                    <button type="button" className="primary-button">
                      تسجيل الدفع
                    </button>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </section>
  );
}
