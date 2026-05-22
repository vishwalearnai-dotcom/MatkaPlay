/**
 * MatkaPlay Predictor - Prediction Formulas (formulas.js)
 * Implements traditional and custom algebraic prediction schemes.
 */

import { sortPanaDigits, calculateSingleDigit } from './data.js';

// Cut number mapping: 0<->5, 1<->6, 2<->7, 3<->8, 4<->9
export function getCutNumber(digit) {
    const d = parseInt(digit, 10);
    return ((d + 5) % 10).toString();
}

// Generate Jodi numbers from a list of single digits (touch digits)
export function generateJodis(touchDigits) {
    const jodis = [];
    const unique = [...new Set(touchDigits)];
    for (let i = 0; i < unique.length; i++) {
        for (let j = 0; j < unique.length; j++) {
            jodis.push(unique[i] + unique[j]);
        }
    }
    return jodis;
}

// Generate realistic Pana numbers that sum up to a target touch digit
export function generatePanasForDigit(digit) {
    const target = parseInt(digit, 10);
    const resultPanas = [];
    
    // Sample Matka Pana library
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

    // Return up to 6 unique panas
    return resultPanas.slice(0, 6);
}

/**
 * FORMULA 1: Date-wise Touch (Date Touch Scheme)
 * Uses the day digits of the target prediction date and their cut numbers.
 */
