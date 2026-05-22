/**
 * MatkaPlay Predictor - Data Layer (data.js)
 * Manages seed data generation, LocalStorage persistence, and statistical analytics.
 */

// Helper to sort Pana digits according to Matka rules (1,2,3,4,5,6,7,8,9,0)
export function sortPanaDigits(digits) {
    const arr = typeof digits === 'string' ? digits.split('') : [...digits];
    return arr.sort((a, b) => {
        const valA = a === '0' ? 10 : parseInt(a, 10);
        const valB = b === '0' ? 10 : parseInt(b, 10);
        return valA - valB;
    }).join('');
}

// Helper to calculate Single digit from a 3-digit Pana sum (e.g., 135 -> 1+3+5=9)
export function calculateSingleDigit(pana) {
    if (!pana || pana.length !== 3) return '0';
    const sum = pana.split('').reduce((acc, digit) => acc + parseInt(digit, 10), 0);
    return (sum % 10).toString();
}

// Generate realistic mock data for Matka markets
function generateMockData(marketName, days = 60) {
    const data = [];
    const today = new Date();
    let currentDay = new Date(today);
    
    // Pana lists for realistic seed data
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
        // Skip Sundays for Kalyan and Main Bazar, as they are traditionally closed or have different schedules
        const dayOfWeek = currentDay.getDay();
        if (dayOfWeek === 0 && (marketName === 'Kalyan' || marketName === 'Main Bazar')) {
            currentDay.setDate(currentDay.getDate() - 1);
            continue;
        }

        // Generate open and close Pana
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

// Markets configuration
export const MARKETS = {
    KALYAN: 'Kalyan',
    MAIN_BAZAR: 'Main Bazar',
    MILAN_DAY: 'Milan Day',
    MAHADEVI: 'Mahadevi'
};

const STORAGE_KEY = 'matkaplay_history_data';

class Database {
    constructor() {
        this.data = {};
        this.init();
    }

    init() {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            try {
                this.data = JSON.parse(stored);
                let updated = false;
                for (const key of Object.values(MARKETS)) {
                    if (!this.data[key]) {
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

    getHistory(market) {
        return this.data[market] || [];
    }

    addRecord(market, record) {
        if (!this.data[market]) {
            this.data[market] = [];
        }
        
        // Remove existing record for the same date if it exists
        this.data[market] = this.data[market].filter(r => r.date !== record.date);
        
        // Push and sort by date descending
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
    }

    // Analytics: Frequency of digits 0-9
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

    // Analytics: Hot (most frequent) and Cold (least frequent) digits
    getHotColdDigits(market) {
        const freqs = this.getDigitFrequency(market, 'jodi');
        const sorted = [...freqs].sort((a, b) => b.count - a.count);
        
        return {
            hot: sorted.slice(0, 3).map(f => f.digit),
            cold: sorted.slice(-3).reverse().map(f => f.digit)
        };
    }

    // Analytics: Gaps (how many draws ago each digit last appeared in open/close)
    getDigitGaps(market) {
        const history = this.getHistory(market);
        const gaps = Array(10).fill(999); // default high gap
        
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
}

export const db = new Database();
