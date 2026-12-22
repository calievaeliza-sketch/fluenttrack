
:root {
  --ivory: #f5f0e6;
  --paper: #fffdf8;
  --forest: #344b3c;
  --pine: #263c30;
  --sage: #84917a;
  --sage-light: #e8eadf;
  --burgundy: #702f40;
  --rose: #d9b9b8;
  --text: #303b32;
  --muted: #85877e;
  --line: #e7e1d5;
  --white: #ffffff;
  --serif: "Playfair Display", Georgia, serif;
  --sans: "DM Sans", Arial, sans-serif;
}

* {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  margin: 0;
  background:
    radial-gradient(ellipse at 8% 20%, rgba(217,185,184,.13), transparent 28%),
    var(--ivory);
  color: var(--text);
  font-family: var(--sans);
  -webkit-font-smoothing: antialiased;
}

a {
  color: inherit;
  text-decoration: none;
}

button {
  font: inherit;
}

.site-header {
  min-height: 78px;
  padding: 0 7%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 28px;
  background: rgba(255,253,248,.94);
  border-bottom: 1px solid var(--line);
  position: relative;
  z-index: 5;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 11px;
  color: var(--forest);
  font-family: var(--serif);
  font-size: 23px;
  font-weight: 700;
  white-space: nowrap;
}

.brand-period {
  color: var(--burgundy);
}

.brand-mark {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border: 1px solid var(--sage);
  border-radius: 50%;
  color: var(--burgundy);
  font-family: var(--serif);
  font-size: 21px;
  font-style: italic;
}

.main-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 27px;
}

.nav-link {
  position: relative;
  padding: 30px 0;
  color: #777a70;
  font-size: 11px;
  font-weight: 600;
  transition: color .2s ease;
}

.nav-link:hover,
.nav-link.active {
  color: var(--forest);
}

.nav-link.active::after {
  position: absolute;
  right: 0;
  bottom: 20px;
  left: 0;
  height: 2px;
  background: var(--burgundy);
  content: "";
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.account-link,
.language-button {
  padding: 10px 14px;
  border: 1px solid var(--line);
  border-radius: 3px;
  background: transparent;
  color: var(--forest);
  font-size: 11px;
  font-weight: 700;
  transition: .2s ease;
}

.account-link:hover {
  background: var(--forest);
  border-color: var(--forest);
  color: white;
}

.language-button {
  cursor: pointer;
}

.language-button:hover {
  background: var(--sage-light);
}

.dashboard {
  width: min(1160px, 88%);
  margin: 0 auto;
}

.welcome-row {
  padding: 47px 0 34px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 30px;
}

.eyebrow {
  margin: 0 0 12px;
  color: var(--burgundy);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 2.1px;
  line-height: 1.7;
}

.welcome-row h1 {
  max-width: 690px;
  margin: 0;
  color: var(--forest);
  font-family: var(--serif);
  font-size: clamp(30px, 4vw, 45px);
  font-weight: 500;
  line-height: 1.2;
}

.welcome-row h1 em,
.diagnostic-copy h2 em {
  color: var(--burgundy);
  font-weight: 500;
}

.welcome-description {
  max-width: 580px;
  margin: 13px 0 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.8;
}

.welcome-stamp {
  width: 112px;
  height: 112px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1px solid #c8bda9;
  border-radius: 50%;
  color: var(--forest);
  transform: rotate(8deg);
}

.stamp-flower {
  color: var(--burgundy);
  font-size: 17px;
}

.stamp-small,
.stamp-caption {
  color: var(--sage);
  font-size: 7px;
  font-weight: 700;
  letter-spacing: 1.5px;
}

.welcome-stamp strong {
  font-family: var(--serif);
  font-size: 23px;
  font-weight: 500;
}

.hero {
  position: relative;
  min-height: 430px;
  padding: 55px 7%;
  display: grid;
  grid-template-columns: 1.15fr .85fr;
  align-items: center;
  overflow: hidden;
  background:
    radial-gradient(circle at 80% 45%, rgba(132,145,122,.25), transparent 30%),
    var(--forest);
  color: var(--paper);
  box-shadow: 0 18px 45px rgba(38,60,48,.10);
}

.hero::before,
.hero::after {
  position: absolute;
  border: 1px solid rgba(255,255,255,.09);
  border-radius: 50%;
  content: "";
}

.hero::before {
  width: 520px;
  height: 520px;
  top: -270px;
  left: -160px;
}

.hero::after {
  width: 390px;
  height: 390px;
  right: -130px;
  bottom: -260px;
}

.hero-content {
  position: relative;
  z-index: 2;
}

.hero-kicker {
  display: flex;
  align-items: center;
  gap: 9px;
  color: #d6cdb8;
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 1.8px;
}

.live-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--rose);
  box-shadow: 0 0 0 4px rgba(217,185,184,.13);
}

