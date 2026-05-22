# MatkaPlay Predictor - Premium Analysis & Simulation Dashboard

MatkaPlay Predictor is a high-fidelity, client-side web application designed to help enthusiasts analyze Satta Matka charts and simulate traditional arithmetic prediction formulas. It features a modern, dark-themed responsive dashboard with glassmorphism effects, live charts, and a simulation backtesting suite.

## 🚀 Key Features

1. **Dashboard & Analytics Strip**: View live market results (Kalyan, Main Bazar, Milan Day), hot digits (most frequent), and cold digits (digits with the longest gaps since their last appearance).
2. **Prediction Playground**: Select from four popular traditional prediction formulas or write your own custom formula to calculate OTC (Open-to-Close) touch digits, suggested Jodis, and suggested Panel (Panna) combinations.
3. **Backtesting Simulator**: Select a prediction model and run historical backtesting over the last 15, 30, or 50 draws. See exact success rates for Touch Digits, Singles, Jodis, and Pannas mapped in animated radial gauges.
4. **Digit Frequency Chart**: A custom SVG-rendered chart displaying total digit frequency (and specific open/close digit frequency) to easily inspect distributions.
5. **Draw History Manager**: Log daily draw results with automatic sorting of Pana digits and auto-calculated Single and Jodi digits. Edit or remove history directly from the browser.
6. **Data Persistence**: All historical records are stored locally using `localStorage`, keeping updates and custom entries safe across page reloads.

---

## 📐 Mathematical Prediction Formulas Explained

*   **Date-wise Touch Scheme (Date Touch)**: Calculates Touch/OTC digits using the target date's day of month digits and their respective "cut" numbers (where Cut = `(digit + 5) % 10`). For example, for date 21st, the digits are `2`, `1` and their cuts are `7`, `6`, resulting in touch digits `[2, 1, 7, 6]`.
*   **Yesterday's Open-Close Sum (OTC Sum)**: Extracts yesterday's Open and Close Singles, calculating their sum (`(Open + Close) % 10`) and absolute difference (`|Open - Close| % 10`), along with their cut digits to compile 4 touch numbers.
*   **Weekly Repeat Pattern (Weekday Line)**: Scans the previous 5 weeks of history for results on the exact same day of the week (e.g. Wednesday). Ranks digits by historical frequency and recommends the top performers.
*   **Panel Digit Multiplier**: Calculates complex panel recommendations by multiplying yesterday's Jodi by the target day of the month and factoring the current month.
*   **Custom Formula Builder**: Allows you to write custom algebraic expressions. Variables supported include:
    *   `Open` (Yesterday's open single digit)
    *   `Close` (Yesterday's close single digit)
    *   `Jodi` (Yesterday's 2-digit Jodi value)
    *   `Date` (Target day of month, 1-31)
    *   `Month` (Target month number, 1-12)
    *   *Example Custom Formula:* `(Open + Close) * 3 % 10`

---

## 📂 Project Architecture

```
MatkaPlay/
├── index.html        # Main dashboard markup, UI sections, SVG templates
├── style.css         # Styling, glassmorphic layout, HSL variables, animations
├── data.js          # Seed generation, localStorage database, analytics logic
├── formulas.js      # Prediction models, cuts calculation, backtester loop
├── app.js           # Event listeners, radial progress animations, state manager
└── README.md         # Application documentation
```

---

## 💻 Local Execution Instructions

Since this is built as a native ES6 Module-based application, opening `index.html` directly using a browser's `file://` protocol will block module imports due to CORS restrictions. The application must be run using a simple local web server:

### Option A: Using Python (Simplest - preinstalled on macOS)
Run the following command in the project directory:
```bash
python3 -m http.server 8000
```
Open your browser and navigate to:
[http://localhost:8000](http://localhost:8000)

### Option B: Using Node.js (npx)
If you have Node.js installed, run:
```bash
npx serve .
```
Or install `serve` globally and run it:
```bash
npm install -g serve
serve .
```
Open your browser and navigate to the port displayed in the console (usually [http://localhost:3000](http://localhost:3000) or [http://localhost:5000](http://localhost:5000)).
