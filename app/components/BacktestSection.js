"use client";

import { useState, useEffect } from 'react';
import { runBacktest } from '../utils/formulas';

function RadialProgress({ percentage, label, sub, colorClass }) {
  const radius = 50;
  const circumference = 2 * Math.PI * radius; // 314.159
  const [displayPercent, setDisplayPercent] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = parseFloat(percentage) || 0;
    if (end === 0) {
      setDisplayPercent(0);
      return;
    }
    const duration = 1000;
    const stepTime = 16;
    const steps = duration / stepTime;
    const increment = end / steps;

    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setDisplayPercent(end);
        clearInterval(timer);
      } else {
        setDisplayPercent(Math.round(start));
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [percentage]);

  const offset = circumference - (displayPercent / 100) * circumference;

  return (
    <div className="metric-progress-card">
      <div className="radial-progress-container">
        <svg width="120" height="120" viewBox="0 0 120 120" className="radial-progress-svg">
          <circle cx="60" cy="60" r={radius} className="progress-bg"></circle>
          <circle
            cx="60"
            cy="60"
            r={radius}
            className="progress-bar"
            id={colorClass}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ strokeDashoffset: offset }}
          ></circle>
        </svg>
        <div className="radial-text">{displayPercent}%</div>
      </div>
      <span className="metric-label">{label}</span>
      <span className="metric-sub">{sub}</span>
    </div>
  );
}