.hero h2 {
  margin: 25px 0 17px;
  color: var(--paper);
  font-family: var(--serif);
  font-size: clamp(43px, 5vw, 64px);
  font-weight: 500;
  line-height: 1.08;
}

.hero h2 em {
  color: #d9b9b8;
  font-weight: 500;
}

.hero-content > p {
  max-width: 470px;
  margin: 0;
  color: #d1d9cf;
  font-size: 12px;
  line-height: 1.9;
}

.hero-actions {
  margin-top: 26px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 22px;
}

.primary-button {
  min-height: 45px;
  padding: 13px 19px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--burgundy);
  border-radius: 2px;
  background: var(--burgundy);
  color: white;
  font-size: 10px;
  font-weight: 700;
  transition: .2s ease;
}

.primary-button:hover {
  background: #854052;
  border-color: #854052;
  transform: translateY(-2px);
}

.hero-text-link {
  color: #e2d9c9;
  font-size: 10px;
  font-weight: 600;
  border-bottom: 1px solid rgba(226,217,201,.5);
  padding-bottom: 5px;
}

.hero-bottom-note {
  margin-top: 44px;
  display: flex;
  align-items: center;
  gap: 10px;
  color: #c1cbbb;
  font-size: 7px;
  font-weight: 700;
  letter-spacing: 1.2px;
}

.hero-bottom-note > span:first-child {
  color: var(--rose);
  font-family: var(--serif);
  font-size: 14px;
}

.hero-note-line {
  width: 35px;
  height: 1px;
  background: rgba(255,255,255,.35);
}

.hero-visual {
  position: relative;
  min-height: 320px;
  display: grid;
  place-items: center;
}

.visual-orbit {
  position: absolute;
  border: 1px solid rgba(233,225,207,.28);
  border-radius: 50%;
}

.orbit-one {
  width: 300px;
  height: 300px;
}

.orbit-two {
  width: 245px;
  height: 245px;
  border-style: dashed;
  opacity: .55;
}

.visual-paper {
  position: relative;
  z-index: 2;
  width: 210px;
  min-height: 255px;
  padding: 23px;
  display: flex;
  flex-direction: column;
  background: #f4eee2;
  box-shadow: 13px 18px 35px rgba(0,0,0,.2);
  transform: rotate(4deg);
}

.paper-topline,
.paper-bottom {
  color: #89917d;
  font-size: 7px;
  font-weight: 700;
  letter-spacing: 1.2px;
}

.paper-flower {
  margin-top: 15px;
  color: var(--burgundy);
  font-size: 26px;
}

.paper-quote {
  margin: 7px 0 15px;
  color: var(--forest);
  font-family: var(--serif);
  font-size: 29px;
  line-height: 1.14;
}

.paper-quote em {
  color: var(--burgundy);
}

.paper-rule {
  width: 38px;
  height: 1px;
  margin-bottom: 12px;
  background: var(--burgundy);
}

.visual-leaf {
  position: absolute;
  z-index: 3;
  color: var(--rose);
  font-family: var(--serif);
  font-size: 85px;
  line-height: 1;
}

.leaf-a {
  top: 5px;
  right: 2px;
  transform: rotate(25deg);
}

.leaf-b {
  bottom: 2px;
  left: 4px;
  transform: rotate(195deg);
}

.visual-spark {
  position: absolute;
  color: #d8c5a5;
}

.spark-a {
  top: 22px;
  left: 32px;
  font-size: 26px;
}

.spark-b {
  right: 12px;
  bottom: 45px;
  font-size: 22px;
}

.visual-tag {
  position: absolute;
  z-index: 4;
  right: -5px;
  bottom: 15px;
  padding: 12px 15px;
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--paper);
  color: var(--forest);
  box-shadow: 0 8px 25px rgba(0,0,0,.13);
  font-size: 7px;
  font-weight: 700;
  letter-spacing: 1px;
  line-height: 1.6;
  transform: rotate(-3deg);
}