export function predictDateTouch(targetDateStr) {
    const dateObj = new Date(targetDateStr);
    const day = dateObj.getDate(); // 1 - 31
    const dayStr = day.toString();
    
    const touchDigits = [];
    
    // Get individual digits of the day (e.g. 25 -> '2', '5')
    dayStr.split('').forEach(d => {
        touchDigits.push(d);
        touchDigits.push(getCutNumber(d));
    });
    
    // If it's a single digit date (e.g. 7 -> '7'), add another common offset (like day + 1)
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

/**
 * FORMULA 2: Yesterday's Open-Close Sum (OTC Sum Scheme)
 * Takes yesterday's result and calculates sum, diff, and cuts to form OTC.
 */
export function predictYesterdaySum(history, targetDateStr) {
    // We need the most recent entry before the target date
    const targetDate = new Date(targetDateStr);
    const previousEntries = history.filter(h => new Date(h.date) < targetDate);
    
    if (previousEntries.length === 0) {
        return {
            name: "Yesterday Open-Close Sum",
            description: "No historical data available prior to the target date to calculate prediction.",
            touchDigits: [], jodis: [], panas: []
        };
    }

    // Yesterday's result is the closest previous entry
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

/**
 * FORMULA 3: Weekly Repeat Pattern (Weekday Line Scheme)
 * Looks at results on the same weekday (e.g. Wednesday) for the last 5 weeks.
 */
export function predictWeeklyRepeat(history, targetDateStr) {
    const targetDate = new Date(targetDateStr);
    const targetDayOfWeek = targetDate.getDay(); // 0-6 (Sun-Sat)
    
    // Filter history for: same day of week, and strictly before target date
    const sameWeekdayEntries = history.filter(h => {
        const d = new Date(h.date);
        return d.getDay() === targetDayOfWeek && d < targetDate;
    }).slice(0, 5); // Last 5 weeks

    if (sameWeekdayEntries.length < 2) {
        // Fallback if not enough historical data for weekday line
        return predictDateTouch(targetDateStr);
    }

    // Count digit occurrences
    const counts = Array(10).fill(0);
    sameWeekdayEntries.forEach(entry => {
        counts[parseInt(entry.openSingle, 10)]++;
        counts[parseInt(entry.closeSingle, 10)]++;
    });

    // Sort digits by frequency
    const sortedDigits = counts
        .map((count, digit) => ({ digit: digit.toString(), count }))
        .sort((a, b) => b.count - a.count);

    // Pick top 2 frequent digits and their cuts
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

/**
 * FORMULA 4: Panel Digit Multiplier (Panna Multiplier Formula)
 * Performs custom arithmetic on yesterday's Jodi and target date values to predict Panna panels.
 */
export function predictPanelMultiplier(history, targetDateStr) {
    const targetDate = new Date(targetDateStr);
    const day = targetDate.getDate();
    const previousEntries = history.filter(h => new Date(h.date) < targetDate);
    
    if (previousEntries.length === 0) {
        return predictDateTouch(targetDateStr);
    }

    const yesterday = previousEntries[0];
    const jodiVal = parseInt(yesterday.jodi, 10) || 55; // fallback if Jodi invalid
    
    // Core calculation: Multiply last Jodi by target day of month, add month
    const month = targetDate.getMonth() + 1;
    const factor = (jodiVal * day) + month;
    
    // Extract digit sum
    const factorStr = factor.toString();
    const touchDigits = [];
    
    // Get unique digits from result
    factorStr.split('').forEach(d => {
        touchDigits.push(d);
    });
    
    // Add cuts to guarantee enough digits
    touchDigits.push(getCutNumber(touchDigits[0] || '1'));
    touchDigits.push(getCutNumber(touchDigits[1] || '2'));

    const uniqueTouch = [...new Set(touchDigits)].slice(0, 4);
    
    // Panna Generation based on Multiplier
    const panas = [];
    
    // Generate custom mathematical panas
    // e.g. yesterday open pana digits multiplied by date offset
    const prevOpenPana = yesterday.openPana.split('').map(Number);
    const val1 = (prevOpenPana[0] + day) % 10;
    const val2 = (prevOpenPana[1] + day) % 10;
    const val3 = (prevOpenPana[2] + day) % 10;
    
    const customPana1 = sortPanaDigits(`${val1}${val2}${val3}`);
    const customPana2 = sortPanaDigits(`${(val1+5)%10}${(val2+5)%10}${(val3+5)%10}`);
    
    panas.push(customPana1, customPana2);
    
    // Add default panas for the primary touch digits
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

/**
 * FORMULA 5: Custom Formula Parser
 * Evaluates basic mathematical strings: "Open", "Close", "Jodi", "Date", "Month" with arithmetic.
 * Example: "(Open + Close) * 3"
 */
export function predictCustomFormula(history, targetDateStr, formulaStr) {
    const targetDate = new Date(targetDateStr);
    const day = targetDate.getDate();
    const month = targetDate.getMonth() + 1;
    
    const previousEntries = history.filter(h => new Date(h.date) < targetDate);
    const yesterday = previousEntries.length > 0 ? previousEntries[0] : { openSingle: '5', closeSingle: '2', jodi: '52' };
    
    const openVal = parseInt(yesterday.openSingle, 10);
    const closeVal = parseInt(yesterday.closeSingle, 10);
    const jodiVal = parseInt(yesterday.jodi, 10);

    // Clean formula string and replace variables
    let expr = formulaStr.toLowerCase()
        .replace(/\bopen\b/g, openVal)
        .replace(/\bclose\b/g, closeVal)
        .replace(/\bjodi\b/g, jodiVal)
        .replace(/\bdate\b/g, day)
        .replace(/\bmonth\b/g, month);

    // Filter characters to avoid arbitrary code execution
    // Only allow numbers, basic math operators (+, -, *, /, %, parenthesis, spaces)
    expr = expr.replace(/[^0-9\+\-\*\/\%\(\)\s\.]/g, '');

    let calculatedDigit = 0;
    try {
        // Safe evaluation of simple arithmetic
        // eslint-disable-next-line no-new-func
        const fn = new Function(`return (${expr})`);
        const val = fn();
        if (typeof val === 'number' && !isNaN(val)) {
            // Take absolute value, round to integer, mod 10
            calculatedDigit = Math.abs(Math.round(val)) % 10;
        }
    } catch (e) {
        console.warn("Custom formula parsing error:", e);
        calculatedDigit = (openVal + closeVal) % 10; // Fallback
    }

    const primaryDigit = calculatedDigit.toString();
    const cutDigit = getCutNumber(primaryDigit);
    
    // Expand to 4 touch digits by adding offsets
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

/**
 * Backtesting Engine:
 * Runs a selected prediction formula against historical entries (excluding the oldest ones that have no history).
 * Calculates how often predictions matched the actual outcome.
 * Returns statistics.
 */
export function runBacktest(history, formulaType, customFormulaStr = '', limit = 30) {
    if (history.length < 5) return null;

    // Use only the latest 'limit' rows, but we need previous rows to predict
    // So we iterate through history from oldest to newest (index from history.length - 1 down to 0)
    // We only test entries that have a previous record
    const testLimit = Math.min(limit, history.length - 5);
    
    let singleMatches = 0;
    let jodiMatches = 0;
    let touchMatches = 0;
    let panaMatches = 0;
    let totalTested = 0;

    // We go from oldest tested entry to newest tested entry
    // history index: 0 is newest, history.length - 1 is oldest
    for (let i = testLimit; i >= 0; i--) {
        const actualResult = history[i];
        const targetDateStr = actualResult.date;
        
        // History subset *strictly* before the target date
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

        // 1. Touch Match (Did any of the predicted touch digits appear in actual Open or Close Single?)
        if (prediction.touchDigits.includes(actualOpenSingle) || prediction.touchDigits.includes(actualCloseSingle)) {
            touchMatches++;
        }

        // 2. Single Match (Did the primary predicted digit match either Open or Close Single?)
        const primaryPredicted = prediction.touchDigits[0];
        if (primaryPredicted === actualOpenSingle || primaryPredicted === actualCloseSingle) {
            singleMatches++;
        }

        // 3. Jodi Match (Did the predicted Jodis contain the actual Jodi?)
        if (prediction.jodis.includes(actualJodi)) {
            jodiMatches++;
        }

        // 4. Pana Match (Did the predicted Panas contain either actual Open or Close Pana?)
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
