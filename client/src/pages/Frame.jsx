//- React Ecosystem
import { useState } from 'react';
import { Link, Outlet } from 'react-router';

//- Assets & Styles
import './Frame.css';
import {
    properties,
    payments,
} from '@assets/icons/sidebar/index.js';

export function Sidebar() {
    const [expanded, setExpanded] = useState(false);

    return (
        <nav className={expanded ? "expanded" : "closed"}>
            <div className="header">
                <button onClick={() => { setExpanded((current) => !current); }}>
                    {/* <img src={expanded ? i_panel_close : i_panel_open} /> */}
                    <span>اغلاق</span>
                </button>
            </div>

            <div className="sections">
                <Link>
                    <img src={properties} />
                    <span>العقارات</span>
                </Link>
                <Link>
                    <img src={payments} />
                    <span>المدفوعات</span>
                </Link>
                <Link>
                    <span>الشهر الحالي</span>
                </Link>
                <Link>
                    <span>الاحصائيات</span>
                </Link>
            </div>
        </nav>
    )
}

export default function Frame() {
    return (
        <>
            <Sidebar />
            {/* <Outlet /> */}
        </>
    )
}
