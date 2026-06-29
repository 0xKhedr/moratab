//- React Ecosystem
import { Link } from 'react-router';

//- TanStack
import { useQuery } from '@tanstack/react-query';

//- Globals
import { server } from '@lib/index.js';

//- Assets & Styles
import './Notifications.css';
import {
  AlertTriangle,
  Calendar,
  FileText,
  Building2,
  Home,
  Loader,
} from 'lucide-react';

//- Constants
const FMT = {
  date: new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }),
};

// Helper function to calculate days remaining
const getDaysRemaining = (endDate) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);
  const diffTime = end - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

// Helper function to get urgency level
const getUrgencyLevel = (daysRemaining) => {
  if (daysRemaining <= 7) return 'critical';
  if (daysRemaining <= 14) return 'warning';
  return 'info';
};

export default function Notifications() {
  const expiringContractsQuery = useQuery({
    queryKey: ['expiring-contracts'],
    queryFn: async () => {
      // Fetch contracts expiring within 30 days
      const response = await server.get('contracts/expiring?days=30');
      const contracts = response.data.data.contracts;

      // Process contracts with additional data
      const processedContracts = contracts.map((contract) => {
        const daysRemaining = getDaysRemaining(contract.end);
        
        return {
          ...contract,
          propertyId: contract.unit?.property?._id,
          propertyName: contract.unit?.property?.name,
          unitId: contract.unit?._id,
          unitName: contract.unit?.name,
          unitPosition: contract.unit?.position,
          daysRemaining,
          urgency: getUrgencyLevel(daysRemaining),
        };
      });

      return processedContracts;
    },
  });

  if (expiringContractsQuery.isLoading) {
    return (
      <div className="notifications-page">
        <div className="notifications-header">
          <h1 className="page-title">الإشعارات</h1>
        </div>
        <div className="notifications-loading">
          <Loader className="spinner" size={48} strokeWidth={1.5} />
          <p>جاري تحميل الإشعارات...</p>
        </div>
      </div>
    );
  }

  if (expiringContractsQuery.isError) {
    return (
      <div className="notifications-page">
        <div className="notifications-header">
          <h1 className="page-title">الإشعارات</h1>
        </div>
        <div className="notifications-error">
          <AlertTriangle size={48} strokeWidth={1.5} />
          <p>حدث خطأ أثناء تحميل الإشعارات</p>
        </div>
      </div>
    );
  }

  const expiringContracts = expiringContractsQuery.data;

  return (
    <div className="notifications-page">
      <div className="notifications-header">
        <h1 className="page-title">الإشعارات</h1>
        {expiringContracts.length > 0 && (
          <div className="notifications-count">
            <AlertTriangle size={20} strokeWidth={1.5} />
            <span>{expiringContracts.length} عقد ينتهي قريباً</span>
          </div>
        )}
      </div>

      <section className="expiring-contracts-section">
        <div className="section-header">
          <div className="section-title">
            <Calendar size={24} strokeWidth={1.5} />
            <h2>العقود القريبة من الانتهاء</h2>
          </div>
          <p className="section-description">
            العقود التي ستنتهي خلال شهر واحد أو أقل
          </p>
        </div>

        {expiringContracts.length === 0 ? (
          <div className="no-notifications">
            <FileText size={64} strokeWidth={1} />
            <h3>لا توجد عقود قريبة من الانتهاء</h3>
            <p>جميع العقود الحالية صالحة لأكثر من شهر</p>
          </div>
        ) : (
          <div className="contracts-list">
            {expiringContracts.map((contract) => (
              <Link
                key={contract._id}
                to={`/properties/${contract.propertyId}/units/${contract.unitId}/contracts/${contract._id}`}
                className={`contract-notification-card ${contract.urgency}`}
              >
                <div className="card-urgency-indicator">
                  <AlertTriangle size={24} strokeWidth={2} />
                </div>

                <div className="card-content">
                  <div className="card-header">
                    <div className="contract-info">
                      <h3 className="contract-client">{contract.client}</h3>
                      <div className="contract-location">
                        <Building2 size={16} strokeWidth={1.5} />
                        <span>{contract.propertyName}</span>
                        <span className="separator">•</span>
                        <Home size={16} strokeWidth={1.5} />
                        <span>{contract.unitName}</span>
                        {!contract.unitName && contract.unitPosition && (
                          <>
                            <span className="separator">•</span>
                            <span className="unit-position">
                              {typeof contract.unitPosition === 'object' 
                                ? `الدور ${contract.unitPosition.floor} - رقم ${contract.unitPosition.number}`
                                : contract.unitPosition}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className={`days-remaining ${contract.urgency}`}>
                      {contract.daysRemaining === 0 ? (
                        <span className="days-label">ينتهي اليوم</span>
                      ) : (
                        <>
                          <span className="days-label">باقي</span>
                          <span className="days-value">{contract.daysRemaining}</span>
                          <span className="days-unit">يوم</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="card-footer">
                    <div className="contract-dates">
                      <div className="date-item">
                        <span className="date-label">تاريخ البداية:</span>
                        <span className="date-value">{FMT.date.format(new Date(contract.start))}</span>
                      </div>
                      <div className="date-item">
                        <span className="date-label">تاريخ النهاية:</span>
                        <span className="date-value">{FMT.date.format(new Date(contract.end))}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
