"use client";

export default function FrequencyChart({ frequencies, activeTab, onTabChange }) {
  const width = 450;
  const height = 150;
  const padding = { top: 15, right: 10, bottom: 20, left: 20 };

  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const maxCount = frequencies ? Math.max(...frequencies.map((f) => f.count)) || 1 : 1;

  // Gridlines & Y-Axis Labels
  const ticks = 4;
  const gridlineElements = [];
  for (let i = 0; i <= ticks; i++) {
    const y = padding.top + chartHeight - (chartHeight / ticks) * i;
    const value = Math.round((maxCount / ticks) * i);
    gridlineElements.push(
      <g key={`grid-${i}`}>
        <line
          x1={padding.left}
          y1={y}
          x2={width - padding.right}
          y2={y}
          className="svg-grid-line"
        />
        <text
          x={padding.left - 5}
          y={y + 3}
          fill="var(--text-muted)"
          fontSize="8"
          textAnchor="end"
        >
          {value}
        </text>
      </g>
    );
  }

  // Bars
  const barSpacing = chartWidth / 10;
  const barWidth = barSpacing - 8;

  const barElements = (frequencies || []).map((item, index) => {
    const barHeight = (item.count / maxCount) * chartHeight;
    const x = padding.left + index * barSpacing + 4;
    const y = padding.top + chartHeight - barHeight;

    return (
      <g className="svg-bar-group" key={`bar-${item.digit}`}>
        <rect
          x={x}
          y={y}
          width={barWidth}
          height={barHeight}
          className="svg-bar"
        />
        <text
          x={x + barWidth / 2}
          y={height - 4}
          className="svg-text-label"
        >
          {item.digit}
        </text>
        <text
          x={x + barWidth / 2}
          y={y - 4}
          className="svg-text-val"
        >
          {item.count} ({item.percentage}%)
        </text>
      </g>
    );
  });

  return (
    <div className="panel-card glass-card frequency-chart-card">
      <div className="card-glow"></div>
      <div className="panel-header">
        <h3>
          <i className="fa-solid fa-chart-simple text-secondary"></i> Digit Frequency Chart
        </h3>
        <p>Total distribution of digits 0-9 across Jodi results</p>
      </div>
      <div className="panel-body">
        <div className="chart-selection">
          <button
            className={`chart-tab-btn ${activeTab === 'jodi' ? 'active' : ''}`}
            onClick={() => onTabChange('jodi')}
          >
            Jodi (Total)
          </button>
          <button
            className={`chart-tab-btn ${activeTab === 'open' ? 'active' : ''}`}
            onClick={() => onTabChange('open')}
          >
            Open Only
          </button>
          <button
            className={`chart-tab-btn ${activeTab === 'close' ? 'active' : ''}`}
            onClick={() => onTabChange('close')}
          >
            Close Only
          </button>
        </div>
        <div className="chart-container" id="frequency-svg-container">
          <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
            <defs>
              <linearGradient id="cyan-violet-grad" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.3" />
                <stop offset="100%" stopColor="var(--color-secondary)" stopOpacity="0.95" />
              </linearGradient>
              <linearGradient id="violet-pink-grad" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.6" />
                <stop offset="100%" stopColor="var(--color-danger)" stopOpacity="1" />
              </linearGradient>
            </defs>

            <line
              x1={padding.left}
              y1={padding.top + chartHeight}
              x2={width - padding.right}
              y2={padding.top + chartHeight}
              className="svg-axis-line"
            />
            <line
              x1={padding.left}
              y1={padding.top}
              x2={padding.left}
              y2={padding.top + chartHeight}
              className="svg-axis-line"
            />

            {gridlineElements}
            {barElements}
          </svg>
        </div>
      </div>
    </div>
  );
}
