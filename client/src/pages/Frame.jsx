//- React Ecosystem
import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { 
  Menu, 
  X, 
  Home, 
  Building2, 
  CreditCard, 
  Calendar, 
  BarChart3,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

//- Assets & Styles
import './Frame.css';

export function Sidebar() {
    const [expanded, setExpanded] = useState(false); // Start collapsed by default
    const location = useLocation();

    const navigationItems = [
        {
            path: '/',
            icon: Home,
            label: 'الرئيسية',
            active: location.pathname === '/'
        },
        {
            path: '/properties',
            icon: Building2,
            label: 'العقارات',
            active: location.pathname.startsWith('/properties')
        },
        {
            path: '/payments',
            icon: CreditCard,
            label: 'المدفوعات',
            active: location.pathname.startsWith('/payments')
        },
        {
            path: '/calendar',
            icon: Calendar,
            label: 'التقويم',
            active: location.pathname.startsWith('/calendar')
        },
        {
            path: '/analytics',
            icon: BarChart3,
            label: 'الإحصائيات',
            active: location.pathname.startsWith('/analytics')
        }
    ];

    return (
        <>
            {/* Backdrop overlay */}
            <div 
                className={`sidebar-backdrop ${expanded ? 'visible' : ''}`}
                onClick={() => setExpanded(false)}
            />
            
            <nav className={expanded ? "expanded" : ""}>
            <div className="header">
                <button 
                    onClick={() => setExpanded(current => !current)}
                    className="toggle-btn"
                    title={expanded ? "إغلاق الشريط الجانبي" : "فتح الشريط الجانبي"}
                >
                    {expanded ? (
                        <ChevronRight strokeWidth={1.5} />
                    ) : (
                        <ChevronLeft strokeWidth={1.5} />
                    )}
                </button>
                
                {expanded && (
                    <div className="logo">
                        <Building2 strokeWidth={1.5} className="logo-icon" />
                        <span className="logo-text">مُرتب</span>
                    </div>
                )}
            </div>

            <div className="sections">
                {navigationItems.map((item) => {
                    const IconComponent = item.icon;
                    return (
                        <Link 
                            key={item.path}
                            to={item.path}
                            className={`nav-link ${item.active ? 'active' : ''}`}
                            title={!expanded ? item.label : ''}
                            onClick={() => setExpanded(false)} // Close sidebar on mobile after navigation
                        >
                            <IconComponent strokeWidth={1.5} className="nav-icon" />
                            {expanded && <span className="nav-label">{item.label}</span>}
                        </Link>
                    );
                })}
            </div>

            <div className="footer">
                <div className="user-section">
                    <div className="user-avatar">
                        <Home strokeWidth={1.5} />
                    </div>
                    {expanded && (
                        <div className="user-info">
                            <span className="user-name">المدير</span>
                            <span className="user-role">مدير النظام</span>
                        </div>
                    )}
                </div>
            </div>
        </nav>
        </>
    )
}

export default function Frame() {
    return (
        <>
            <Sidebar />
            <main>
                <Outlet />
            </main>
        </>
    )
}