.tag-icon {
  color: var(--burgundy);
  font-family: var(--serif);
  font-size: 22px;
}

.diagnostic-section {
  margin: 34px 0 66px;
  padding: 34px 4%;
  display: grid;
  grid-template-columns: 1.4fr .6fr;
  align-items: center;
  gap: 35px;
  background: #e9e9df;
  border: 1px solid #dedfd3;
  position: relative;
  overflow: hidden;
}

.diagnostic-section::after {
  position: absolute;
  right: 25%;
  bottom: -100px;
  width: 230px;
  height: 230px;
  border: 1px solid rgba(112,47,64,.12);
  border-radius: 50%;
  content: "";
}

.diagnostic-copy {
  position: relative;
  z-index: 1;
}

.diagnostic-copy h2 {
  max-width: 520px;
  margin: 0;
  color: var(--forest);
  font-family: var(--serif);
  font-size: clamp(28px, 3.4vw, 39px);
  font-weight: 500;
  line-height: 1.2;
}

.diagnostic-copy > p:not(.eyebrow) {
  max-width: 550px;
  margin: 13px 0 19px;
  color: #72796e;
  font-size: 11px;
  line-height: 1.8;
}

.diagnostic-button {
  min-height: 43px;
  padding: 13px 18px;
  display: inline-flex;
  align-items: center;
  background: var(--burgundy);
  color: white;
  font-size: 10px;
  font-weight: 700;
  transition: .2s ease;
}

.diagnostic-button:hover {
  background: #854052;
  transform: translateY(-2px);
}

.diagnostic-note {
  display: block;
  margin-top: 13px;
  color: #8b8e81;
  font-size: 9px;
}

.level-preview {
  position: relative;
  z-index: 1;
  min-height: 190px;
  padding: 21px;
  background: var(--paper);
  border: 1px solid #ded8cc;
  box-shadow: 7px 8px 0 rgba(52,75,60,.07);
}

.level-preview-top,
.level-preview-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--muted);
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 1.2px;
}

.level-star {
  color: var(--burgundy);
  font-size: 17px;
}

.level-placeholder {
  margin-top: 15px;
  color: var(--forest);
  font-family: var(--serif);
  font-size: 48px;
  line-height: 1;
}

.level-preview > p {
  margin: 8px 0 17px;
  color: var(--muted);
  font-size: 9px;
}

.level-divider {
  height: 1px;
  background: var(--line);
  margin-bottom: 13px;
}

.level-preview-bottom {
  color: #96988d;
  font-size: 8px;
  letter-spacing: .3px;
}

.overview-section,
.progress-section,
.recent-section {
  margin-bottom: 62px;
  scroll-margin-top: 25px;
}

.section-heading {
  margin-bottom: 22px;
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 20px;
}

.section-heading .eyebrow {
  margin-bottom: 7px;
}

.section-heading h2 {
  margin: 0;
  color: var(--forest);
  font-family: var(--serif);
  font-size: clamp(25px, 3vw, 32px);
  font-weight: 600;
}

.text-link {
  padding-bottom: 5px;
  border-bottom: 1px solid var(--rose);
  color: var(--burgundy);
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}

.text-link:hover {
  border-color: var(--burgundy);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
}

.stat-card {
  min-height: 160px;
  padding: 22px;
  background: var(--paper);
  border: 1px solid var(--line);
  transition: transform .2s ease, box-shadow .2s ease;
}

.stat-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 12px 25px rgba(52,75,60,.07);
}

.stat-card-dark {
  background: var(--burgundy);
  border-color: var(--burgundy);
}

.stat-icon {
  color: var(--burgundy);
  font-size: 20px;
}

.stat-card-dark .stat-icon {
  color: var(--rose);
}

.stat-label {
  margin: 14px 0 7px;
  color: var(--muted);
  font-size: 10px;
  font-weight: 600;
}

.stat-card-dark .stat-label {
  color: #e3c9cc;
}

.stat-card strong {
  display: block;
  color: var(--forest);
  font-family: var(--serif);
  font-size: 34px;
  font-weight: 600;
}

.stat-card-dark strong {
  color: white;
}

.stat-foot {
  display: block;
  margin-top: 5px;
  color: #a2a095;
  font-size: 9px;
}

