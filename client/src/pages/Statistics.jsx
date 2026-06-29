//- React Ecosystem
import React, { useRef } from 'react';

//- TanStack
import { useQuery } from '@tanstack/react-query';

//- Globals
import { server } from '@lib/index.js';

//- Assets & Styles
import './Statistics.css';
import { BarChart3, TrendingDown, DollarSign, Clock, Building2 } from 'lucide-react';

//- Constants
const FMT = {
  money: new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }),
};

export function ARAgingReport() {
  const arAgingQuery = useQuery({
    queryKey: ['statistics', 'ar-aging'],
    queryFn: async () => {
      const response = await server.get('payments/ar-aging');
      return response.data.data.arAging;
    },
  });

  if (arAgingQuery.isLoading) {
    return (
      <section className="statistics-section">
        <div className="section-header">
          <h2 className="section-title">
            <BarChart3 size={24} strokeWidth={2} />
            تقرير أعمار الذمم المدينة حسب العميل
          </h2>
        </div>
        <div className="loading-message">جاري التحميل...</div>
      </section>
    );
  }

  if (arAgingQuery.isError) {
    return (
      <section className="statistics-section">
        <div className="section-header">
          <h2 className="section-title">
            <BarChart3 size={24} strokeWidth={2} />
            تقرير أعمار الذمم المدينة حسب العميل
          </h2>
        </div>
        <div className="error-message">خطأ في تحميل البيانات</div>
      </section>
    );
  }

  const arAging = arAgingQuery.data || [];
  
  // Group by property (exclude undefined/null properties)
  const groupedByProperty = arAging.reduce((acc, unit) => {
    // Skip if property name is null, undefined, or empty
    if (!unit.propertyName) {
      return acc;
    }
    
    const propName = unit.propertyName;
    if (!acc[propName]) {
      acc[propName] = [];
    }
    acc[propName].push(unit);
    return acc;
  }, {});

  // Calculate totals
  const totals = arAging.reduce((acc, unit) => ({
    days1_30: acc.days1_30 + unit.days1_30,
    days31_60: acc.days31_60 + unit.days31_60,
    days61_90: acc.days61_90 + unit.days61_90,
    days90Plus: acc.days90Plus + unit.days90Plus,
  }), {
    days1_30: 0,
    days31_60: 0,
    days61_90: 0,
    days90Plus: 0,
  });

  // Calculate grand total
  const grandTotal = totals.days1_30 + totals.days31_60 + totals.days61_90 + totals.days90Plus;

  return (
    <section className="statistics-section">
      <div className="section-header">
        <h2 className="section-title">
          <BarChart3 size={24} strokeWidth={2} />
          تقرير أعمار الذمم المدينة حسب الوحدة
        </h2>
      </div>

      {arAging.length === 0 ? (
        <div className="empty-state">
          <DollarSign size={48} strokeWidth={1.5} />
          <p>لا توجد مستحقات معلقة</p>
        </div>
      ) : (
        <>
          {/* A/R Aging Table */}
          <div className="ar-aging-table-container">
            <table className="ar-aging-table">
              <thead>
                <tr>
                  <th>العقار / الوحدة / العميل</th>
                  <th>1-30 يوم</th>
                  <th>31-60 يوم</th>
                  <th>61-90 يوم</th>
                  <th>أكثر من 90 يوم</th>
                  <th>الإجمالي</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(groupedByProperty).map(([propertyName, units]) => (
                  <React.Fragment key={`prop-${propertyName}`}>
                    <tr className="property-group-header">
                      <td colSpan="6" className="property-name">
                        <Building2 size={16} strokeWidth={1.5} />
                        {propertyName}
                      </td>
                    </tr>
                    {units.map((unit, index) => (
                      <tr key={`${propertyName}-${index}`} className="unit-row">
                        <td className="unit-info">
                          <span className="unit-label">{unit.unitName || `وحدة ${unit.unitNumber || 'غير محدد'}`}</span>
                          <span className="client-label"> - {unit.clientName || 'غير محدد'}</span>
                        </td>
                        <td className="amount">
                          {unit.days1_30 > 0 ? (
                            <>
                              {FMT.money.format(unit.days1_30)}
                              <span className="currency-eg">
                                <span className="currency-line">جنيه</span>
                                <span className="currency-line">مصري</span>
                              </span>
                            </>
                          ) : '-'}
                        </td>
                        <td className="amount">
                          {unit.days31_60 > 0 ? (
                            <>
                              {FMT.money.format(unit.days31_60)}
                              <span className="currency-eg">
                                <span className="currency-line">جنيه</span>
                                <span className="currency-line">مصري</span>
                              </span>
                            </>
                          ) : '-'}
                        </td>
                        <td className="amount">
                          {unit.days61_90 > 0 ? (
                            <>
                              {FMT.money.format(unit.days61_90)}
                              <span className="currency-eg">
                                <span className="currency-line">جنيه</span>
                                <span className="currency-line">مصري</span>
                              </span>
                            </>
                          ) : '-'}
                        </td>
                        <td className="amount">
                          {unit.days90Plus > 0 ? (
                            <>
                              {FMT.money.format(unit.days90Plus)}
                              <span className="currency-eg">
                                <span className="currency-line">جنيه</span>
                                <span className="currency-line">مصري</span>
                              </span>
                            </>
                          ) : '-'}
                        </td>
                        <td className="amount total-column">
                          {(() => {
                            const unitTotal = unit.days1_30 + unit.days31_60 + unit.days61_90 + unit.days90Plus;
                            return unitTotal > 0 ? (
                              <>
                                <strong>{FMT.money.format(unitTotal)}</strong>
                                <span className="currency-eg">
                                  <span className="currency-line">جنيه</span>
                                  <span className="currency-line">مصري</span>
                                </span>
                              </>
                            ) : '-';
                          })()}
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
                {/* Totals Row */}
                <tr className="totals-row">
                  <td><strong>الإجمالي</strong></td>
                  <td className="amount">
                    <strong>
                      {totals.days1_30 > 0 ? (
                        <>
                          {FMT.money.format(totals.days1_30)}
                          <span className="currency-eg">
                            <span className="currency-line">جنيه</span>
                            <span className="currency-line">مصري</span>
                          </span>
                        </>
                      ) : '-'}
                    </strong>
                  </td>
                  <td className="amount">
                    <strong>
                      {totals.days31_60 > 0 ? (
                        <>
                          {FMT.money.format(totals.days31_60)}
                          <span className="currency-eg">
                            <span className="currency-line">جنيه</span>
                            <span className="currency-line">مصري</span>
                          </span>
                        </>
                      ) : '-'}
                    </strong>
                  </td>
                  <td className="amount">
                    <strong>
                      {totals.days61_90 > 0 ? (
                        <>
                          {FMT.money.format(totals.days61_90)}
                          <span className="currency-eg">
                            <span className="currency-line">جنيه</span>
                            <span className="currency-line">مصري</span>
                          </span>
                        </>
                      ) : '-'}
                    </strong>
                  </td>
                  <td className="amount">
                    <strong>
                      {totals.days90Plus > 0 ? (
                        <>
                          {FMT.money.format(totals.days90Plus)}
                          <span className="currency-eg">
                            <span className="currency-line">جنيه</span>
                            <span className="currency-line">مصري</span>
                          </span>
                        </>
                      ) : '-'}
                    </strong>
                  </td>
                  <td className="amount total-column">
                    <strong>
                      {grandTotal > 0 ? (
                        <>
                          {FMT.money.format(grandTotal)}
                          <span className="currency-eg">
                            <span className="currency-line">جنيه</span>
                            <span className="currency-line">مصري</span>
                          </span>
                        </>
                      ) : '-'}
                    </strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

export default function Statistics() {
  return (
    <div className="statistics-page">
      <ARAgingReport />
    </div>
  );
}
