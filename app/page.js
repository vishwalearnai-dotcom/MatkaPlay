"use client";

import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import StatsStrip from './components/StatsStrip';
import PredictionPlayground from './components/PredictionPlayground';
import FrequencyChart from './components/FrequencyChart';
import BacktestSection from './components/BacktestSection';
import DataManagerSection from './components/DataManagerSection';
import Toast from './components/Toast';

import {
  MARKETS,
  STORAGE_KEY,
  LIVE_STORAGE_KEY,
  generateMockData,
  getDigitFrequency,
  getHotColdDigits,
  sortPanaDigits,
  calculateSingleDigit
} from './utils/data';

export default function Home() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [currentMarket, setCurrentMarket] = useState(MARKETS.KALYAN);
  const [activeSection, setActiveSection] = useState('dashboard');
  const [activeChartTab, setActiveChartTab] = useState('jodi');
  const [toast, setToast] = useState(null);
  
  const [historyData, setHistoryData] = useState({});
  const [liveDraws, setLiveDraws] = useState({});
  const [isSyncing, setIsSyncing] = useState(false);

  // Show notification toast
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  // Seeding and storage initialization on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    let initialData = {};
    if (stored) {
      try {
        initialData = JSON.parse(stored);
        if (typeof initialData !== 'object' || initialData === null || Array.isArray(initialData)) {
          initialData = {};
        }
      } catch (e) {
        console.error("Failed to parse stored history data.", e);
        initialData = {};
      }
    }

    let updated = false;
    for (const key of Object.values(MARKETS)) {
      if (!initialData[key] || !Array.isArray(initialData[key])) {
        initialData[key] = generateMockData(key, 60);
        updated = true;
      }
    }
    if (updated) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialData));
    }
    setHistoryData(initialData);

    const storedLive = localStorage.getItem(LIVE_STORAGE_KEY);
    let initialLive = {};
    if (storedLive) {
      try {
        initialLive = JSON.parse(storedLive);
        if (typeof initialLive !== 'object' || initialLive === null || Array.isArray(initialLive)) {
          initialLive = {};
        }
      } catch (e) {
        console.error("Failed to parse stored live draws.", e);
      }
    }
    setLiveDraws(initialLive);
    setIsInitialized(true);
  }, []);

  // Sync results function
  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const isMockPartial = searchParams.get('mock_partial') === 'true';
      
      // Point to backend scraping server on port 8008 when running Next.js client on port 3000
      const apiBase = window.location.port !== '8008' ? 'http://localhost:8008' : '';
      const fetchUrl = `${apiBase}/api/sync-results${isMockPartial ? '?mock_partial=true' : ''}`;
      
      const response = await fetch(fetchUrl);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const result = await response.json();
      if (result.status !== 'success') {
        throw new Error(result.message || 'Unknown server error');
      }

      const scrapedData = result.data;
      let totalUpdated = 0;

      const nextHistory = { ...historyData };
      const nextLive = { ...liveDraws };

      for (const marketName of Object.values(MARKETS)) {
        const scrapedRecords = scrapedData[marketName];
        if (!scrapedRecords || scrapedRecords.length === 0) continue;

        const recordMap = new Map();
        const currentRecords = nextHistory[marketName] || [];
        currentRecords.forEach(r => recordMap.set(r.date, r));

        let partialRecord = null;

        scrapedRecords.forEach(r => {
          if (r.isPartial) {
            partialRecord = r;
            recordMap.delete(r.date);
          } else {
            const sortedOpen = sortPanaDigits(r.openPana);
            const sortedClose = sortPanaDigits(r.closePana);
            const openSingle = calculateSingleDigit(sortedOpen);
            const closeSingle = calculateSingleDigit(sortedClose);

            recordMap.set(r.date, {
              id: `${marketName.toLowerCase().replace(' ', '_')}_${r.date}`,
              date: r.date,
              openPana: sortedOpen,
              openSingle: openSingle,
              closeSingle: closeSingle,
              closePana: sortedClose,
              jodi: r.jodi || (openSingle + closeSingle)
            });
            totalUpdated++;
          }
        });

        if (partialRecord) {
          nextLive[marketName] = {
            date: partialRecord.date,
            openPana: sortPanaDigits(partialRecord.openPana),
            openSingle: partialRecord.openSingle,
            closeSingle: '',
            closePana: '',
            jodi: partialRecord.jodi,
            isPartial: true
          };
        } else {
          const live = nextLive[marketName];
          if (live) {
            const hasNewerComplete = scrapedRecords.some(r => !r.isPartial && r.date >= live.date);
            if (hasNewerComplete) {
              delete nextLive[marketName];
            }
          }
        }

        nextHistory[marketName] = Array.from(recordMap.values());
        nextHistory[marketName].sort((a, b) => new Date(b.date) - new Date(a.date));
      }

      localStorage.setItem(LIVE_STORAGE_KEY, JSON.stringify(nextLive));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextHistory));
      
      setHistoryData(nextHistory);
      setLiveDraws(nextLive);

      showToast(`Sync completed! Loaded latest scraped records.`);
    } catch (e) {
      console.error("Sync error:", e);
      showToast(`Sync failed: ${e.message}`, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  // Run auto-sync once on launch
  useEffect(() => {
    if (isInitialized) {
      const timer = setTimeout(() => {
        handleSync();
      }, 500);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInitialized]);

  // Add draw record manually
  const handleAddRecord = (record) => {
    const marketHistory = historyData[currentMarket] || [];
    const updatedMarketHistory = [
      {
        id: `${currentMarket.toLowerCase().replace(' ', '_')}_${record.date}`,
        ...record
      },
      ...marketHistory.filter(r => r.date !== record.date)
    ];
    updatedMarketHistory.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    const nextData = {
      ...historyData,
      [currentMarket]: updatedMarketHistory
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
    setHistoryData(nextData);
    showToast("Draw record logged successfully!");
  };

  // Delete draw record manually
  const handleDeleteRecord = (id) => {
    const marketHistory = historyData[currentMarket] || [];
    const updatedMarketHistory = marketHistory.filter(r => r.id !== id);
    
    const nextData = {
      ...historyData,
      [currentMarket]: updatedMarketHistory
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
    setHistoryData(nextData);
    showToast("Record deleted.");
  };

  // Reset seed data
  const handleReset = () => {
    if (confirm("Are you sure you want to reset all data? This will overwrite your manual entries with seeded mock data.")) {
      const seeded = {
        [MARKETS.KALYAN]: generateMockData(MARKETS.KALYAN, 60),
        [MARKETS.MAIN_BAZAR]: generateMockData(MARKETS.MAIN_BAZAR, 60),
        [MARKETS.MILAN_DAY]: generateMockData(MARKETS.MILAN_DAY, 60),
        [MARKETS.MAHADEVI]: generateMockData(MARKETS.MAHADEVI, 60)
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      localStorage.setItem(LIVE_STORAGE_KEY, JSON.stringify({}));
      setHistoryData(seeded);
      setLiveDraws({});
      showToast("Database reset to default seed data.");
    }
  };

  if (!isInitialized) {
    return (
      <div
        className="app-container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          flexDirection: 'column',
          gap: '20px'
        }}
      >
        <i
          className="fa-solid fa-dice-d20 logo-icon"
          style={{ fontSize: '3.5rem', animation: 'spin 1.5s linear infinite' }}
        ></i>
        <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--text-primary)' }}>
          Loading MatkaPlay Predictor...
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Initializing database & layout assets
        </p>
      </div>
    );
  }

  const currentHistory = historyData[currentMarket] || [];
  const currentLiveDraw = liveDraws[currentMarket] || null;
  const currentHotCold = getHotColdDigits(currentHistory);
  const currentFrequencies = getDigitFrequency(currentHistory, activeChartTab);

  return (
    <div className="app-container">
      <Sidebar
        currentMarket={currentMarket}
        onMarketChange={(m) => {
          setCurrentMarket(m);
        }}
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        isSyncing={isSyncing}
        onSync={handleSync}
        onReset={handleReset}
      />

      <main className="main-content">
        <Header currentMarket={currentMarket} liveDraw={currentLiveDraw} />

        {activeSection === 'dashboard' && (
          <div className="content-section active">
            <StatsStrip lastResult={currentHistory[0]} hotCold={currentHotCold} />
            <div className="dashboard-grid">
              <div className="dashboard-col col-left">
                <PredictionPlayground
                  history={currentHistory}
                  liveDraw={currentLiveDraw}
                  showToast={showToast}
                />
              </div>
              <div className="dashboard-col col-right">
                <FrequencyChart
                  frequencies={currentFrequencies}
                  activeTab={activeChartTab}
                  onTabChange={setActiveChartTab}
                />
              </div>
            </div>
          </div>
        )}

        {activeSection === 'backtester' && (
          <div className="content-section active">
            <BacktestSection
              currentMarket={currentMarket}
              history={currentHistory}
              showToast={showToast}
            />
          </div>
        )}

        {activeSection === 'data-manager' && (
          <div className="content-section active">
            <DataManagerSection
              currentMarket={currentMarket}
              history={currentHistory}
              onAddRecord={handleAddRecord}
              onDeleteRecord={handleDeleteRecord}
              isSyncing={isSyncing}
              onSync={handleSync}
              showToast={showToast}
            />
          </div>
        )}
      </main>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