.stat-card-dark .stat-foot {
  color: #d8b9be;
}

.content-grid {
  margin-bottom: 65px;
  display: grid;
  grid-template-columns: 1.25fr .75fr;
  gap: 15px;
}

.today-card {
  position: relative;
  min-height: 305px;
  padding: 29px 32px;
  overflow: hidden;
  background: var(--sage-light);
}

.today-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.small-label {
  color: var(--forest);
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 1.8px;
}

.today-number {
  color: var(--sage);
  font-size: 9px;
}

.today-decoration {
  position: absolute;
  top: 20px;
  right: 25px;
  color: rgba(112,47,64,.16);
  font-family: var(--serif);
  font-size: 85px;
  transform: rotate(-20deg);
}

.today-overline {
  position: relative;
  margin: 38px 0 8px;
  color: var(--burgundy);
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 1.5px;
}

.today-card h2 {
  position: relative;
  max-width: 430px;
  margin: 0 0 12px;
  color: var(--forest);
  font-family: var(--serif);
  font-size: 31px;
  font-weight: 600;
  line-height: 1.2;
}

.today-card > p:not(.today-overline) {
  position: relative;
  max-width: 440px;
  margin: 0;
  color: #70786d;
  font-size: 11px;
  line-height: 1.8;
}

.today-card .primary-button {
  margin-top: 18px;
}

.tip-card {
  position: relative;
  min-height: 305px;
  padding: 27px;
  overflow: hidden;
  background: var(--paper);
  border: 1px solid var(--line);
}

