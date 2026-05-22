/**
 * MatkaPlay Predictor - Data Layer Utilities (app/utils/data.js)
 * Pure utility functions for data processing, sorting, and mock data generation.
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
export function generateMockData(marketName, days = 60) {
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
        // Skip Sundays for Kalyan and Main Bazar, as they are traditionally closed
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

export const STORAGE_KEY = 'matkaplay_history_data';
export const LIVE_STORAGE_KEY = 'matkaplay_live_draws';

export function getDigitFrequency(history, target = 'jodi') {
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
        percentage: ((count / total) * 105 / 1.05).toFixed(1) // Keep percentage formatting clean
    }));
}

export function getHotColdDigits(history) {
    const freqs = getDigitFrequency(history, 'jodi');
    const sorted = [...freqs].sort((a, b) => b.count - a.count);
    
    return {
        hot: sorted.slice(0, 3).map(f => f.digit),
        cold: sorted.slice(-3).reverse().map(f => f.digit)
    };
}

