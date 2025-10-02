//- React Ecosystem
import { NavLink, Outlet, } from 'react-router';

//- Assets & Styles
import './Frame.css';
import {
    Loader, Home, ClockAlert, Calendar,
    User,
} from 'lucide-react';

//- Constants
const NAV = [
    {
        path: 'dashboard',
        label: 'الرئيسية',
        icon: Home,
    },
    {
        path: 'payments',
        label: 'المدفوعات',
        icon: ClockAlert,
    },
    {
        path: 'month',
        label: 'الشهر الحالي',
        icon: Calendar,
    },
];



function Header() {
    return (
        <header className="main-header">
            <h1 className="header-title">مُرَتّب</h1>

            <nav className="header-navigation">
                {NAV.map((item) => (
                    <NavLink key={item.path} to={item.path} className={({ isActive, isPending }) => `header-link ${isActive ? 'active' : isPending ? 'pending' : ''}`}>
                        {({ isPending }) => <>
                            {isPending ? (
                                <Loader strokeWidth={1.5} className="spinner" />
                            ) : (
                                <item.icon strokeWidth={1.5} />
                            )}
                            {item.label}
                        </>}
                    </NavLink>
                ))}
            </nav>

            <button className="header-link">
                <User strokeWidth={1.5} />
            </button>
        </header>
    );
}

export default function Frame() {
    return (
        <div className="page">
            <div className="sidebar-holder"></div>
            <Header />
            <main>
                <Outlet />
            </main>
        </div>
    );
}