.tip-topline {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.tip-topline > span:last-child {
  color: var(--rose);
  font-size: 20px;
}

.tip-card .eyebrow {
  color: var(--burgundy);
  font-size: 8px;
}

.tip-quote {
  display: block;
  height: 42px;
  color: var(--rose);
  font-family: var(--serif);
  font-size: 65px;
  line-height: 1;
}

.tip-card h3 {
  position: relative;
  z-index: 1;
  max-width: 290px;
  margin: 10px 0;
  color: var(--forest);
  font-family: var(--serif);
  font-size: 23px;
  font-weight: 600;
  line-height: 1.3;
}

.tip-card p {
  position: relative;
  z-index: 1;
  color: var(--muted);
  font-size: 10px;
  line-height: 1.8;
}

.tip-signature {
  position: absolute;
  right: 25px;
  bottom: 18px;
  color: var(--burgundy);
  font-family: var(--serif);
  font-size: 13px;
  font-style: italic;
}

.tip-flower {
  position: absolute;
  right: 15px;
  bottom: 28px;
  color: rgba(217,185,184,.25);
  font-size: 75px;
}

.progress-panel {
  min-height: 115px;
  padding: 25px 30px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  background:
    radial-gradient(circle at 85% 0%, rgba(132,145,122,.18), transparent 25%),
    var(--pine);
  color: var(--paper);
}

.progress-message {
  display: flex;
  align-items: center;
  gap: 17px;
}

.progress-symbol {
  color: var(--rose);
  font-size: 28px;
}

.progress-message h3 {
  margin: 0 0 7px;
  font-family: var(--serif);
  font-size: 21px;
  font-weight: 500;
}

.progress-message p {
  max-width: 540px;
  margin: 0;
  color: #c5d0c5;
  font-size: 10px;
  line-height: 1.7;
}

.outline-button {
  min-height: 42px;
  padding: 12px 17px;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(255,255,255,.45);
  color: var(--paper);
  font-size: 10px;
  font-weight: 700;
  transition: .2s ease;
}

.outline-button:hover {
  background: rgba(255,255,255,.1);
}

.recent-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.recent-item {
  padding: 17px 21px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  background: var(--paper);
  border: 1px solid var(--line);
  transition: border-color .2s ease, transform .2s ease;
}

.recent-item:hover {
  border-color: #c7b7a5;
  transform: translateX(3px);
}

.recent-item h3 {
  margin: 0 0 6px;
  color: var(--forest);
  font-family: var(--serif);
  font-size: 16px;
  font-weight: 600;
}

.recent-meta {
  color: var(--muted);
  font-size: 9px;
}

.recent-score {
  color: var(--burgundy);
  font-family: var(--serif);
  font-size: 22px;
  white-space: nowrap;
}

.empty-state {
  padding: 33px 20px;
  text-align: center;
  background: var(--paper);
  border: 1px dashed #d9d2c5;
}

.empty-state span {
  color: var(--rose);
  font-family: var(--serif);
  font-size: 35px;
}

.empty-state p {
  margin: 10px 0 0;
  color: var(--muted);
  font-size: 11px;
}

.site-footer {
  min-height: 95px;
  padding: 23px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  border-top: 1px solid var(--line);
}

.footer-brand {
  font-size: 18px;
}

.footer-brand .brand-mark {
  width: 29px;
  height: 29px;
  font-size: 17px;
}

.site-footer p,
.site-footer > span {
  color: var(--muted);
  font-size: 9px;
}

@media (max-width: 1000px) {
  .site-header {
    padding: 16px 5%;
    flex-wrap: wrap;
  }

  .main-nav {
    order: 3;
    width: 100%;
    justify-content: center;
    gap: 22px;
  }

  .nav-link {
    padding: 10px 0;
  }

  .nav-link.active::after {
    bottom: 2px;
  }

  .dashboard {
    width: 90%;
  }

  .hero {
    padding: 45px 5%;
  }

  .visual-tag {
    right: -12px;
  }
}

@media (max-width: 700px) {
  .site-header {
    gap: 12px;
  }

  .brand {
    font-size: 20px;
  }

  .main-nav {
    justify-content: flex-start;
    gap: 19px;
    overflow-x: auto;
  }

  .nav-link {
    flex-shrink: 0;
    font-size: 10px;
  }

  .header-actions {
    margin-left: auto;
  }

  .account-link,
  .language-button {
    padding: 9px 10px;
  }

  .welcome-row {
    padding: 33px 0 25px;
  }

  .welcome-stamp {
    width: 83px;
    height: 83px;
  }

  .stamp-small,
  .stamp-caption {
    font-size: 6px;
  }

  .welcome-stamp strong {
    font-size: 18px;
  }

  .hero {
    grid-template-columns: 1fr;
    padding: 38px 27px 25px;
  }

  .hero h2 {
    font-size: 48px;
  }

  .hero-visual {
    min-height: 290px;
    margin-top: 10px;
  }

  .visual-tag {
    right: 0;
  }

  .diagnostic-section {
    grid-template-columns: 1fr;
    padding: 28px 24px;
    gap: 23px;
  }

  .level-preview {
    min-height: 165px;
  }

  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }

  .stat-card:last-child {
    grid-column: span 2;
  }

  .content-grid {
    grid-template-columns: 1fr;
    margin-bottom: 48px;
  }

  .today-card,
  .tip-card {
    min-height: 280px;
  }

  .progress-panel {
    align-items: flex-start;
    flex-direction: column;
  }

  .section-heading {
    align-items: flex-start;
  }

  .site-footer {
    align-items: flex-start;
    flex-direction: column;
    gap: 9px;
  }
}

@media (max-width: 420px) {
  .dashboard {
    width: 92%;
  }

  .welcome-row {
    align-items: flex-start;
  }

  .welcome-stamp {
    width: 67px;
    height: 67px;
  }

  .welcome-stamp strong {
    font-size: 15px;
  }

  .stamp-flower {
    font-size: 12px;
  }

  .stamp-small,
  .stamp-caption {
    font-size: 5px;
  }

  .welcome-row h1 {
    font-size: 29px;
  }

  .hero {
    padding: 32px 21px 20px;
  }

  .hero h2 {
    font-size: 41px;
  }

  .hero-actions {
    align-items: flex-start;
    flex-direction: column;
    gap: 14px;
  }

  .hero-bottom-note {
    flex-wrap: wrap;
    line-height: 1.6;
  }

  .visual-paper {
    width: 190px;
    min-height: 235px;
  }

  .paper-quote {
    font-size: 26px;
  }

  .diagnostic-copy h2 {
    font-size: 29px;
  }

  .stats-grid {
    gap: 8px;
  }

  .stat-card {
    min-height: 140px;
    padding: 15px;
  }

  .stat-card strong {
    font-size: 28px;
  }

  .section-heading h2 {
    font-size: 25px;
  }

  .today-card {
    padding: 24px 21px;
  }

  .today-card h2 {
    font-size: 27px;
  }

  .recent-item {
    padding: 14px;
  }
}
