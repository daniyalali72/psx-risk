# SPEC — AI-Based Stock Risk Prediction and Early Warning System for PSX

Primary specification. Derived from the approved CS351 project proposal
(Hamza Ijaz 2024207, Syed Muhammad Daniyal Ali 2024618, Usman Musawar 2024655;
Instructor: Dr. Muhammad Fawad Khan; TA: Ms. Noor Nayyer) and AGENTS.md.
Where this spec and the proposal differ, the proposal wins unless Danial approves
the change. Frozen constants live in `src/config.py` and must not change without
Danial's approval.

## 1. Goal
Classify near-term downside risk (Low / Medium / High) for selected PSX stocks
from historical daily OHLCV data, estimate High-risk probability, and explain
the main contributing factors in a web dashboard. Educational tool only;
no buy/sell recommendations, no financial advice.

## 2. Data
- 15 PSX tickers with daily OHLCV history already held by the team:
  OGDC, PPL, POL, HBL, MEBL, UBL, MCB, LUCK, MLCF, DGKC, FFC, EFERT, SYS, TRG, HUBC.
- Raw CSVs in `data/raw/` are READ-ONLY. They are sorted newest-first;
  always sort ascending by date per ticker before any computation.
- No verified KSE-100 file exists. Nothing may be called "KSE-100".
  Market context uses a **market proxy**: equal-weighted mean daily return
  across the 15 tickers (and its rolling volatility), computed only from
  data up to date t. If a verified KSE-100 file is later supplied, this
  section is revised with Danial's approval.
- Cleaning: parse dates, drop exact duplicates, flag invalid prices
  (non-positive OHLC, high < low), report missing values; never silently
  fabricate or fill prices. Corporate-action-like jumps (|daily return| >
  10.1%, config CORPORATE_ACTION_THRESHOLD) are flagged and reported,
  not adjusted, unless Danial approves a treatment.

## 3. Risk labels (answer key — only place future data is allowed)
For each ticker and date t:
- Look at the next HORIZON_SESSIONS = 5 trading sessions (t+1 … t+5).
- downside_pct = 100 × (close_t − min(low_{t+1..t+5})) / close_t.
- Label: downside < 2% → Low (0); 2% ≤ downside < 5% → Medium (1);
  downside ≥ 5% → High (2).
- Rows without 5 future sessions have no label and are excluded from
  training/evaluation (they may still be scored for "today's" prediction).
- Label code lives in its own module, separate from feature code.

## 4. Features (clues — data up to and including t only)
Per ticker, computed on ascending-sorted data:
- Returns: ret_1d, ret_5d, ret_10d, ret_21d (close-to-close).
- Rolling volatility: std of daily returns over 5/10/21 sessions (annualised ×√252 reported, raw used as feature consistently).
- Drawdown: close / rolling 63-session max close − 1; distance from 21-session high.
- Moving averages: close/SMA10 − 1, close/SMA21 − 1, close/SMA50 − 1, SMA10/SMA21 − 1.
- RSI(14).
- Volume: log volume, volume / 21-session mean volume, 5-session volume change.
- Range: (high − low) / close; close position within day range.
- Market proxy: proxy return 1d/5d, proxy rolling volatility 21d,
  stock return minus proxy return (relative strength) 5d.
- Ticker identity is NOT a feature in the pooled model (avoid memorising
  tickers); a per-ticker analysis may be reported separately.
Exact feature list is finalised in Stage 2 report; adding/removing features
after that needs Danial's approval.

## 5. Splits (no cheating)
- Chronological by calendar date, pooled across tickers.
- Fractions 70% train / 15% validation / 15% test (config SPLIT_FRACTIONS),
  with a 5-trading-session embargo removed at each boundary so label
  windows never overlap the next split. Never shuffle.
- Scalers/resamplers fitted on train only. Class imbalance handled with
  class_weight='balanced' (documented), not synthetic resampling, unless
  Danial approves otherwise.

## 6. Models
- Baseline 1: Logistic Regression (multinomial, scaled features).
- Baseline 2: historical-volatility threshold rule (threshold chosen on
  validation only).
- Main model: Random Forest (scikit-learn), tuned lightly on validation
  (n_estimators, max_depth, min_samples_leaf) with seed 42.
- No other model families without Danial's approval (proposal scope).

## 7. Evaluation (held-out test, reported honestly)
- Macro-F1, balanced accuracy, per-class precision/recall/F1,
  High-risk precision and recall (headline), confusion matrix,
  one-vs-rest PR-AUC per class where class support permits.
- Compare LR vs RF vs volatility baseline in one table.
- If RF does not beat a baseline, say so plainly.

## 8. Application
- Backend: FastAPI (`src/api.py`): list tickers, latest prediction per
  ticker (class + class probabilities + High-risk %), history/indicators
  for charting, model metadata (trained-on dates, test metrics).
- Frontend: plain HTML/CSS/JavaScript + Plotly (no React): ticker selector,
  risk badge + probability meter, price chart, top contributing features
  (RF impurity importance globally; local explanation via feature values vs
  class-conditional medians, clearly labelled as such).
- SQLite stores prediction history (ticker, date, probabilities, model version).
- Trained model saved with joblib in `models/` (git-ignored), with a
  metadata JSON (features, split dates, metrics, seed).

## 9. Testing
pytest at every stage. Mandatory: label-logic tests (hand-computed cases),
leakage tests (features at t unchanged when future rows are altered),
split tests (chronology + embargo), data-cleaning tests, API smoke tests.

## 10. Stages (one at a time, Danial approves each gate)
0. Layout + this SPEC.  1. Data pipeline + quality report.
2. Features + labels + class balance.  3. Splits + baselines + Random Forest + evaluation.
4. API + dashboard + SQLite history.  5. Final report, presentation, demo rehearsal.
Each stage ends with tests run and a short report in `reports/`.
No commits/pushes without Danial's approval.

## 11. Limitations (to state in final report)
Project-defined labels (not official PSX ratings); historical data only,
market regimes change; corporate actions unadjusted; market proxy ≠ KSE-100;
probabilities are model estimates, not guarantees; not financial advice.
