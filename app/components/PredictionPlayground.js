"use client";

import { useState, useEffect } from 'react';
import {
  predictDateTouch,
  predictYesterdaySum,
  predictWeeklyRepeat,
  predictPanelMultiplier,
  predictCustomFormula,
  generatePanasForDigit
} from '../utils/formulas';

export default function PredictionPlayground({ history, liveDraw, showToast }) {
  // Setup default dates: predictDate is tomorrow
  const getTomorrowStr = () => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  const [date, setDate] = useState(getTomorrowStr());
  const [formula, setFormula] = useState('date_touch');
  const [customFormula, setCustomFormula] = useState('(Open + Close) * 2');
  const [knownOpen, setKnownOpen] = useState('');
  const [isAutoFilled, setIsAutoFilled] = useState(false);
  const [predictionResults, setPredictionResults] = useState(null);

  // Sync with liveDraw in progress
  useEffect(() => {
    if (liveDraw && liveDraw.isPartial) {
      setDate(liveDraw.date);
      setKnownOpen(liveDraw.openSingle);
      setIsAutoFilled(true);
    } else {
      setIsAutoFilled(false);
      setKnownOpen('');
      setDate(getTomorrowStr());
    }
  }, [liveDraw]);

  // Recalculate predictions whenever history, date, formula, customFormula, or knownOpen changes
  const handleCalculate = () => {
    if (!date) {
      showToast('Please select a target prediction date.', 'error');
      return;
    }

    if (knownOpen && !/^[0-9]$/.test(knownOpen)) {
      showToast('Known Open Single must be a single digit (0-9).', 'error');
      return;
    }

    let prediction = null;
    if (formula === 'date_touch') {
      prediction = predictDateTouch(date);
    } else if (formula === 'yesterday_sum') {
      prediction = predictYesterdaySum(history, date);
    } else if (formula === 'weekly_repeat') {
      prediction = predictWeeklyRepeat(history, date);
    } else if (formula === 'panel_multiplier') {
      prediction = predictPanelMultiplier(history, date);
    } else if (formula === 'custom') {
      if (!customFormula.trim()) {
        showToast('Please enter a custom formula expression.', 'error');
        return;
      }
      prediction = predictCustomFormula(history, date, customFormula);
    }

    if (prediction) {
      setPredictionResults(prediction);
    }
  };

  // Run calculation once on mount or when history/liveDraw loads
  useEffect(() => {
    if (history && history.length > 0) {
      handleCalculate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [history, liveDraw]);

  // Format prediction display items
  let displayTouchDigits = '--';
  let displayTouchDigitsLabel = 'Touch Digits (OTC)';
  let displayTouchDigitsHint = 'Play open & close singles';

  let displayJodis = null;
  let displayJodisLabel = 'Suggested Jodis';
  let displayJodisHint = 'High probability doublets';

  let displayPanas = null;
  let displayPanasLabel = 'Suggested Pana (Patti)';
  let displayPanasHint = '3-digit panels';

  if (predictionResults) {
    const { touchDigits, jodis, panas } = predictionResults;

    if (knownOpen) {
      // Predict close singles using predicted touch digits
      if (touchDigits.length > 0) {
        displayTouchDigits = touchDigits.join(', ');
        displayTouchDigitsLabel = 'Touch Digits (Close)';
        displayTouchDigitsHint = 'Play close singles based on formula';
      }

      // Generate Jodis starting with known open
      if (touchDigits.length > 0) {
        const customJodis = touchDigits.map(d => knownOpen + d);
        displayJodis = customJodis.map(j => <span key={j}>{j}</span>);
        displayJodisLabel = `Suggested Jodis (Open = ${knownOpen})`;
        displayJodisHint = `Doublets starting with known open ${knownOpen}`;
      }

      // Generate Close Panas
      const customPanas = [];
      touchDigits.forEach(d => {
        customPanas.push(...generatePanasForDigit(d).slice(0, 2));
      });
      const filteredPanas = [...new Set(customPanas)].slice(0, 6);
      if (filteredPanas.length > 0) {
        displayPanas = filteredPanas.map(p => <span key={p}>{p}</span>);
        displayPanasLabel = 'Suggested Close Panas';
        displayPanasHint = '3-digit panel predictions for close play';
      }
    } else {
      if (touchDigits.length > 0) {
        displayTouchDigits = touchDigits.join(', ');
      }
      if (jodis.length > 0) {
        displayJodis = jodis.map(j => <span key={j}>{j}</span>);
      }
      if (panas.length > 0) {
        displayPanas = panas.map(p => <span key={p}>{p}</span>);
      }
    }
  }

  return (
    <div className="panel-card glass-card">
      <div className="card-glow"></div>
      <div className="panel-header">
        <h3>
          <i className="fa-solid fa-compass-drafting text-accent"></i> Prediction Playground
        </h3>
        <p>Apply math formulas to generate prediction points</p>
      </div>

      <div className="panel-body">
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="predict-date">
              <i className="fa-regular fa-calendar-days"></i> Target Date
            </label>
            <input
              type="date"
              id="predict-date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="predict-formula">
              <i className="fa-solid fa-calculator"></i> Calculation Formula
            </label>
            <select
              id="predict-formula"
              value={formula}
              onChange={(e) => setFormula(e.target.value)}
            >
              <option value="date_touch">Date-wise Touch Scheme (Date digits + cuts)</option>
              <option value="yesterday_sum">Yesterday's Open-Close Sum (OTC math)</option>
              <option value="weekly_repeat">Weekly Repeat Pattern (Weekday line)</option>
              <option value="panel_multiplier">Panel Digit Multiplier (Advanced panel calc)</option>
              <option value="custom">Custom Formula Builder (Create your own)</option>
            </select>
          </div>
        </div>

        {formula === 'custom' && (
          <div className="form-group" id="custom-formula-group">
            <label htmlFor="custom-formula-input">
              <i className="fa-solid fa-code"></i> Formula Expression
            </label>
            <input
              type="text"
              id="custom-formula-input"
              value={customFormula}
              onChange={(e) => setCustomFormula(e.target.value)}
              placeholder="e.g. (Open + Close) * 3 % 10"
            />
            <small className="form-hint">
              Supported variables: <code>Open</code>, <code>Close</code>, <code>Jodi</code>,{' '}
              <code>Date</code>, <code>Month</code>. Arithmetic: +, -, *, /, %
            </small>
          </div>
        )}

        <div className="form-group" id="known-open-group" style={{ marginTop: '0.5rem' }}>
          <label htmlFor="predict-known-open">
            <i className="fa-solid fa-key text-accent"></i> Known Open Single (Optional)
          </label>
          {liveDraw && liveDraw.isPartial && (
            <div className="live-draw-status">
              <span className="pulse-dot"></span>
              <span>
                <strong>Live Draw In-Progress:</strong> Open Pana <code>{liveDraw.openPana}</code>, Open
                Single <code>{liveDraw.openSingle}</code> received. Predicting Close outcomes.
              </span>
            </div>
          )}
          <input
            type="text"
            id="predict-known-open"
            value={knownOpen}
            onChange={(e) => {
              setKnownOpen(e.target.value);
              setIsAutoFilled(false);
            }}
            placeholder="e.g. 9 (Leave blank if not declared yet)"
            maxLength={1}
            className={isAutoFilled ? 'predict-known-open auto-filled' : ''}
          />
          <small className="form-hint">
            If today's Open single is already declared, enter it here to calculate Close results and
            generate Jodis starting with this digit.
          </small>
        </div>

        <button id="generate-predictions-btn" className="primary-btn w-100" onClick={handleCalculate}>
          <i className="fa-solid fa-wand-magic-sparkles"></i> Calculate Predictions
        </button>

        <hr className="divider" />

        <div className="prediction-results-box">
          <h4 className="box-title">Calculated Prediction Output</h4>
          <div className="formula-info-text" id="active-formula-desc">
            {predictionResults ? (
              <>
                <strong>{predictionResults.name}</strong>: {predictionResults.description}
              </>
            ) : (
              'Select parameters and click Calculate to view mathematical touchpoints.'
            )}
          </div>

          <div className="predictions-display-grid">
            <div className="prediction-result-card glow-purple">
              <span className="pred-label">{displayTouchDigitsLabel}</span>
              <div className="pred-values">{displayTouchDigits}</div>
              <span className="pred-hint">{displayTouchDigitsHint}</span>
            </div>
            <div className="prediction-result-card glow-green">
              <span className="pred-label">{displayJodisLabel}</span>
              <div className="pred-values font-sm">
                {displayJodis ? (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
                    {displayJodis}
                  </div>
                ) : (
                  '--'
                )}
              </div>
              <span className="pred-hint">{displayJodisHint}</span>
            </div>
            <div className="prediction-result-card glow-orange">
              <span className="pred-label">{displayPanasLabel}</span>
              <div className="pred-values font-sm">
                {displayPanas ? (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
                    {displayPanas}
                  </div>
                ) : (
                  '--'
                )}
              </div>
              <span className="pred-hint">{displayPanasHint}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
