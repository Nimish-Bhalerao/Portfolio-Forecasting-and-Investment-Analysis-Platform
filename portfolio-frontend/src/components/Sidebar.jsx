import React, { useEffect, useState, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BriefcaseBusiness,
  Layers,
  History,
  Rocket,
  CandlestickChart,
  X,
  Wifi,
  WifiOff,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import api from '../services/api';

const Sidebar = ({
  mobileOpen,
  desktopCompact,
  onCloseMobile,
  onToggleCompact,
}) => {
  const [backendOnline, setBackendOnline] = useState(null);
  const touchStartX = useRef(null);

  useEffect(() => {
    let mounted = true;
    const checkStatus = async () => {
      try {
        await api.get('/portfolios', { timeout: 4000 });
        if (mounted) setBackendOnline(true);
      } catch {
        if (mounted) setBackendOnline(false);
      }
    };
    checkStatus();
    const timer = setInterval(checkStatus, 30000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  const navLinks = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Portfolios', path: '/portfolios', icon: BriefcaseBusiness },
    { name: 'All Holdings', path: '/holdings', icon: Layers },
    { name: 'Historical Returns', path: '/historical-performance', icon: History },
    { name: 'Future Forecasting', path: '/forecasting', icon: Rocket },
    { name: 'Stock Analysis', path: '/stock-analysis', icon: CandlestickChart },
  ];

  // Swipe left on touch devices to slide drawer closed
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    if (deltaX < -55) {
      if (window.innerWidth <= 1024) {
        onCloseMobile();
      } else if (!desktopCompact) {
        onToggleCompact();
      }
    }
    touchStartX.current = null;
  };

  const sidebarClasses = [
    'sidebar',
    mobileOpen ? 'open' : '',
    desktopCompact ? 'compact' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const statusText =
    backendOnline === null
      ? 'Checking API...'
      : backendOnline
      ? 'Spring Boot Online'
      : 'Backend Offline (:8080)';

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} />}

      <aside
        className={sidebarClasses}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-brand-icon" title="NimiForecast">
              <CandlestickChart size={20} strokeWidth={2.2} />
            </div>
            <div className="sidebar-brand-text">
              <h1 className="sidebar-brand-title">NimiForecast</h1>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Portfolio Intelligence
              </span>
            </div>
          </div>

          <div className="sidebar-controls">
            {/* Desktop slide toggle between full width & icon rail */}
            <button
              type="button"
              className="sidebar-control-btn desktop-only-btn"
              onClick={onToggleCompact}
              title={desktopCompact ? 'Expand menu' : 'Collapse menu'}
              aria-label={desktopCompact ? 'Expand menu' : 'Collapse menu'}
            >
              {desktopCompact ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
            </button>

            {/* Mobile close button */}
            <button
              type="button"
              className="sidebar-close-btn"
              onClick={onCloseMobile}
              aria-label="Close navigation"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Workspace</div>
          {navLinks.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.path}
                to={link.path}
                onClick={onCloseMobile}
                title={link.name}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                end={link.path === '/'}
              >
                <Icon size={18} strokeWidth={2} className="nav-item-icon" />
                <span className="nav-item-label">{link.name}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div
            className="api-status-badge"
            title={statusText}
            style={{
              color:
                backendOnline === false
                  ? 'var(--danger)'
                  : backendOnline === true
                  ? 'var(--success)'
                  : 'var(--text-muted)',
              backgroundColor:
                backendOnline === false
                  ? 'var(--danger-bg)'
                  : backendOnline === true
                  ? 'var(--success-bg)'
                  : 'var(--bg-subtle)',
            }}
          >
            {backendOnline === false ? (
              <WifiOff size={15} style={{ flexShrink: 0 }} />
            ) : (
              <Wifi size={15} style={{ flexShrink: 0 }} />
            )}
            <span className="api-status-text">{statusText}</span>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
