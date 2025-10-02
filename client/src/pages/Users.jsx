import React from 'react';
import { Users as UsersIcon, UserPlus, Mail, Phone, Building2 } from 'lucide-react';
import './Users.css';

const teamMembers = [
  {
    id: 'user-1',
    name: 'أحمد السيد',
    role: 'مدير النظام',
    email: 'ahmed@moratab.com',
    phone: '+201234567890',
    properties: 6,
  },
  {
    id: 'user-2',
    name: 'سارة حمدي',
    role: 'مسؤول عقود',
    email: 'sarah@moratab.com',
    phone: '+201023456789',
    properties: 4,
  },
  {
    id: 'user-3',
    name: 'محمود عبد الله',
    role: 'مشرف تحصيل',
    email: 'mahmoud@moratab.com',
    phone: '+201112233445',
    properties: 3,
  },
];

export default function Users() {
  return (
    <section className="users-page">
      <header className="page-header">
        <div>
          <h1>المستخدمون</h1>
          <p>إدارة صلاحيات فريق العمل المرتبط بالعقارات والعقود.</p>
        </div>
        <button type="button" className="primary-action">
          <UserPlus strokeWidth={1.5} />
          إضافة مستخدم
        </button>
      </header>

      <section className="users-list">
        {teamMembers.map((user) => (
          <article key={user.id} className="user-card">
            <div className="card-header">
              <div className="avatar" aria-hidden>
                <UsersIcon strokeWidth={1.5} />
              </div>
              <div>
                <h2>{user.name}</h2>
                <p>{user.role}</p>
              </div>
            </div>
            <dl className="details">
              <div className="detail-item">
                <dt>
                  <Mail strokeWidth={1.5} />
                  البريد الإلكتروني
                </dt>
                <dd>{user.email}</dd>
              </div>
              <div className="detail-item">
                <dt>
                  <Phone strokeWidth={1.5} />
                  رقم الجوال
                </dt>
                <dd>{user.phone}</dd>
              </div>
              <div className="detail-item">
                <dt>
                  <Building2 strokeWidth={1.5} />
                  عدد العقارات
                </dt>
                <dd>{user.properties}</dd>
              </div>
            </dl>
            <div className="card-actions">
              <button type="button" className="text-action">ضبط الصلاحيات</button>
              <button type="button" className="text-action">إرسال إعادة تعيين</button>
            </div>
          </article>
        ))}
      </section>
    </section>
  );
}