export default function BacktestSection({ currentMarket, history, showToast }) {
  const [formula, setFormula] = useState('date_touch');
  const [customFormula, setCustomFormula] = useState('(Open + Close) * 2');
  const [depth, setDepth] = useState('30');
  const [results, setResults] = useState(null);

  // Reset results when market changes
  useEffect(() => {
    setResults(null);
  }, [currentMarket]);

  const handleRunBacktest = () => {
    if (history.length < 10) {
      showToast(
        `Insufficient history (requires at least 10 entries to backtest). Current: ${history.length}`,
        'error'
      );
      return;
    }

    const testDepth = parseInt(depth, 10);
    const testResults = runBacktest(history, formula, customFormula, testDepth);

    if (!testResults) {
      showToast('Error executing backtest. Verify market history.', 'error');
      return;
    }

    setResults(testResults);
    showToast(`Simulation completed over ${testResults.totalTested} draws.`);
  };

  const formulaNameMap = {
    date_touch: 'Date-wise Touch Scheme',
    yesterday_sum: "Yesterday's Open-Close Sum",
    weekly_repeat: 'Weekly Repeat Pattern',
    panel_multiplier: 'Panel Digit Multiplier',
    custom: 'Custom User Formula',
  };

  let interpretationText = '';
  if (results) {
    interpretationText = `Based on simulating ${results.totalTested} draws on historical charts:
• The OTC Touch Digits (${results.touchRate}%) matches indicate how often any of the 4 calculated prediction numbers landed in the daily result.
• Jodi Match (${results.jodiRate}%) represents direct hits of the 2-digit doublets (random probability is 1.0%).`;
  }

  const hasHighTouchRate = results && parseFloat(results.touchRate) > 55;

  return (
    <div className="backtester-grid">
      <div className="panel-card glass-card backtester-controls">
        <div className="card-glow"></div>
        <div className="panel-header">
          <h3>
            <i className="fa-solid fa-flask text-accent"></i> Backtesting Simulator
          </h3>
          <p>Verify the accuracy of a formula against historical data before placing predictions.</p>
        </div>
        <div className="panel-body">
          <div className="form-group">
            <label htmlFor="backtest-formula">
              <i className="fa-solid fa-calculator"></i> Select Formula to Simulate
            </label>
            <select
              id="backtest-formula"
              value={formula}
              onChange={(e) => setFormula(e.target.value)}
            >
              <option value="date_touch">Date-wise Touch Scheme (Date digits + cuts)</option>
              <option value="yesterday_sum">Yesterday's Open-Close Sum (OTC math)</option>
              <option value="weekly_repeat">Weekly Repeat Pattern (Weekday line)</option>
              <option value="panel_multiplier">Panel Digit Multiplier (Advanced panel calc)</option>
              <option value="custom">Custom Formula Builder</option>
            </select>
          </div>

          {formula === 'custom' && (
            <div className="form-group" id="backtest-custom-formula-group">
              <label htmlFor="backtest-custom-input">
                <i className="fa-solid fa-code"></i> Custom Formula Expression
              </label>
              <input
                type="text"
                id="backtest-custom-input"
                value={customFormula}
                onChange={(e) => setCustomFormula(e.target.value)}
                placeholder="e.g. (Open + Close) * 3 % 10"
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="backtest-depth">
              <i className="fa-solid fa-database"></i> Historical Depth (Draws to Test)
            </label>
            <select
              id="backtest-depth"
              value={depth}
              onChange={(e) => setDepth(e.target.value)}
            >
              <option value="15">Last 15 draws</option>
              <option value="30">Last 30 draws</option>
              <option value="50">Last 50 draws</option>
            </select>
          </div>

          <button id="run-backtest-btn" className="primary-btn w-100" onClick={handleRunBacktest}>
            <i className="fa-solid fa-play"></i> Run Simulation
          </button>
        </div>
      </div>

      <div className="panel-card glass-card backtester-results">
        <div className="card-glow"></div>
        <div className="panel-header">
          <h3>
            <i className="fa-solid fa-chart-line text-success"></i> Simulation Results
          </h3>
          <p>Win rate percentage of predictions matching actual results</p>
        </div>
        <div className="panel-body">
          {!results ? (
            <div className="simulation-idle" id="sim-idle-message">
              <i className="fa-solid fa-chart-pie sim-idle-icon"></i>
              <p>Select variables and run the simulation to check mathematical accuracy statistics.</p>
            </div>
          ) : (
            <div className="simulation-active-results" id="sim-active-results">
              <div className="simulation-summary-card">
                <span className="summary-title">Simulation Summary</span>
                <div className="summary-details">
                  <div>
                    <strong>Tested Draws:</strong> <span>{results.totalTested}</span>
                  </div>
                  <div>
                    <strong>Market Analysed:</strong> <span>{currentMarket}</span>
                  </div>
                  <div>
                    <strong>Model:</strong> <span>{formulaNameMap[formula]}</span>
                  </div>
                </div>
              </div>

              <div className="accuracy-metrics-grid">
                <RadialProgress
                  percentage={results.touchRate}
                  label="Touch Digits (OTC) Match"
                  sub="Any touch digit matches open/close"
                  colorClass="progress-touch"
                />
                <RadialProgress
                  percentage={results.singleRate}
                  label="Primary Single Match"
                  sub="Top calculated digit matches open/close"
                  colorClass="progress-single"
                />
                <RadialProgress
                  percentage={results.jodiRate}
                  label="Jodi Match"
                  sub="Predicted Jodi matches drawn Jodi"
                  colorClass="progress-jodi"
                />
                <RadialProgress
                  percentage={results.panaRate}
                  label="Pana (Patti) Match"
                  sub="Predicted Pana matches open/close Pana"
                  colorClass="progress-pana"
                />
              </div>

              <div className="backtest-explanation-box">
                <h5>
                  <i className="fa-solid fa-circle-info"></i> Model Performance Insights
                </h5>
                <p style={{ whiteSpace: 'pre-line' }}>{interpretationText}</p>
                {hasHighTouchRate ? (
                  <span style={{ color: 'var(--color-success)', fontWeight: 600, display: 'block', marginTop: '10px' }}>
                    <i className="fa-solid fa-circle-check"></i> High Touch Rate detected. This model
                    currently demonstrates historical statistical clustering.
                  </span>
                ) : (
                  <span style={{ color: 'var(--color-warning)', fontWeight: 600, display: 'block', marginTop: '10px' }}>
                    <i className="fa-solid fa-triangle-exclamation"></i> Low variance model. Random
                    distributions prevail for this backtest range.
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
