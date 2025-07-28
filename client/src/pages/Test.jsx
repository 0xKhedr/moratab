import './Test.css';

export default function Home() {
    return (<div id="home-page">
        <section id="properties">
            <h2 className="section-title">العقارات</h2>
            <div className="properties-grid">
                <div className="property-card">
                    <h6 className="property-class">طبي</h6>
                    <a href="https://google.com" className="property-name">مركز IMC</a>
                    <div className="property-statistics">
                        <div className="property-stats-grid">
                            <div className="property-stat units">
                                <span className="stat-value">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="#2854C5" style={{marginLeft: 2}}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
                                    12
                                </span>
                                <span className="stat-label">الوحدات</span>
                            </div>
                            <div className="property-stat contracts">
                                <span className="stat-value">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="#A96424" style={{marginLeft: 2}}><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8v2H8z" fill="#fff"/><path d="M8 12h8v2H8z" fill="#fff"/></svg>
                                    7
                                </span>
                                <span className="stat-label">العقود</span>
                            </div>
                            <div className="property-stat income">
                                <span className="stat-value">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="#48752C" style={{marginLeft: 2}}><circle cx="12" cy="12" r="10"/><text x="12" y="16" textAnchor="middle" fontSize="10" fill="#fff">﷼</text></svg>
                                    32K
                                </span>
                                <span className="stat-label">الدخل الشهري</span>
                            </div>
                            <div className="property-stat occupancy">
                                <span className="stat-value">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="#009688" style={{marginLeft: 2}}><circle cx="12" cy="12" r="10" opacity="0.2"/><path d="M12 2a10 10 0 1 1-7.07 2.93l7.07 7.07V2z" fill="#009688"/></svg>
                                    75%
                                </span>
                                <span className="stat-label">نسبة الإشغال</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
        <section id="orders">
            <h2 className="section-title">المدفوعات</h2>
        </section>
    </div>);
}