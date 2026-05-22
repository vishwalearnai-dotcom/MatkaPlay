"use client";

export default function StatsStrip({ lastResult, hotCold }) {
  const resultDisplay = lastResult
    ? `${lastResult.openPana}-${lastResult.jodi}-${lastResult.closePana}`
    : '--- - -- - ---';
  
  const resultDateDisplay = lastResult
    ? `Drawn on ${lastResult.date}`
    : 'No data entered';

  return (
    <div className="stats-strip">
      <div className="stat-card glass-card last-result-card">
        <div className="card-glow"></div>
        <div className="stat-icon">
          <i className="fa-solid fa-award"></i>
        </div>
        <div className="stat-info">
          <span className="stat-label">Last Result</span>
          <div className="result-display">{resultDisplay}</div>
          <span className="stat-sublabel">{resultDateDisplay}</span>
        </div>
      </div>

      <div className="stat-card glass-card hot-cold-card">
        <div className="card-glow"></div>
        <div className="stat-icon">
          <i className="fa-solid fa-fire"></i>
        </div>
        <div className="stat-info">
          <span className="stat-label">Hot Digits (Jodi)</span>
          <div className="hot-digits-container">
            {hotCold?.hot?.map((digit) => (
              <div key={`hot-${digit}`} className="digit-pill">
                {digit}
              </div>
            ))}
          </div>
          <span className="stat-sublabel">Most frequent past 60 draws</span>
        </div>
      </div>

      <div className="stat-card glass-card gap-card">
        <div className="card-glow"></div>
        <div className="stat-icon">
          <i className="fa-solid fa-hourglass-half"></i>
        </div>
        <div className="stat-info">
          <span className="stat-label">Cold Digits (Gaps)</span>
          <div className="cold-digits-container">
            {hotCold?.cold?.map((digit) => (
              <div key={`cold-${digit}`} className="digit-pill">
                {digit}
              </div>
            ))}
          </div>
          <span className="stat-sublabel">Dormant digits (longest gaps)</span>
        </div>
      </div>
    </div>
  );
}
