# PSX Stock Risk Prediction — CS351 Semester Project

AI-Based Stock Risk Prediction and Early Warning System for the Pakistan
Stock Exchange (PSX). GIKI, CS351 Artificial Intelligence.

Team: Hamza Ijaz (2024207), Syed Muhammad Daniyal Ali (2024618),
Usman Musawar (2024655). Instructor: Dr. Muhammad Fawad Khan. TA: Ms. Noor Nayyer.

The system classifies near-term downside risk (Low / Medium / High, based on
maximum downside over the next 5 trading sessions) using Logistic Regression
(baseline) and Random Forest (main model), served through FastAPI with a
plain HTML/JS + Plotly dashboard. Educational tool only — not financial advice.

See `docs/SPEC.md` for the full specification and `AGENTS.md` for working rules.
Raw market data is not committed to this repository (see `.gitignore`).
