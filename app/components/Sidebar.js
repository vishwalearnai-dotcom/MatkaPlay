"use client";

import { MARKETS } from '../utils/data';

export default function Sidebar({
  currentMarket,
  onMarketChange,
  activeSection,
  onSectionChange,
  isSyncing,
  onSync,
  onReset
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <i className="fa-solid fa-dice-d20 logo-icon"></i>
        <div class="logo-text">
          <h1>MatkaPlay</h1>
          <span>PREDICTOR PRO</span>
        </div>
      </div>
      
      <nav className="sidebar-menu">
        <div className="menu-label">Active Market</div>
        <div className="market-selector-buttons">
          <button
            className={`market-btn ${currentMarket === MARKETS.KALYAN ? 'active' : ''}`}
            onClick={() => onMarketChange(MARKETS.KALYAN)}
          >
            <i className="fa-solid fa-chart-line"></i> Kalyan
          </button>
          <button
            className={`market-btn ${currentMarket === MARKETS.MAIN_BAZAR ? 'active' : ''}`}
            onClick={() => onMarketChange(MARKETS.MAIN_BAZAR)}
          >
            <i className="fa-solid fa-bolt"></i> Main Bazar
          </button>
          <button
            className={`market-btn ${currentMarket === MARKETS.MILAN_DAY ? 'active' : ''}`}
            onClick={() => onMarketChange(MARKETS.MILAN_DAY)}
          >
            <i className="fa-solid fa-sun"></i> Milan Day
          </button>
          <button
            className={`market-btn ${currentMarket === MARKETS.MAHADEVI ? 'active' : ''}`}
            onClick={() => onMarketChange(MARKETS.MAHADEVI)}
          >
            <i className="fa-solid fa-gem"></i> Mahadevi
          </button>
        </div>

        <div className="menu-label">Navigation</div>
        <ul className="nav-links">
          <li
            className={activeSection === 'dashboard' ? 'active' : ''}
            onClick={() => onSectionChange('dashboard')}
          >
            <i className="fa-solid fa-gauge"></i> Dashboard
          </li>
          <li
            className={activeSection === 'backtester' ? 'active' : ''}
            onClick={() => onSectionChange('backtester')}
          >
            <i className="fa-solid fa-flask"></i> Backtest Engine
          </li>
          <li
            className={activeSection === 'data-manager' ? 'active' : ''}
            onClick={() => onSectionChange('data-manager')}
          >
            <i className="fa-solid fa-database"></i> History Manager
          </li>
        </ul>
      </nav>

      <div className="sidebar-footer">
        <button
          onClick={onSync}
          disabled={isSyncing}
          className="primary-btn btn-sm w-100"
          style={{ marginBottom: '8px' }}
        >
          <i className={`fa-solid fa-rotate sync-icon ${isSyncing ? 'spinning' : ''}`}></i>{' '}
          {isSyncing ? 'Syncing...' : 'Sync Live Results'}
        </button>
        <button
          onClick={onReset}
          className="secondary-btn btn-sm w-100"
        >
          <i className="fa-solid fa-rotate-left"></i> Reset Seed Data
        </button>
        <div className="version-tag">v1.2.0 (Stable)</div>
      </div>
    </aside>
  );
}
