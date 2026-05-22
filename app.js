/**
 * MatkaPlay Predictor - Unified Application Code (app.js)
 * Combines data seeding, storage management, prediction formulas, and DOM controller.
 * Can be loaded as a standard script to support both local file:// access and server serving.
 */

// ==========================================
// 1. DATA & STORAGE MODULE (Originally data.js)
// ==========================================

function sortPanaDigits(digits) {
    const arr = typeof digits === 'string' ? digits.split('') : [...digits];
    return arr.sort((a, b) => {
        const valA = a === '0' ? 10 : parseInt(a, 10);
        const valB = b === '0' ? 10 : parseInt(b, 10);
        return valA - valB;
    }).join('');
}

function calculateSingleDigit(pana) {
    if (!pana || pana.length !== 3) return '0';
    const sum = pana.split('').reduce((acc, digit) => acc + parseInt(digit, 10), 0);
    return (sum % 10).toString();
}

function generateMockData(marketName, days = 60) {
    const data = [];
    const today = new Date();
    let currentDay = new Date(today);
    
    const possiblePanas = [
        "120", "123", "124", "125", "126", "127", "128", "129",
        "130", "134", "135", "136", "137", "138", "139", "140",
        "230", "234", "235", "236", "237", "238", "239", "240",
        "340", "345", "346", "347", "348", "349", "350", "360",
        "110", "220", "330", "440", "550", "660", "770", "880", "990",
        "555", "666", "777", "888", "999", "111", "222", "333", "444"
    ];

    let count = 0;
    while (count < days) {
        const dayOfWeek = currentDay.getDay();
        if (dayOfWeek === 0 && (marketName === 'Kalyan' || marketName === 'Main Bazar')) {
            currentDay.setDate(currentDay.getDate() - 1);
            continue;
        }

        const openPana = possiblePanas[Math.floor(Math.random() * possiblePanas.length)];
        const closePana = possiblePanas[Math.floor(Math.random() * possiblePanas.length)];
        
        const openSingle = calculateSingleDigit(openPana);
        const closeSingle = calculateSingleDigit(closePana);
        const jodi = openSingle + closeSingle;
        
        const dateStr = currentDay.toISOString().split('T')[0];

        data.push({
            id: `${marketName.toLowerCase().replace(' ', '_')}_${dateStr}`,
            date: dateStr,
            openPana,
            openSingle,
            closeSingle,
            closePana,
            jodi
        });

        currentDay.setDate(currentDay.getDate() - 1);
        count++;
    }

    return data;
}

const MARKETS = {
    KALYAN: 'Kalyan',
    MAIN_BAZAR: 'Main Bazar',
    MILAN_DAY: 'Milan Day',
    MAHADEVI: 'Mahadevi'
};

const STORAGE_KEY = 'matkaplay_history_data';

class Database {
    constructor() {
        this.data = {};
        this.liveDraws = {};
        this.init();
    }

    init() {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            try {
                this.data = JSON.parse(stored);
                if (typeof this.data !== 'object' || this.data === null || Array.isArray(this.data)) {
                    console.warn("Invalid data structure in localStorage for history data, re-initializing.");
                    this.data = {};
                }
                let updated = false;
                for (const key of Object.values(MARKETS)) {
                    if (!this.data[key] || !Array.isArray(this.data[key])) {
                        this.data[key] = generateMockData(key, 60);
                        updated = true;
                    }
                }
                if (updated) {
                    this.save();
                }
            } catch (e) {
                console.error("Failed to parse stored Matka data. Re-initializing seed data.", e);
                this.seed();
            }
        } else {
            this.seed();
        }

