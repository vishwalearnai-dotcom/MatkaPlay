"use client";

import { useState, useEffect } from 'react';

export default function Header({ currentMarket, liveDraw }) {
  const [timeStr, setTimeStr] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const options = {
        weekday: 'long',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      };
      setTimeStr(new Date().toLocaleDateString('en-US', options));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const isDrawing = liveDraw && liveDraw.isPartial;
  let statusText = '';
  if (isDrawing) {
    statusText = `${currentMarket} Drawing`;
  } else if (currentMarket === 'Milan Day') {
    statusText = `${currentMarket} Active`;
  } else {
    statusText = `${currentMarket} Live`;
  }

  return (
    <header className="content-header">
      <div className="header-title">
        <h2>{currentMarket} Market Dashboard</h2>
        <p>Advanced statistical models & mathematical prediction engine</p>
      </div>
      <div className="header-actions">
        <div className={`live-status-badge ${isDrawing ? 'drawing' : ''}`}>
          <span className="pulse-dot"></span>
          <span>{statusText}</span>
        </div>
        <div className="date-badge">
          <i className="fa-regular fa-calendar"></i>
          <span>{timeStr}</span>
        </div>
      </div>
    </header>
  );
}
