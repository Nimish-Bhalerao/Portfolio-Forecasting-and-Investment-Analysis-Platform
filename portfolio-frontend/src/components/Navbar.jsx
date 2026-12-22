import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CircleUserRound,
  Search,
  LogOut,
  LogIn,
  Sun,
  Moon,
  AlignLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [tickerQuery, setTickerQuery] = useState('');
  const navigate = useNavigate();

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const cleaned = tickerQuery.trim().toUpperCase();
    if (!cleaned) return;
    setTickerQuery('');
    navigate(`/stock-analysis?symbol=${encodeURIComponent(cleaned)}`);
  };

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="sidebar-toggle-btn"
          onClick={onToggleSidebar}
          title="Slide left menu"
          aria-label="Slide left menu"
        >
          <AlignLeft size={18} />
        </button>
        <div className="navbar-title">Investment Analysis & Forecasting</div>
      </div>

      <div className="navbar-actions">
        <form onSubmit={handleQuickSearch} className="navbar-search">
          <Search
            size={15}
            color="var(--text-light)"
            style={{
              position: 'absolute',
              left: '0.8rem',
              top: '50%',
              transform: 'translateY(-50%)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            className="navbar-search-input"
            placeholder="Quick lookup (e.g. AAPL)"
            value={tickerQuery}
            onChange={(e) => setTickerQuery(e.target.value)}
            aria-label="Quick stock ticker lookup"
          />
        </form>

        {/* Dark Mode Toggle Switch */}
        <button
          type="button"
          role="switch"
          aria-checked={isDark}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={toggleTheme}
          className={`theme-switch ${isDark ? 'dark' : ''}`}
        >
          <span className="theme-switch-track-icons" aria-hidden="true">
            <Sun size={12} className="theme-icon-sun" />
            <Moon size={12} className="theme-icon-moon" />
          </span>
          <span className="theme-switch-thumb">
            {isDark ? <Moon size={12} /> : <Sun size={12} />}
          </span>
        </button>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.325rem 0.75rem 0.325rem 0.45rem',
            backgroundColor: 'var(--bg-subtle)',
            borderRadius: '9999px',
            border: '1px solid var(--border-color)',
          }}
        >
          <CircleUserRound size={22} color="var(--primary)" strokeWidth={1.9} />
          <span style={{ fontSize: '0.8125rem', fontWeight: 500 }}>
            {user?.name || 'Guest'}
          </span>
        </div>

        {user ? (
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="btn btn-ghost btn-sm"
            title="Sign Out"
          >
            <LogOut size={16} />
          </button>
        ) : (
          <button
            onClick={() => navigate('/login')}
            className="btn btn-secondary btn-sm"
          >
            <LogIn size={15} />
            Sign In
          </button>
        )}
      </div>
    </header>
  );
};

export default Navbar;
