import { useRef, useEffect, useState } from 'react';

import Property from '@/assets/icons/property.svg';
import Payment from '@/assets/icons/payment.svg';

import './Test.css';

const dictPurpose = {
    residential: "سكني",
    medical: "طبي",
    adminstrative: "إداري",
    commercial: "تجاري",
}

export default function Home() {
    const orders = useRef();

    useState(async () => {
        const res = await axios.get("/orders").data;
    }, []);

    return (<div id="home-page">
        <section id="properties">
            <h2 className="section-title"><img src={Property} />العقارات</h2>
            <div className="properties-grid">
                <div className="property-card">
                    <h6 className="property-class">طبي</h6>

                    <div className="property-header">
                        <a href="https://google.com" className="property-name">مركز IMC</a>
                        
                        <div className="property-stats">
                            <p className="property-contracts">12</p>
                            <p className="property-units">10</p>
                            <p className="property-income col-span-2">35,000<span>شهريًا</span></p>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <section id="orders">
            <h2 className="section-title"><img src={Payment} />المدفوعات</h2>

            <table id="orders-table">
                <thead>
                    <tr>
                        <th>العقار</th>
                        <th>الوحدة</th>
                        <th>المستأجر</th>
                        <th colSpan="2">تاريخ الاستحقاق</th>
                        <th>المبلغ</th>
                        <th>الاجراء</th>
                    </tr>
                </thead>

                <tbody id="due-orders">
                    <tr>
                        <th className="order-section-header" colSpan="7" scope="rowgroup">المدفوعات المستحقة اليوم</th>
                    </tr>
                    <tr>
                        <td>مركز IMC</td>
                        <td>مركز الاشعة</td>
                        <td>معهد السرطان</td>
                        <td>8 - 8 - 2088</td>
                        <td>30,000</td>
                        <td></td>
                    </tr>
                    <tr>
                        <td>مركز IMC</td>
                        <td>مركز الاشعة</td>
                        <td>معهد السرطان</td>
                        <td>8 - 8 - 2088</td>
                        <td>بعد 10 ايام</td>
                        <td>30,000</td>
                        <td></td>
                    </tr>
                </tbody>

                <tbody id="upcoming-orders">
                    <tr>
                        <th className="order-section-header" colSpan="7" scope="rowgroup">المدفوعات القادمة</th>
                    </tr>
                    <tr>
                        <td>مركز IMC</td>
                        <td>مركز الاشعة</td>
                        <td>معهد السرطان</td>
                        <td>8 - 8 - 2088</td>
                        <td>30,000</td>
                        <td></td>
                    </tr>
                    <tr>
                        <td>مركز IMC</td>
                        <td>مركز الاشعة</td>
                        <td>معهد السرطان</td>
                        <td>8 - 8 - 2088</td>
                        <td>30,000</td>
                        <td></td>
                    </tr>
                </tbody>

                <tbody id="overdue-orders">
                    <tr>
                        <th className="order-section-header" colSpan="7" scope="rowgroup">المدفوعات المتأخرة</th>
                    </tr>
                    <tr>
                        <td>مركز IMC</td>
                        <td>مركز الاشعة</td>
                        <td>معهد السرطان</td>
                        <td>8 - 8 - 2088</td>
                        <td>30,000</td>
                        <td></td>
                    </tr>
                    <tr>
                        <td>مركز IMC</td>
                        <td>مركز الاشعة</td>
                        <td>معهد السرطان</td>
                        <td>8 - 8 - 2088</td>
                        <td>30,000</td>
                        <td></td>
                    </tr>
                </tbody>
            </table>
        </section>
    </div>);
}
