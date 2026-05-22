"use client";

import { useState, useEffect } from 'react';
import { sortPanaDigits, calculateSingleDigit } from '../utils/data';

export default function DataManagerSection({
  currentMarket,
  history,
  onAddRecord,
  onDeleteRecord,
  isSyncing,
  onSync,
  showToast
}) {
  const getTodayStr = () => {
    return new Date().toISOString().split('T')[0];
  };

  const [addDate, setAddDate] = useState(getTodayStr());
  const [addOpenPana, setAddOpenPana] = useState('');
  const [addClosePana, setAddClosePana] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Calculate live previews
  const sortedOpen = addOpenPana.length === 3 ? sortPanaDigits(addOpenPana) : null;
  const openSingle = sortedOpen ? calculateSingleDigit(sortedOpen) : '--';

  const sortedClose = addClosePana.length === 3 ? sortPanaDigits(addClosePana) : null;
  const closeSingle = sortedClose ? calculateSingleDigit(sortedClose) : '--';

  const jodi = openSingle !== '--' && closeSingle !== '--' ? openSingle + closeSingle : '--';

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!addDate || addOpenPana.length !== 3 || addClosePana.length !== 3) {
      showToast('Please provide valid draw details.', 'error');
      return;
    }

    const finalOpenPana = sortPanaDigits(addOpenPana);
    const finalClosePana = sortPanaDigits(addClosePana);
    const finalOpenSingle = calculateSingleDigit(finalOpenPana);
    const finalCloseSingle = calculateSingleDigit(finalClosePana);

    const record = {
      date: addDate,
      openPana: finalOpenPana,
      openSingle: finalOpenSingle,
      closeSingle: finalCloseSingle,
      closePana: finalClosePana,
      jodi: finalOpenSingle + finalCloseSingle
    };

    onAddRecord(record);

    // Reset form inputs
    setAddOpenPana('');
    setAddClosePana('');
    setAddDate(getTodayStr());
  };

  const handleDelete = (record) => {
    if (confirm(`Are you sure you want to delete the draw record for ${record.date}?`)) {
      onDeleteRecord(record.id);
    }
  };

  // Filter history records based on search query
  const filteredHistory = history.filter((record) =>
    record.date.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="data-manager-grid">
      {/* Form: Add Result */}
      <div className="panel-card glass-card">
        <div className="card-glow"></div>
        <div className="panel-header">
          <h3>
            <i className="fa-solid fa-circle-plus text-primary"></i> Add Daily Draw Result
          </h3>
          <p>Insert today's official values to update the charts and prediction engine.</p>
        </div>
        <div className="panel-body">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="add-date">
                <i className="fa-regular fa-calendar"></i> Draw Date
              </label>
              <input
                type="date"
                id="add-date"
                required
                value={addDate}
                onChange={(e) => setAddDate(e.target.value)}
              />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="add-open-pana">
                  <i className="fa-solid fa-arrow-right-to-bracket"></i> Open Pana
                </label>
                <input
                  type="text"
                  id="add-open-pana"
                  placeholder="e.g. 135"
                  pattern="^[0-9]{3}$"
                  maxLength={3}
                  required
                  value={addOpenPana}
                  onChange={(e) => setAddOpenPana(e.target.value)}
                />
                <small className="form-hint">3 digits (0-9). Will auto-sort</small>
              </div>

              <div className="form-group">
                <label htmlFor="add-close-pana">
                  <i className="fa-solid fa-arrow-right-from-bracket"></i> Close Pana
                </label>
                <input
                  type="text"
                  id="add-close-pana"
                  placeholder="e.g. 246"
                  pattern="^[0-9]{3}$"
                  maxLength={3}
                  required
                  value={addClosePana}
                  onChange={(e) => setAddClosePana(e.target.value)}
                />
                <small className="form-hint">3 digits (0-9). Will auto-sort</small>
              </div>
            </div>

            <div className="auto-calculations-display">
              <div className="calc-box">
                <span className="calc-label">Calculated Jodi</span>
                <span className="calc-val">{jodi}</span>
              </div>
              <div className="calc-box">
                <span className="calc-label">Open Single</span>
                <span className="calc-val">{openSingle}</span>
              </div>
              <div className="calc-box">
                <span className="calc-label">Close Single</span>
                <span className="calc-val">{closeSingle}</span>
              </div>
            </div>

            <button type="submit" className="primary-btn w-100">
              <i className="fa-solid fa-save"></i> Save Draw Record
            </button>
          </form>
        </div>
      </div>

      {/* Table: Manage/Delete History */}
      <div className="panel-card glass-card edit-history-card">
        <div className="card-glow"></div>
        <div className="panel-header flex-header">
          <div>
            <h3>
              <i className="fa-solid fa-sliders text-secondary"></i> Modify History Records
            </h3>
            <p>Edit or remove previously logged draw inputs</p>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <div className="search-input-wrap" style={{ width: '200px' }}>
              <i className="fa-solid fa-magnifying-glass"></i>
              <input
                type="text"
                placeholder="Search by date..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button
              onClick={onSync}
              disabled={isSyncing}
              className="primary-btn btn-sm"
            >
              <i className={`fa-solid fa-rotate sync-icon ${isSyncing ? 'spinning' : ''}`}></i>{' '}
              {isSyncing ? 'Syncing...' : 'Sync Live Results'}
            </button>
          </div>
        </div>
        <div className="panel-body">
          <div className="history-table-container scrollable-large">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Open Pana</th>
                  <th>Jodi</th>
                  <th>Close Pana</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((row) => (
                  <tr key={row.id}>
                    <td className="date-cell">{row.date}</td>
                    <td className="pana-cell">{row.openPana}</td>
                    <td className="jodi-cell">{row.jodi}</td>
                    <td className="pana-cell">{row.closePana}</td>
                    <td>
                      <button
                        className="delete-btn"
                        onClick={() => handleDelete(row)}
                      >
                        <i className="fa-solid fa-trash-can"></i> Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredHistory.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                      No history records found matching "{searchQuery}"
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
