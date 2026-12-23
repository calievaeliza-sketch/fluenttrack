
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap');

:root {
  --navy: #18233f;
  --blue: #5269d9;
  --blue-dark: #4056c2;
  --background: #f7f8fc;
  --white: #ffffff;
  --text: #27324b;
  --muted: #8790a5;
  --border: #e9ebf2;
  --light-blue: #eef1ff;
  --green: #39856a;
  --shadow: 0 8px 30px rgba(24, 35, 63, 0.04);
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: var(--background);
  color: var(--text);
  font-family: 'DM Sans', sans-serif;
}

.topbar {
  height: 76px;
  padding: 0 max(6%, calc((100% - 1120px) / 2));
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--white);
  border-bottom: 1px solid var(--border);
}

.logo {
  color: var(--navy);
  font-family: 'Manrope', sans-serif;
  font-size: 21px;
  font-weight: 800;
  text-decoration: none;
  letter-spacing: -0.7px;
}

.back-link {
  color: var(--muted);
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  transition: color 0.2s;
}

.back-link:hover {
  color: var(--blue);
}

.container {
  width: min(900px, 88%);
  margin: 0 auto;
  padding: 55px 0 75px;
}

.page-heading {
  margin-bottom: 32px;
}

.eyebrow {
  margin: 0;
  color: var(--blue);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1.5px;
}

.page-heading h1 {
  margin: 12px 0 8px;
  color: var(--navy);
  font-family: 'Manrope', sans-serif;
  font-size: 38px;
  font-weight: 800;
  letter-spacing: -1.3px;
}

.page-heading > p:last-child {
  margin: 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.6;
}

/* TOPIC CARD */

.topic-card,
.practice-card {
  background: var(--white);
  border: 1px solid var(--border);
  border-radius: 20px;
  box-shadow: var(--shadow);
}

.topic-card {
  padding: 32px;
  margin-bottom: 22px;
}

.topic-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.topic-label {
  color: var(--blue);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1.3px;
}

.level {
  padding: 7px 12px;
  background: var(--light-blue);
  color: var(--blue);
  border-radius: 20px;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.topic-card h2 {
  max-width: 650px;
  margin: 24px 0 12px;
  color: var(--navy);
  font-family: 'Manrope', sans-serif;
  font-size: 27px;
  line-height: 1.35;
  letter-spacing: -0.5px;
}

.topic-description {
  margin: 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.7;
}

.task-box {
  margin-top: 24px;
  padding: 19px 21px;
  background: #f5f6ff;
  border: 1px solid #e9ecff;
  border-radius: 13px;
}

.task-box strong {
  color: var(--navy);
  font-size: 13px;
}

.task-box p {
  margin: 7px 0 0;
  color: #56617d;
  font-size: 13px;
  line-height: 1.7;
}

/* PRACTICE CARD */

.practice-card {
  padding: 32px;
}

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
}

.section-heading h2 {
  margin: 9px 0 0;
  color: var(--navy);
  font-family: 'Manrope', sans-serif;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.4px;
}

.record-status {
  padding: 8px 13px;
  background: #f0f1f5;
  color: var(--muted);
  border-radius: 20px;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

/* TIMER */

.timer {
  margin-top: 38px;
  color: var(--navy);
  font-family: 'Manrope', sans-serif;
  font-size: 68px;
  font-weight: 800;
  letter-spacing: -2px;
  line-height: 1.1;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.timer-caption {
  margin: 9px 0 0;
  color: var(--muted);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.8px;
  text-align: center;
}

/* BUTTONS */

.controls {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 11px;
  margin: 29px 0 39px;
}

button {
  min-height: 44px;
  padding: 12px 20px;
  border: 1px solid transparent;
  border-radius: 11px;
  font-family: 'DM Sans', sans-serif;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s, color 0.2s;
}

.primary-btn,
#analyzeBtn {
  background: var(--blue);
  color: white;
}

.primary-btn:hover,
#analyzeBtn:hover {
  background: var(--blue-dark);
}

.secondary-btn {
  background: #f1f2f6;
  color: var(--navy);
}

.secondary-btn:hover {
  background: #e8eaf2;
}

.text-btn {
  background: transparent;
  color: var(--muted);
}

.text-btn:hover {
  background: #f5f6fa;
  color: var(--navy);
}

button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* TRANSCRIPT */

.transcript-section {
  padding-top: 27px;
  border-top: 1px solid var(--border);
}

.transcript-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.transcript-heading h3 {
  margin: 0;
  color: var(--navy);
  font-family: 'Manrope', sans-serif;
  font-size: 16px;
  font-weight: 800;
}