        // Load live draws
        const storedLive = localStorage.getItem('matkaplay_live_draws');
        if (storedLive) {
            try {
                this.liveDraws = JSON.parse(storedLive);
                if (typeof this.liveDraws !== 'object' || this.liveDraws === null || Array.isArray(this.liveDraws)) {
                    this.liveDraws = {};
                }
            } catch (e) {
                console.error("Failed to parse stored live draws. Re-initializing.", e);
                this.liveDraws = {};
            }
        } else {
            this.liveDraws = {};
        }
    }

    seed() {
        this.data = {
            [MARKETS.KALYAN]: generateMockData(MARKETS.KALYAN, 60),
            [MARKETS.MAIN_BAZAR]: generateMockData(MARKETS.MAIN_BAZAR, 60),
            [MARKETS.MILAN_DAY]: generateMockData(MARKETS.MILAN_DAY, 60),
            [MARKETS.MAHADEVI]: generateMockData(MARKETS.MAHADEVI, 60)
        };
        this.save();
    }

    save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    }

    saveLiveDraws() {
        localStorage.setItem('matkaplay_live_draws', JSON.stringify(this.liveDraws));
    }

    getHistory(market) {
        return this.data[market] || [];
    }

    addRecord(market, record) {
        if (!this.data[market]) {
            this.data[market] = [];
        }
        
        this.data[market] = this.data[market].filter(r => r.date !== record.date);
        
        this.data[market].push({
            id: `${market.toLowerCase().replace(' ', '_')}_${record.date}`,
            ...record
        });
        
        this.data[market].sort((a, b) => new Date(b.date) - new Date(a.date));
        this.save();
        return true;
    }

    deleteRecord(market, id) {
        if (this.data[market]) {
            this.data[market] = this.data[market].filter(r => r.id !== id);
            this.save();
            return true;
        }
        return false;
    }

    resetData() {
        this.seed();
        this.liveDraws = {};
        this.saveLiveDraws();
    }

    getDigitFrequency(market, target = 'jodi') {
        const history = this.getHistory(market);
        const freq = Array(10).fill(0);
        
        history.forEach(row => {
            if (target === 'jodi') {
                freq[parseInt(row.openSingle, 10)]++;
                freq[parseInt(row.closeSingle, 10)]++;
            } else if (target === 'open') {
                freq[parseInt(row.openSingle, 10)]++;
            } else if (target === 'close') {
                freq[parseInt(row.closeSingle, 10)]++;
            }
        });

        const total = freq.reduce((acc, v) => acc + v, 0) || 1;
        return freq.map((count, digit) => ({
            digit,
            count,
            percentage: ((count / total) * 100).toFixed(1)
        }));
    }

    getHotColdDigits(market) {
        const freqs = this.getDigitFrequency(market, 'jodi');
        const sorted = [...freqs].sort((a, b) => b.count - a.count);
        
        return {
            hot: sorted.slice(0, 3).map(f => f.digit),
            cold: sorted.slice(-3).reverse().map(f => f.digit)
        };
    }

    getDigitGaps(market) {
        const history = this.getHistory(market);
        const gaps = Array(10).fill(999);
        
        for (let digit = 0; digit <= 9; digit++) {
            for (let i = 0; i < history.length; i++) {
                const open = parseInt(history[i].openSingle, 10);
                const close = parseInt(history[i].closeSingle, 10);
                if (open === digit || close === digit) {
                    gaps[digit] = i;
                    break;
                }
            }
        }
        
        return gaps.map((gap, digit) => ({ digit, gap }));
    }

    async syncWithOnline() {
        try {
            const searchParams = new URLSearchParams(window.location.search);
            const isMockPartial = searchParams.get('mock_partial') === 'true';
            const fetchUrl = isMockPartial ? '/api/sync-results?mock_partial=true' : '/api/sync-results';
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
            
            for (const marketName of [MARKETS.KALYAN, MARKETS.MAIN_BAZAR, MARKETS.MILAN_DAY, MARKETS.MAHADEVI]) {
                const scrapedRecords = scrapedData[marketName];
                if (!scrapedRecords || scrapedRecords.length === 0) continue;
                
                if (!this.data[marketName]) {
                    this.data[marketName] = [];
                }
                
                const recordMap = new Map();
                this.data[marketName].forEach(r => recordMap.set(r.date, r));
                
                let partialRecord = null;
                
                scrapedRecords.forEach(r => {
                    if (r.isPartial) {
                        partialRecord = r;
                        // Delete any existing historical records for that date from recordMap to prevent duplication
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
                    this.liveDraws[marketName] = {
                        date: partialRecord.date,
                        openPana: sortPanaDigits(partialRecord.openPana),
                        openSingle: partialRecord.openSingle,
                        closeSingle: '',
                        closePana: '',
                        jodi: partialRecord.jodi,
                        isPartial: true
                    };
                } else {
                    const live = this.liveDraws[marketName];
                    if (live) {
                        const hasNewerComplete = scrapedRecords.some(r => !r.isPartial && r.date >= live.date);
                        if (hasNewerComplete) {
                            delete this.liveDraws[marketName];
                        }
                    }
                }
                
                this.data[marketName] = Array.from(recordMap.values());
                this.data[marketName].sort((a, b) => new Date(b.date) - new Date(a.date));
            }
            
            this.saveLiveDraws();
            this.save();
            return { success: true, count: totalUpdated };
        } catch (e) {
            console.error("Failed to sync with online results:", e);
            return { success: false, error: e.message };
        }
    }
}

const db = new Database();

// ==========================================
// 2. PREDICTION FORMULAS MODULE (Originally formulas.js)
// ==========================================

function getCutNumber(digit) {
    const d = parseInt(digit, 10);
    return ((d + 5) % 10).toString();
}

function generateJodis(touchDigits) {
    const jodis = [];
    const unique = [...new Set(touchDigits)];
    for (let i = 0; i < unique.length; i++) {
        for (let j = 0; j < unique.length; j++) {
            jodis.push(unique[i] + unique[j]);
        }
    }
    return jodis;
}

function generatePanasForDigit(digit) {
    const target = parseInt(digit, 10);
    const resultPanas = [];
    
    const panaLibrary = [
        "120", "123", "124", "125", "126", "127", "128", "129",
        "130", "134", "135", "136", "137", "138", "139", "140",
        "230", "234", "235", "236", "237", "238", "239", "240",
        "340", "345", "346", "347", "348", "349", "350", "360",
        "110", "220", "330", "440", "550", "660", "770", "880", "990",
        "118", "226", "334", "442", "550", "668", "776", "884", "992",
        "100", "200", "300", "400", "500", "600", "700", "800", "900", "000"
    ];

    panaLibrary.forEach(pana => {
        if (calculateSingleDigit(pana) === digit) {
            resultPanas.push(pana);
        }
    });

    return resultPanas.slice(0, 6);
}

function predictDateTouch(targetDateStr) {
    const dateObj = new Date(targetDateStr);
    const day = dateObj.getDate();
    const dayStr = day.toString();
    
    const touchDigits = [];
    
    dayStr.split('').forEach(d => {
        touchDigits.push(d);
        touchDigits.push(getCutNumber(d));
    });
    
    if (dayStr.length === 1) {
        const secondary = ((day + 1) % 10).toString();
        touchDigits.push(secondary);
        touchDigits.push(getCutNumber(secondary));
    }

    const uniqueTouch = [...new Set(touchDigits)].slice(0, 4);
    const jodis = generateJodis(uniqueTouch).slice(0, 8);
    
    const panas = [];
    uniqueTouch.forEach(digit => {
        panas.push(...generatePanasForDigit(digit).slice(0, 2));
    });

    return {
        name: "Date-wise Touch Scheme",
        description: "Calculates OTC (Open to Close) touch digits by extracting target date day digits and their cuts.",
        touchDigits: uniqueTouch,
        jodis: jodis,
        panas: [...new Set(panas)].slice(0, 6)
    };
}

function predictYesterdaySum(history, targetDateStr) {
    const targetDate = new Date(targetDateStr);
    const previousEntries = history.filter(h => new Date(h.date) < targetDate);
    
    if (previousEntries.length === 0) {
        return {
            name: "Yesterday Open-Close Sum",
            description: "No historical data available prior to the target date to calculate prediction.",
            touchDigits: [], jodis: [], panas: []
        };
    }

    const yesterday = previousEntries[0];
    const open = parseInt(yesterday.openSingle, 10);
    const close = parseInt(yesterday.closeSingle, 10);

    const sum = (open + close) % 10;
    const diff = Math.abs(open - close) % 10;
    
    const touchDigits = [
        sum.toString(),
        getCutNumber(sum),
        diff.toString(),
        getCutNumber(diff)
    ];

    const uniqueTouch = [...new Set(touchDigits)].slice(0, 4);
    const jodis = generateJodis(uniqueTouch).slice(0, 8);
    
    const panas = [];
    uniqueTouch.forEach(digit => {
        panas.push(...generatePanasForDigit(digit).slice(0, 2));
    });

    return {
        name: "Yesterday Open-Close Sum",
        description: `Analyzes the last result (${yesterday.openPana}-${yesterday.jodi}-${yesterday.closePana} on ${yesterday.date}) to compute OTC numbers.`,
        touchDigits: uniqueTouch,
        jodis: jodis,
        panas: [...new Set(panas)].slice(0, 6)
    };
}

function predictWeeklyRepeat(history, targetDateStr) {
    const targetDate = new Date(targetDateStr);
    const targetDayOfWeek = targetDate.getDay();
    
    const sameWeekdayEntries = history.filter(h => {
        const d = new Date(h.date);
        return d.getDay() === targetDayOfWeek && d < targetDate;
    }).slice(0, 5);

    if (sameWeekdayEntries.length < 2) {
        return predictDateTouch(targetDateStr);
    }

    const counts = Array(10).fill(0);
    sameWeekdayEntries.forEach(entry => {
        counts[parseInt(entry.openSingle, 10)]++;
        counts[parseInt(entry.closeSingle, 10)]++;
    });

    const sortedDigits = counts
        .map((count, digit) => ({ digit: digit.toString(), count }))
        .sort((a, b) => b.count - a.count);

    const touchDigits = [];
    touchDigits.push(sortedDigits[0].digit);
    touchDigits.push(getCutNumber(sortedDigits[0].digit));
    touchDigits.push(sortedDigits[1].digit);
    touchDigits.push(getCutNumber(sortedDigits[1].digit));

    const uniqueTouch = [...new Set(touchDigits)].slice(0, 4);
    const jodis = generateJodis(uniqueTouch).slice(0, 8);
    
    const panas = [];
    uniqueTouch.forEach(digit => {
        panas.push(...generatePanasForDigit(digit).slice(0, 2));
    });

    const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return {
        name: "Weekly Repeat Pattern",
        description: `Analyzes the past ${sameWeekdayEntries.length} ${weekdays[targetDayOfWeek]} charts to discover recurring hot lines.`,
        touchDigits: uniqueTouch,
        jodis: jodis,
        panas: [...new Set(panas)].slice(0, 6)
    };
}

function predictPanelMultiplier(history, targetDateStr) {
    const targetDate = new Date(targetDateStr);
    const day = targetDate.getDate();
    const previousEntries = history.filter(h => new Date(h.date) < targetDate);
    
    if (previousEntries.length === 0) {
        return predictDateTouch(targetDateStr);
    }

    const yesterday = previousEntries[0];
    const jodiVal = parseInt(yesterday.jodi, 10) || 55;
    
    const month = targetDate.getMonth() + 1;
    const factor = (jodiVal * day) + month;
    
    const factorStr = factor.toString();
    const touchDigits = [];
    
    factorStr.split('').forEach(d => {
        touchDigits.push(d);
    });
    
    touchDigits.push(getCutNumber(touchDigits[0] || '1'));
    touchDigits.push(getCutNumber(touchDigits[1] || '2'));

    const uniqueTouch = [...new Set(touchDigits)].slice(0, 4);
    
    const panas = [];
    const prevOpenPana = yesterday.openPana.split('').map(Number);
    const val1 = (prevOpenPana[0] + day) % 10;
    const val2 = (prevOpenPana[1] + day) % 10;
    const val3 = (prevOpenPana[2] + day) % 10;
    
    const customPana1 = sortPanaDigits(`${val1}${val2}${val3}`);
    const customPana2 = sortPanaDigits(`${(val1+5)%10}${(val2+5)%10}${(val3+5)%10}`);
    
    panas.push(customPana1, customPana2);
    
    uniqueTouch.forEach(digit => {
        panas.push(...generatePanasForDigit(digit).slice(0, 1));
    });

    return {
        name: "Panel Digit Multiplier",
        description: `Multiplies last Jodi (${yesterday.jodi}) by target day (${day}) to generate advanced prediction parameters.`,
        touchDigits: uniqueTouch,
        jodis: generateJodis(uniqueTouch).slice(0, 8),
        panas: [...new Set(panas)].slice(0, 6)
    };
}

function predictCustomFormula(history, targetDateStr, formulaStr) {
    const targetDate = new Date(targetDateStr);
    const day = targetDate.getDate();
    const month = targetDate.getMonth() + 1;
    
    const previousEntries = history.filter(h => new Date(h.date) < targetDate);
    const yesterday = previousEntries.length > 0 ? previousEntries[0] : { openSingle: '5', closeSingle: '2', jodi: '52' };
    
    const openVal = parseInt(yesterday.openSingle, 10);
    const closeVal = parseInt(yesterday.closeSingle, 10);
    const jodiVal = parseInt(yesterday.jodi, 10);

    let expr = formulaStr.toLowerCase()
        .replace(/\bopen\b/g, openVal)
        .replace(/\bclose\b/g, closeVal)
        .replace(/\bjodi\b/g, jodiVal)
        .replace(/\bdate\b/g, day)
        .replace(/\bmonth\b/g, month);

    expr = expr.replace(/[^0-9\+\-\*\/\%\(\)\s\.]/g, '');

    let calculatedDigit = 0;
    try {
        const fn = new Function(`return (${expr})`);
        const val = fn();
        if (typeof val === 'number' && !isNaN(val)) {
            calculatedDigit = Math.abs(Math.round(val)) % 10;
        }
    } catch (e) {
        console.warn("Custom formula parsing error:", e);
        calculatedDigit = (openVal + closeVal) % 10;
    }

    const primaryDigit = calculatedDigit.toString();
    const cutDigit = getCutNumber(primaryDigit);
    
    const touchDigits = [
        primaryDigit,
        cutDigit,
        ((calculatedDigit + 1) % 10).toString(),
        getCutNumber(((calculatedDigit + 1) % 10).toString())
    ];

    const uniqueTouch = [...new Set(touchDigits)].slice(0, 4);
    const jodis = generateJodis(uniqueTouch).slice(0, 8);
    
    const panas = [];
    uniqueTouch.forEach(digit => {
        panas.push(...generatePanasForDigit(digit).slice(0, 2));
    });

    return {
        name: "Custom User Formula",
        description: `Evaluated formula: "${formulaStr}" using variables: Open=${openVal}, Close=${closeVal}, Jodi=${jodiVal}, Date=${day}, Month=${month}.`,
        touchDigits: uniqueTouch,
        jodis: jodis,
        panas: [...new Set(panas)].slice(0, 6)
    };
}

function runBacktest(history, formulaType, customFormulaStr = '', limit = 30) {
    if (history.length < 5) return null;

    const testLimit = Math.min(limit, history.length - 5);
    
    let singleMatches = 0;
    let jodiMatches = 0;
    let touchMatches = 0;
    let panaMatches = 0;
    let totalTested = 0;

    for (let i = testLimit; i >= 0; i--) {
        const actualResult = history[i];
        const targetDateStr = actualResult.date;
        const historyBefore = history.slice(i + 1);
        
        let prediction = null;
        if (formulaType === 'date_touch') {
            prediction = predictDateTouch(targetDateStr);
        } else if (formulaType === 'yesterday_sum') {
            prediction = predictYesterdaySum(historyBefore, targetDateStr);
        } else if (formulaType === 'weekly_repeat') {
            prediction = predictWeeklyRepeat(historyBefore, targetDateStr);
        } else if (formulaType === 'panel_multiplier') {
            prediction = predictPanelMultiplier(historyBefore, targetDateStr);
        } else if (formulaType === 'custom') {
            prediction = predictCustomFormula(historyBefore, targetDateStr, customFormulaStr);
        }

        if (!prediction || prediction.touchDigits.length === 0) continue;

        totalTested++;

        const actualOpenSingle = actualResult.openSingle;
        const actualCloseSingle = actualResult.closeSingle;
        const actualJodi = actualResult.jodi;
        const actualOpenPana = actualResult.openPana;
        const actualClosePana = actualResult.closePana;

        if (prediction.touchDigits.includes(actualOpenSingle) || prediction.touchDigits.includes(actualCloseSingle)) {
            touchMatches++;
        }

        const primaryPredicted = prediction.touchDigits[0];
        if (primaryPredicted === actualOpenSingle || primaryPredicted === actualCloseSingle) {
            singleMatches++;
        }

        if (prediction.jodis.includes(actualJodi)) {
            jodiMatches++;
        }

        if (prediction.panas.includes(actualOpenPana) || prediction.panas.includes(actualClosePana)) {
            panaMatches++;
        }
    }

    return {
        totalTested,
        touchRate: totalTested > 0 ? ((touchMatches / totalTested) * 100).toFixed(1) : 0,
        singleRate: totalTested > 0 ? ((singleMatches / totalTested) * 100).toFixed(1) : 0,
        jodiRate: totalTested > 0 ? ((jodiMatches / totalTested) * 100).toFixed(1) : 0,
        panaRate: totalTested > 0 ? ((panaMatches / totalTested) * 100).toFixed(1) : 0,
        rawMatches: {
            touch: touchMatches,
            single: singleMatches,
            jodi: jodiMatches,
            pana: panaMatches
        }
    };
}

// Application State
const state = {
    currentMarket: MARKETS.KALYAN,
    activeSection: 'dashboard',
    activeChartTab: 'jodi'
};

// DOM Cache
let DOM = {};

function initDOMCache() {
    DOM = {
        // Nav & Sidebar
        marketBtns: document.querySelectorAll('.market-btn'),
        navLinks: document.querySelectorAll('.nav-links li'),
        sections: document.querySelectorAll('.content-section'),
        currentMarketTitle: document.getElementById('current-market-title'),
        marketStatusText: document.getElementById('market-status-text'),
        currentTimeDisplay: document.getElementById('current-time-display'),
        resetDbBtn: document.getElementById('reset-db-btn'),

        // Quick Stats Strip
        lastResultValue: document.getElementById('last-result-value'),
        lastResultDate: document.getElementById('last-result-date'),
        hotDigitsList: document.getElementById('hot-digits-list'),
        coldDigitsList: document.getElementById('cold-digits-list'),

        // Prediction Playground
        predictDate: document.getElementById('predict-date'),
        predictFormula: document.getElementById('predict-formula'),
        customFormulaGroup: document.getElementById('custom-formula-group'),
        customFormulaInput: document.getElementById('custom-formula-input'),
        predictKnownOpen: document.getElementById('predict-known-open'),
        liveDrawAlert: document.getElementById('live-draw-alert'),
        generatePredictionsBtn: document.getElementById('generate-predictions-btn'),
        activeFormulaDesc: document.getElementById('active-formula-desc'),
        predTouchDigits: document.getElementById('pred-touch-digits'),
        predTouchDigitsLabel: document.getElementById('pred-touch-digits-label'),
        predTouchDigitsHint: document.getElementById('pred-touch-digits-hint'),
        predJodis: document.getElementById('pred-jodis'),
        predJodisLabel: document.getElementById('pred-jodis-label'),
        predJodisHint: document.getElementById('pred-jodis-hint'),
        predPanas: document.getElementById('pred-panas'),
        predPanasLabel: document.getElementById('pred-panas-label'),
        predPanasHint: document.getElementById('pred-panas-hint'),

        // Frequency Chart
        chartTabBtns: document.querySelectorAll('.chart-tab-btn'),
        frequencySvgContainer: document.getElementById('frequency-svg-container'),

        // Tables
        chartSearchInput: document.getElementById('chart-search-input'),
        editTableBody: document.getElementById('edit-table-body'),

        // Backtester Section
        backtestFormula: document.getElementById('backtest-formula'),
        backtestCustomFormulaGroup: document.getElementById('backtest-custom-formula-group'),
        backtestCustomInput: document.getElementById('backtest-custom-input'),
        backtestDepth: document.getElementById('backtest-depth'),
        runBacktestBtn: document.getElementById('run-backtest-btn'),
        simIdleMessage: document.getElementById('sim-idle-message'),
        simActiveResults: document.getElementById('sim-active-results'),
        simDrawsCount: document.getElementById('sim-draws-count'),
        simMarketName: document.getElementById('sim-market-name'),
        simModelName: document.getElementById('sim-model-name'),
        
        // Radial Progress elements
        progressTouch: document.getElementById('progress-touch'),
        progressSingle: document.getElementById('progress-single'),
        progressJodi: document.getElementById('progress-jodi'),
        progressPana: document.getElementById('progress-pana'),
        textTouch: document.getElementById('text-touch'),
        textSingle: document.getElementById('text-single'),
        textJodi: document.getElementById('text-jodi'),
        textPana: document.getElementById('text-pana'),
        backtestInterpretationText: document.getElementById('backtest-interpretation-text'),

        // Data Entry Form
        addResultForm: document.getElementById('add-result-form'),
        addDate: document.getElementById('add-date'),
        addOpenPana: document.getElementById('add-open-pana'),
        addClosePana: document.getElementById('add-close-pana'),
        calcJodi: document.getElementById('calc-jodi'),
        calcOpenSingle: document.getElementById('calc-open-single'),
        calcCloseSingle: document.getElementById('calc-close-single'),

        // Toast
        toast: document.getElementById('toast-notification'),
        toastMessage: document.getElementById('toast-message'),
        toastIcon: document.getElementById('toast-icon'),

        // Sync Online Buttons
        syncOnlineBtn: document.getElementById('sync-online-btn'),
        syncOnlineManagerBtn: document.getElementById('sync-online-manager-btn')
    };
}

// Initialize Application
function initApp() {
    initDOMCache();
    setupDefaultDates();
    bindEvents();
    renderAllViews();
    updateCurrentTime();
    setInterval(updateCurrentTime, 60000);

    // Clear any cached search query in the browser
    if (DOM.chartSearchInput) {
        DOM.chartSearchInput.value = '';
    }

    // Auto-sync from online results on launch (non-blocking delay)
    setTimeout(() => {
        triggerSyncOnLoad();
    }, 500);
}

async function triggerSyncOnLoad() {
    const buttons = [DOM.syncOnlineBtn, DOM.syncOnlineManagerBtn];
    buttons.forEach(btn => {
        if (btn) {
            btn.disabled = true;
            const icon = btn.querySelector('.sync-icon');
            if (icon) icon.classList.add('spinning');
        }
    });

    console.log("Starting background database synchronization with online results...");
    const result = await db.syncWithOnline();

    buttons.forEach(btn => {
        if (btn) {
            btn.disabled = false;
            const icon = btn.querySelector('.sync-icon');
            if (icon) icon.classList.remove('spinning');
        }
    });

    if (result.success) {
        showToast("Synchronized real-world data from online successfully!", "success");
        renderAllViews();
    } else {
        console.error("Online synchronization failed:", result.error);
        showToast("Offline mode: Using cached Matka data.", "error");
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

function setupDefaultDates() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    
    DOM.predictDate.value = tomorrow.toISOString().split('T')[0];
    DOM.addDate.value = today.toISOString().split('T')[0];
}

function showToast(message, type = 'success') {
    DOM.toastMessage.textContent = message;
    
    if (type === 'success') {
        DOM.toast.style.borderColor = 'var(--color-success)';
        DOM.toast.style.borderLeftColor = 'var(--color-success)';
        DOM.toastIcon.className = 'fa-solid fa-circle-check toast-icon';
        DOM.toastIcon.style.color = 'var(--color-success)';
    } else {
        DOM.toast.style.borderColor = 'var(--color-danger)';
        DOM.toast.style.borderLeftColor = 'var(--color-danger)';
        DOM.toastIcon.className = 'fa-solid fa-circle-exclamation toast-icon';
        DOM.toastIcon.style.color = 'var(--color-danger)';
    }

    DOM.toast.classList.remove('hidden-field');
    
    setTimeout(() => {
        DOM.toast.classList.add('hidden-field');
    }, 3500);
}

function updateCurrentTime() {
    const options = { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    DOM.currentTimeDisplay.textContent = new Date().toLocaleDateString('en-US', options);
}

function renderAllViews() {
    updateHeader();
    renderStatsStrip();
    renderHistoricalTables();
    renderFrequencyChart();
    applyLiveDrawIfPresent();
    triggerPredictions();
}

function updateHeader() {
    DOM.currentMarketTitle.textContent = `${state.currentMarket} Market Dashboard`;
    
    const liveDraw = db.liveDraws[state.currentMarket];
    const badge = document.querySelector('.live-status-badge');
    
    if (liveDraw && liveDraw.isPartial) {
        DOM.marketStatusText.textContent = `${state.currentMarket} Drawing`;
        if (badge) {
            badge.className = 'live-status-badge drawing';
        }
    } else {
        if (state.currentMarket === 'Milan Day') {
            DOM.marketStatusText.textContent = `${state.currentMarket} Active`;
        } else {
            DOM.marketStatusText.textContent = `${state.currentMarket} Live`;
        }
        if (badge) {
            badge.className = 'live-status-badge';
        }
    }
}

function renderStatsStrip() {
    const history = db.getHistory(state.currentMarket);
    
    if (history.length > 0) {
        const last = history[0];
        DOM.lastResultValue.textContent = `${last.openPana}-${last.jodi}-${last.closePana}`;
        DOM.lastResultDate.textContent = `Drawn on ${last.date}`;
    } else {
        DOM.lastResultValue.textContent = "--- - -- - ---";
        DOM.lastResultDate.textContent = "No data entered";
    }

    const hotCold = db.getHotColdDigits(state.currentMarket);
    DOM.hotDigitsList.innerHTML = '';
    hotCold.hot.forEach(digit => {
        const pill = document.createElement('div');
        pill.className = 'digit-pill';
        pill.textContent = digit;
        DOM.hotDigitsList.appendChild(pill);
    });

    const gaps = db.getDigitGaps(state.currentMarket);
    const coldest = [...gaps].sort((a, b) => b.gap - a.gap).slice(0, 3);
    DOM.coldDigitsList.innerHTML = '';
    coldest.forEach(item => {
        const pill = document.createElement('div');
        pill.className = 'digit-pill';
        pill.textContent = `${item.digit} (${item.gap}d)`;
        DOM.coldDigitsList.appendChild(pill);
    });
}

function renderHistoricalTables() {
    const history = db.getHistory(state.currentMarket);
    
    DOM.editTableBody.innerHTML = '';
    if (history.length === 0) {
        DOM.editTableBody.innerHTML = `<tr><td colspan="5" style="text-align: center;">No history available.</td></tr>`;
    } else {
        history.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="date-cell">${row.date}</td>
                <td>${row.openPana}</td>
                <td class="jodi-cell">${row.jodi}</td>
                <td>${row.closePana}</td>
                <td>
                    <button class="delete-btn" data-id="${row.id}">
                        <i class="fa-solid fa-trash-can"></i> Delete
                    </button>
                </td>
            `;
            DOM.editTableBody.appendChild(tr);
        });
    }
}

function applyLiveDrawIfPresent() {
    const liveDraw = db.liveDraws[state.currentMarket];
    const alertEl = DOM.liveDrawAlert;
    const knownOpenInput = DOM.predictKnownOpen;
    const dateInput = DOM.predictDate;
    
    if (liveDraw && liveDraw.isPartial) {
        if (alertEl) {
            alertEl.innerHTML = `<span class="pulse-dot"></span> <strong>Live Draw In-Progress:</strong> Open Pana <code>${liveDraw.openPana}</code>, Open Single <code>${liveDraw.openSingle}</code> received. Predicting Close outcomes.`;
            alertEl.classList.remove('hidden-field');
        }
        if (knownOpenInput) {
            knownOpenInput.value = liveDraw.openSingle;
            knownOpenInput.classList.add('auto-filled');
        }
        if (dateInput) {
            dateInput.value = liveDraw.date;
        }
    } else {
        if (alertEl) {
            alertEl.classList.add('hidden-field');
            alertEl.innerHTML = '';
        }
        if (knownOpenInput && knownOpenInput.classList.contains('auto-filled')) {
            knownOpenInput.value = '';
            knownOpenInput.classList.remove('auto-filled');
            
            // Reset to tomorrow
            const today = new Date();
            const tomorrow = new Date(today);
            tomorrow.setDate(today.getDate() + 1);
            if (dateInput) {
                dateInput.value = tomorrow.toISOString().split('T')[0];
            }
        }
    }
}

function renderFrequencyChart() {
    const frequencies = db.getDigitFrequency(state.currentMarket, state.activeChartTab);
    
    const width = 450;
    const height = 150;
    const padding = { top: 15, right: 10, bottom: 20, left: 20 };
    
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    
    const maxCount = Math.max(...frequencies.map(f => f.count)) || 1;
    
    let gridlines = '';
    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
        const y = padding.top + chartHeight - (chartHeight / ticks) * i;
        const value = Math.round((maxCount / ticks) * i);
        gridlines += `
            <line x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}" class="svg-grid-line" />
            <text x="${padding.left - 5}" y="${y + 3}" fill="var(--text-muted)" font-size="8" text-anchor="end">${value}</text>
        `;
    }

    let bars = '';
    const barSpacing = chartWidth / 10;
    const barWidth = barSpacing - 8;

    frequencies.forEach((item, index) => {
        const barHeight = (item.count / maxCount) * chartHeight;
        const x = padding.left + (index * barSpacing) + 4;
        const y = padding.top + chartHeight - barHeight;
        
        bars += `
            <g class="svg-bar-group">
                <rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" class="svg-bar" />
                <text x="${x + barWidth / 2}" y="${height - 4}" class="svg-text-label">${item.digit}</text>
                <text x="${x + barWidth / 2}" y="${y - 4}" class="svg-text-val">${item.count} (${item.percentage}%)</text>
            </g>
        `;
    });

    const svgHTML = `
        <svg width="100%" height="100%" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet">
            <defs>
                <linearGradient id="cyan-violet-grad" x1="0%" y1="100%" x2="0%" y2="0%">
                    <stop offset="0%" stop-color="var(--color-primary)" stop-opacity="0.3" />
                    <stop offset="100%" stop-color="var(--color-secondary)" stop-opacity="0.95" />
                </linearGradient>
                <linearGradient id="violet-pink-grad" x1="0%" y1="100%" x2="0%" y2="0%">
                    <stop offset="0%" stop-color="var(--color-primary)" stop-opacity="0.6" />
                    <stop offset="100%" stop-color="var(--color-danger)" stop-opacity="1" />
                </linearGradient>
            </defs>
            
            <line x1="${padding.left}" y1="${padding.top + chartHeight}" x2="${width - padding.right}" y2="${padding.top + chartHeight}" class="svg-axis-line" />
            <line x1="${padding.left}" y1="${padding.top}" x2="${padding.left}" y2="${padding.top + chartHeight}" class="svg-axis-line" />
            
            ${gridlines}
            ${bars}
        </svg>
    `;

    DOM.frequencySvgContainer.innerHTML = svgHTML;
}

function triggerPredictions() {
    const dateVal = DOM.predictDate.value;
    const formulaType = DOM.predictFormula.value;
    const knownOpenVal = DOM.predictKnownOpen ? DOM.predictKnownOpen.value.trim() : "";
    const history = db.getHistory(state.currentMarket);
    
    if (!dateVal) {
        showToast("Please select a target prediction date.", "error");
        return;
    }

    if (knownOpenVal && !/^[0-9]$/.test(knownOpenVal)) {
        showToast("Known Open Single must be a single digit (0-9).", "error");
        return;
    }

    let prediction = null;
    
    if (formulaType === 'date_touch') {
        prediction = predictDateTouch(dateVal);
    } else if (formulaType === 'yesterday_sum') {
        prediction = predictYesterdaySum(history, dateVal);
    } else if (formulaType === 'weekly_repeat') {
        prediction = predictWeeklyRepeat(history, dateVal);
    } else if (formulaType === 'panel_multiplier') {
        prediction = predictPanelMultiplier(history, dateVal);
    } else if (formulaType === 'custom') {
        const customFormula = DOM.customFormulaInput.value.trim();
        if (!customFormula) {
            showToast("Please enter a custom formula expression.", "error");
            return;
        }
        prediction = predictCustomFormula(history, dateVal, customFormula);
    }

    if (prediction) {
        DOM.activeFormulaDesc.innerHTML = `<strong>${prediction.name}</strong>: ${prediction.description}`;
        
        let touchDigits = prediction.touchDigits;
        let jodis = prediction.jodis;
        let panas = prediction.panas;

        if (knownOpenVal) {
            // Predict close singles using the predicted touch digits
            if (touchDigits.length > 0) {
                DOM.predTouchDigits.textContent = touchDigits.join(', ');
                DOM.predTouchDigitsLabel.textContent = "Touch Digits (Close)";
                DOM.predTouchDigitsHint.textContent = "Play close singles based on formula";
            } else {
                DOM.predTouchDigits.textContent = "N/A";
            }
            
            // Generate Jodis starting with the known open digit
            if (touchDigits.length > 0) {
                const customJodis = touchDigits.map(digit => knownOpenVal + digit);
                DOM.predJodis.innerHTML = customJodis.map(j => `<span>${j}</span>`).join(' &nbsp; ');
                DOM.predJodisLabel.textContent = `Suggested Jodis (Open = ${knownOpenVal})`;
                DOM.predJodisHint.textContent = `Doublets starting with known open ${knownOpenVal}`;
            } else {
                DOM.predJodis.textContent = "N/A";
            }
            
            // Generate Close Panas for each predicted close touch digit
            const customPanas = [];
            touchDigits.forEach(digit => {
                customPanas.push(...generatePanasForDigit(digit).slice(0, 2));
            });
            const filteredPanas = [...new Set(customPanas)].slice(0, 6);
            
            if (filteredPanas.length > 0) {
                DOM.predPanas.innerHTML = filteredPanas.map(p => `<span>${p}</span>`).join(' &nbsp; ');
                DOM.predPanasLabel.textContent = "Suggested Close Panas";
                DOM.predPanasHint.textContent = "3-digit panel predictions for close play";
            } else {
                DOM.predPanas.textContent = "N/A";
            }
        } else {
            // Restore default labels
            DOM.predTouchDigitsLabel.textContent = "Touch Digits (OTC)";
            DOM.predTouchDigitsHint.textContent = "Play open & close singles";
            DOM.predJodisLabel.textContent = "Suggested Jodis";
            DOM.predJodisHint.textContent = "High probability doublets";
            DOM.predPanasLabel.textContent = "Suggested Pana (Patti)";
            DOM.predPanasHint.textContent = "3-digit panels";

            if (touchDigits.length > 0) {
                DOM.predTouchDigits.textContent = touchDigits.join(', ');
            } else {
                DOM.predTouchDigits.textContent = "N/A";
            }
            
            if (jodis.length > 0) {
                DOM.predJodis.innerHTML = jodis.map(j => `<span>${j}</span>`).join(' &nbsp; ');
            } else {
                DOM.predJodis.textContent = "N/A";
            }

            if (panas.length > 0) {
                DOM.predPanas.innerHTML = panas.map(p => `<span>${p}</span>`).join(' &nbsp; ');
            } else {
                DOM.predPanas.textContent = "N/A";
            }
        }

        const cards = document.querySelectorAll('.prediction-result-card');
        cards.forEach(card => {
            card.style.animation = 'none';
            // eslint-disable-next-line no-unused-expressions
            card.offsetHeight;
            card.style.animation = 'fadeIn 0.5s ease-out forwards';
        });
    }
}

function triggerBacktest() {
    const formulaType = DOM.backtestFormula.value;
    const depth = parseInt(DOM.backtestDepth.value, 10);
    const customFormulaStr = DOM.backtestCustomInput.value;
    const history = db.getHistory(state.currentMarket);

    if (history.length < 10) {
        showToast(`Insufficient history (requires at least 10 entries to backtest). Current: ${history.length}`, "error");
        return;
    }

    const results = runBacktest(history, formulaType, customFormulaStr, depth);
    if (!results) {
        showToast("Error executing backtest. Verify market history.", "error");
        return;
    }

    DOM.simIdleMessage.classList.add('hidden-field');
    DOM.simActiveResults.classList.remove('hidden-field');

    DOM.simDrawsCount.textContent = results.totalTested;
    DOM.simMarketName.textContent = state.currentMarket;
    
    const formulaNameMap = {
        date_touch: "Date-wise Touch Scheme",
        yesterday_sum: "Yesterday's Open-Close Sum",
        weekly_repeat: "Weekly Repeat Pattern",
        panel_multiplier: "Panel Digit Multiplier",
        custom: "Custom User Formula"
    };
    DOM.simModelName.textContent = formulaNameMap[formulaType];

    animateRadialProgress(DOM.progressTouch, DOM.textTouch, results.touchRate);
    animateRadialProgress(DOM.progressSingle, DOM.textSingle, results.singleRate);
    animateRadialProgress(DOM.progressJodi, DOM.textJodi, results.jodiRate);
    animateRadialProgress(DOM.progressPana, DOM.textPana, results.panaRate);

    let interpretation = `Based on simulating <strong>${results.totalTested} draws</strong> on historical charts:<br>`;
    interpretation += `• The <strong>OTC Touch Digits (${results.touchRate}%)</strong> matches indicate how often any of the 4 calculated prediction numbers landed in the daily result.<br>`;
    interpretation += `• <strong>Jodi Match (${results.jodiRate}%)</strong> represents direct hits of the 2-digit doublets (random probability is 1.0%).`;
    
    if (parseFloat(results.touchRate) > 55) {
        interpretation += `<br><span style="color: var(--color-success); font-weight:600;"><i class="fa-solid fa-circle-check"></i> High Touch Rate detected. This model currently demonstrates historical statistical clustering.</span>`;
    } else {
        interpretation += `<br><span style="color: var(--color-warning); font-weight:600;"><i class="fa-solid fa-triangle-exclamation"></i> Low variance model. Random distributions prevail for this backtest range.</span>`;
    }

    DOM.backtestInterpretationText.innerHTML = interpretation;
    showToast(`Simulation completed over ${results.totalTested} draws.`);
}

function animateRadialProgress(svgCircle, textElement, targetPercentage) {
    const radius = svgCircle.r.baseVal.value;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (targetPercentage / 100) * circumference;
    
    svgCircle.style.strokeDasharray = `${circumference}`;
    svgCircle.style.strokeDashoffset = `${circumference}`;
    
    setTimeout(() => {
        svgCircle.style.strokeDashoffset = `${offset}`;
    }, 100);

    let count = 0;
    const duration = 1200;
    const increment = targetPercentage / (duration / 16);
    
    const timer = setInterval(() => {
        count += increment;
        if (count >= targetPercentage) {
            textElement.textContent = `${targetPercentage}%`;
            clearInterval(timer);
        } else {
            textElement.textContent = `${Math.round(count)}%`;
        }
    }, 16);
}

function bindEvents() {
    DOM.marketBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const market = e.currentTarget.getAttribute('data-market');
            DOM.marketBtns.forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            
            state.currentMarket = market;
            
            DOM.simIdleMessage.classList.remove('hidden-field');
            DOM.simActiveResults.classList.add('hidden-field');
            
            renderAllViews();
        });
    });

    DOM.navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const section = e.currentTarget.getAttribute('data-section');
            DOM.navLinks.forEach(l => l.classList.remove('active'));
            e.currentTarget.classList.add('active');
            
            DOM.sections.forEach(s => {
                s.classList.remove('active');
                if (s.id === `section-${section}`) {
                    s.classList.add('active');
                }
            });

            state.activeSection = section;
            
            if (section === 'dashboard') {
                renderFrequencyChart();
            } else if (section === 'data-manager') {
                renderHistoricalTables();
            }
        });
    });

    const triggerManualSync = async () => {
        const buttons = [DOM.syncOnlineBtn, DOM.syncOnlineManagerBtn];
        buttons.forEach(btn => {
            if (btn) {
                btn.disabled = true;
                const icon = btn.querySelector('.sync-icon');
                if (icon) icon.classList.add('spinning');
            }
        });

        showToast("Synchronizing databases with online live results...", "success");

        const result = await db.syncWithOnline();

        buttons.forEach(btn => {
            if (btn) {
                btn.disabled = false;
                const icon = btn.querySelector('.sync-icon');
                if (icon) icon.classList.remove('spinning');
            }
        });

        if (result.success) {
            showToast(`Synchronization successful! Merged ${result.count} records.`, "success");
            renderAllViews();
            DOM.simIdleMessage.classList.remove('hidden-field');
            DOM.simActiveResults.classList.add('hidden-field');
        } else {
            showToast(`Sync failed: ${result.error}`, "error");
        }
    };

    if (DOM.syncOnlineBtn) {
        DOM.syncOnlineBtn.addEventListener('click', triggerManualSync);
    }
    if (DOM.syncOnlineManagerBtn) {
        DOM.syncOnlineManagerBtn.addEventListener('click', triggerManualSync);
    }

    DOM.resetDbBtn.addEventListener('click', () => {
        if (confirm("Are you sure you want to reset all historical data back to seed records? Custom entries will be deleted.")) {
            db.resetData();
            renderAllViews();
            DOM.simIdleMessage.classList.remove('hidden-field');
            DOM.simActiveResults.classList.add('hidden-field');
            showToast("Database seed records successfully restored.");
        }
    });

    DOM.predictFormula.addEventListener('change', (e) => {
        if (e.target.value === 'custom') {
            DOM.customFormulaGroup.classList.remove('hidden-field');
        } else {
            DOM.customFormulaGroup.classList.add('hidden-field');
        }
    });

    DOM.generatePredictionsBtn.addEventListener('click', () => {
        triggerPredictions();
        showToast("Predictions recalculated.");
    });

    DOM.chartTabBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            DOM.chartTabBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            state.activeChartTab = e.target.getAttribute('data-chart-target');
            renderFrequencyChart();
        });
    });

    DOM.chartSearchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        const rows = DOM.editTableBody.querySelectorAll('tr');
        
        rows.forEach(row => {
            const dateCell = row.querySelector('.date-cell');
            if (dateCell) {
                const dateText = dateCell.textContent.toLowerCase();
                if (dateText.includes(query)) {
                    row.style.display = '';
                } else {
                    row.style.display = 'none';
                }
            }
        });
    });

    if (DOM.predictKnownOpen) {
        DOM.predictKnownOpen.addEventListener('input', () => {
            DOM.predictKnownOpen.classList.remove('auto-filled');
        });
    }

    if (DOM.predictDate) {
        DOM.predictDate.addEventListener('input', () => {
            if (DOM.predictKnownOpen) {
                DOM.predictKnownOpen.classList.remove('auto-filled');
            }
        });
    }

    DOM.backtestFormula.addEventListener('change', (e) => {
        if (e.target.value === 'custom') {
            DOM.backtestCustomFormulaGroup.classList.remove('hidden-field');
        } else {
            DOM.backtestCustomFormulaGroup.classList.add('hidden-field');
        }
    });

    DOM.runBacktestBtn.addEventListener('click', () => {
        triggerBacktest();
    });

    const updatePreviewOnInput = () => {
        const openPana = DOM.addOpenPana.value.trim();
        const closePana = DOM.addClosePana.value.trim();

        if (openPana.length === 3) {
            const sortedOpen = sortPanaDigits(openPana);
            const openSingle = calculateSingleDigit(sortedOpen);
            DOM.calcOpenSingle.textContent = openSingle;
        } else {
            DOM.calcOpenSingle.textContent = '--';
        }

        if (closePana.length === 3) {
            const sortedClose = sortPanaDigits(closePana);
            const closeSingle = calculateSingleDigit(sortedClose);
            DOM.calcCloseSingle.textContent = closeSingle;
        } else {
            DOM.calcCloseSingle.textContent = '--';
        }

        if (openPana.length === 3 && closePana.length === 3) {
            const openSingle = calculateSingleDigit(sortPanaDigits(openPana));
            const closeSingle = calculateSingleDigit(sortPanaDigits(closePana));
            DOM.calcJodi.textContent = openSingle + closeSingle;
        } else {
            DOM.calcJodi.textContent = '--';
        }
    };

    DOM.addOpenPana.addEventListener('input', updatePreviewOnInput);
    DOM.addClosePana.addEventListener('input', updatePreviewOnInput);

    DOM.addResultForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const dateVal = DOM.addDate.value;
        const openPanaRaw = DOM.addOpenPana.value.trim();
        const closePanaRaw = DOM.addClosePana.value.trim();

        if (!dateVal || openPanaRaw.length !== 3 || closePanaRaw.length !== 3) {
            showToast("Please provide valid draw details.", "error");
            return;
        }

        const openPana = sortPanaDigits(openPanaRaw);
        const closePana = sortPanaDigits(closePanaRaw);
        const openSingle = calculateSingleDigit(openPana);
        const closeSingle = calculateSingleDigit(closePana);
        const jodi = openSingle + closeSingle;

        const record = {
            date: dateVal,
            openPana,
            openSingle,
            closeSingle,
            closePana,
            jodi
        };

        const success = db.addRecord(state.currentMarket, record);
        if (success) {
            showToast("Draw record logged successfully!");
            DOM.addResultForm.reset();
            DOM.calcJodi.textContent = '--';
            DOM.calcOpenSingle.textContent = '--';
            DOM.calcCloseSingle.textContent = '--';
            
            DOM.addDate.value = new Date().toISOString().split('T')[0];

            renderAllViews();
        } else {
            showToast("Failed to save entry. Try again.", "error");
        }
    });

    DOM.editTableBody.addEventListener('click', (e) => {
        const btn = e.target.closest('.delete-btn');
        if (btn) {
            const id = btn.getAttribute('data-id');
            const date = btn.closest('tr').querySelector('.date-cell').textContent;
            
            if (confirm(`Are you sure you want to delete the draw record for ${date}?`)) {
                const deleted = db.deleteRecord(state.currentMarket, id);
                if (deleted) {
                    showToast(`Record for ${date} deleted.`);
                    renderAllViews();
                } else {
                    showToast("Failed to delete record.", "error");
                }
            }
        }
    });
}
