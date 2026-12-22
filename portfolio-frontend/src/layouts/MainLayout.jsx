import React, { useState, useEffect, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';

const MainLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const [desktopCompact, setDesktopCompact] = useState(() => {
    return localStorage.getItem('sidebarCompact') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('sidebarCompact', String(desktopCompact));
  }, [desktopCompact]);

  // Toggle handler shared with Navbar button (slides drawer on mobile, compact rail on desktop)
  const handleToggleSidebar = useCallback(() => {
    if (window.innerWidth <= 1024) {
      setMobileOpen((prev) => !prev);
    } else {
      setDesktopCompact((prev) => !prev);
    }
  }, []);

  const handleCloseMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  const handleToggleCompact = useCallback(() => {
    setDesktopCompact((prev) => !prev);
  }, []);

  // Support Escape to close mobile drawer
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && mobileOpen) {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <div className={`app-layout ${desktopCompact ? 'sidebar-compact' : ''}`}>
      <Sidebar
        mobileOpen={mobileOpen}
        desktopCompact={desktopCompact}
        onCloseMobile={handleCloseMobile}
        onToggleCompact={handleToggleCompact}
      />
      <div className="main-wrapper">
        <Navbar onToggleSidebar={handleToggleSidebar} />
        <main className="content-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