.transcript-heading span {
  color: var(--muted);
  font-size: 12px;
}

textarea {
  display: block;
  width: 100%;
  min-height: 165px;
  margin-top: 14px;
  padding: 17px;
  resize: vertical;
  border: 1px solid var(--border);
  border-radius: 13px;
  outline: none;
  background: #fcfcfe;
  color: var(--text);
  font-family: 'DM Sans', sans-serif;
  font-size: 14px;
  line-height: 1.75;
  transition: border-color 0.2s, box-shadow 0.2s;
}

textarea::placeholder {
  color: #a3aabc;
}

textarea:focus {
  border-color: var(--blue);
  box-shadow: 0 0 0 3px rgba(82, 105, 217, 0.09);
}

/* SESSION SUMMARY */

.result-section {
  margin-top: 24px;
  padding: 21px;
  background: #f8f9fc;
  border: 1px solid var(--border);
  border-radius: 13px;
}

.result-section h3 {
  margin: 0 0 9px;
  color: var(--navy);
  font-family: 'Manrope', sans-serif;
  font-size: 15px;
  font-weight: 800;
}

.result-section p {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.7;
}

/* AI ANALYSIS */

.analysis-details {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 13px;
  margin-top: 25px;
  padding-top: 25px;
  border-top: 1px solid var(--border);
}

.analysis-details h2 {
  grid-column: 1 / -1;
  margin: 0 0 8px;
  color: var(--navy);
  font-family: 'Manrope', sans-serif;
  font-size: 23px;
  font-weight: 800;
}

.analysis-details h3 {
  grid-column: 1 / -1;
  margin: 17px 0 0;
  color: var(--navy);
  font-family: 'Manrope', sans-serif;
  font-size: 16px;
  font-weight: 800;
}

.analysis-details p {
  margin: 0;
  color: #68738a;
  font-size: 13px;
  line-height: 1.75;
  overflow-wrap: anywhere;
}

.analysis-details ul {
  grid-column: 1 / -1;
  margin: 0;
  padding-left: 21px;
  color: #68738a;
  font-size: 13px;
  line-height: 1.8;
}

.analysis-details li {
  padding-left: 3px;
  margin-bottom: 5px;
}

.analysis-details h3 + p {
  grid-column: 1 / -1;
}

.analysis-metric {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 18px;
  background: #f7f8fc;
  border: 1px solid var(--border);
  border-radius: 12px;
}

.analysis-metric span {
  color: var(--muted);
  font-size: 12px;
}

.analysis-metric strong {
  color: var(--navy);
  font-size: 20px;
}

.analysis-good {
  color: var(--green);
  font-size: 14px;
}

.analysis-missing {
  color: var(--muted);
  font-size: 14px;
}

.analysis-note {
  grid-column: 1 / -1;
  padding: 14px;
  background: var(--light-blue);
  border-radius: 10px;
  color: #56617d;
  font-size: 12px;
  line-height: 1.7;
}

.transcript-original,
.transcript-corrected {
  grid-column: 1 / -1;
  padding: 16px;
  background: #f7f8fc;
  border: 1px solid var(--border);
  border-radius: 11px;
  white-space: pre-wrap;
}

.transcript-corrected {
  background: #f3f6ff;
  border-color: #e4e9ff;
}

/* FOOTER */

footer {
  padding: 25px;
  border-top: 1px solid var(--border);
  color: var(--muted);
  font-size: 12px;
  text-align: center;
}

/* RESPONSIVE */

@media (max-width: 600px) {
  .topbar {
    height: 65px;
    padding: 0 5%;
  }

  .logo {
    font-size: 19px;
  }

  .container {
    width: 90%;
    padding: 35px 0 50px;
  }

  .page-heading {
    margin-bottom: 25px;
  }

  .page-heading h1 {
    font-size: 30px;
  }

  .topic-card,
  .practice-card {
    padding: 22px;
    border-radius: 16px;
  }

  .topic-card h2 {
    margin-top: 20px;
    font-size: 23px;
  }

  .section-heading h2 {
    font-size: 17px;
  }

  .timer {
    margin-top: 32px;
    font-size: 57px;
  }

  .controls {
    flex-direction: column;
    align-items: stretch;
    margin-bottom: 30px;
  }

  .controls button {
    width: 100%;
  }

  .transcript-heading {
    align-items: flex-start;
  }

  textarea {
    min-height: 145px;
  }

  .analysis-details {
    grid-template-columns: 1fr;
  }

  .analysis-details h2,
  .analysis-details h3,
  .analysis-details ul,
  .analysis-note {
    grid-column: 1;
  }
}
