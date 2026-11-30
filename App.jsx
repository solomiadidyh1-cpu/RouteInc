
import { useState } from "react";
import {
  ArrowRight,
  Accessibility,
  MapPin,
  Navigation,
  Route,
  ShieldCheck,
  Menu,
  X,
  MoveUpRight,
  ChevronDown,
} from "lucide-react";
import "./App.css";
import MapScreen from "./Map";

function MapPreview() {
  return (
    <div className="map-preview">
      <div className="map-top">
        <div className="map-live">
          <span className="live-dot" />
          ІНТЕРАКТИВНА КАРТА
        </div>
        <button className="map-expand" aria-label="Відкрити карту">
          <MoveUpRight size={18} />
        </button>
      </div>

      <div className="map-art">
        <svg
          viewBox="0 0 650 510"
          preserveAspectRatio="xMidYMid slice"
          className="map-svg"
        >
          <defs>
            <pattern
              id="mapGrid"
              width="38"
              height="38"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 38 0 L 0 0 0 38"
                fill="none"
                stroke="#d9dfd3"
                strokeWidth="0.7"
              />
            </pattern>
          </defs>

          <rect width="650" height="510" fill="#e9eee4" />
          <rect width="650" height="510" fill="url(#mapGrid)" />

          <path
            d="M-20 95 C100 120 150 35 250 90 S430 150 680 70"
            fill="none" stroke="#fff" strokeWidth="24"
          />
          <path
            d="M-20 95 C100 120 150 35 250 90 S430 150 680 70"
            fill="none" stroke="#d4d9cf" strokeWidth="1.5"
          />

          <path
            d="M80 -20 C130 110 60 220 160 300 S240 430 210 540"
            fill="none" stroke="#fff" strokeWidth="19"
          />
          <path
            d="M80 -20 C130 110 60 220 160 300 S240 430 210 540"
            fill="none" stroke="#d4d9cf" strokeWidth="1.5"
          />

          <path
            d="M360 -20 C320 100 410 190 350 290 S390 430 470 540"
            fill="none" stroke="#fff" strokeWidth="22"
          />
          <path
            d="M360 -20 C320 100 410 190 350 290 S390 430 470 540"
            fill="none" stroke="#d4d9cf" strokeWidth="1.5"
          />

          <path
            d="M-20 360 C100 320 200 390 300 340 S500 300 680 370"
            fill="none" stroke="#fff" strokeWidth="20"
          />
          <path
            d="M-20 360 C100 320 200 390 300 340 S500 300 680 370"
            fill="none" stroke="#d4d9cf" strokeWidth="1.5"
          />

          <path
            d="M500 -20 C470 100 550 180 500 270 S560 420 620 530"
            fill="none" stroke="#fff" strokeWidth="13"
          />

          <g fill="#dce7d4">
            <path d="M15 190 L90 165 L115 230 L40 255Z" />
            <path d="M220 15 L290 30 L275 75 L205 60Z" />
            <path d="M420 160 L490 130 L520 195 L450 220Z" />
            <path d="M260 410 L330 390 L350 455 L280 475Z" />
            <path d="M530 400 L620 380 L640 450 L560 475Z" />
          </g>

          <g fill="#d7d1c2" opacity=".8">
            <rect x="170" y="130" width="45" height="25" rx="4" />
            <rect x="225" y="145" width="65" height="25" rx="4" />
            <rect x="420" y="280" width="60" height="25" rx="4" />
            <rect x="120" y="390" width="45" height="25" rx="4" />
            <rect x="520" y="95" width="45" height="25" rx="4" />
          </g>

          <path
            d="M145 335 C190 285 205 255 275 265 S365 305 390 225 S465 155 505 180"
            fill="none"
            stroke="#b5d94a"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity=".35"
          />
          <path
            d="M145 335 C190 285 205 255 275 265 S365 305 390 225 S465 155 505 180"
            fill="none"
            stroke="#7b9e27"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1 0"
          />

          <circle cx="145" cy="335" r="13" fill="#242923" stroke="white" strokeWidth="4" />
          <circle cx="505" cy="180" r="13" fill="#b5d94a" stroke="white" strokeWidth="4" />

          <g fill="#747d70" fontSize="12" fontWeight="600">
            <text x="30" y="290">ГАЛИЦЬКИЙ РАЙОН</text>
            <text x="380" y="110">ЦЕНТР</text>
            <text x="430" y="420">ЛЬВІВ</text>
          </g>
        </svg>

        <div className="map-label start-label">
          <span className="label-dot dark-dot" />
          Початок маршруту
        </div>

        <div className="map-label end-label">
          <span className="label-dot lime-dot" />
          Пункт призначення
        </div>

        <div className="map-zoom">
          <button aria-label="Збільшити карту">+</button>
          <button aria-label="Зменшити карту">−</button>
        </div>
      </div>

      <div className="map-bottom">
        <div>
          <span className="map-bottom-label">ПРИКЛАД МАРШРУТУ</span>
          <strong>Львів, центральна частина</strong>
        </div>
        <div className="map-status">
          <span className="live-dot" />
          Демонстрація
        </div>
      </div>
    </div>
  );
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
const [showMap, setShowMap] = useState(false);

if (showMap) {
  return <MapScreen onBack={() => setShowMap(false)} />;
}
  const closeMenu = () => setMenuOpen(false);

  return (
    <main>
      <header className="header">
        <a href="#" className="brand" onClick={closeMenu}>
          <div className="brand-icon">
            <Accessibility size={25} strokeWidth={2.2} />
          </div>
          <span>
            inclusive<span className="brand-accent">.</span>
            <small>LVIV</small>
          </span>
        </a>

        <nav className={menuOpen ? "nav nav-open" : "nav"}>
          <a href="#about" onClick={closeMenu}>Про систему</a>
          <a href="#features" onClick={closeMenu}>Можливості</a>
          <a href="#how" onClick={closeMenu}>Як це працює</a>
          <a href="#contact" onClick={closeMenu}>Контакти</a>
        </nav>

        <a href="#route"   onClick={(event) => {
                    event.preventDefault();
                    setShowMap(true);
                  }}  className="header-button">
          Побудувати маршрут
          <ArrowRight size={17} />
        </a>

        <button
          className="mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Відкрити меню"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

      <section className="hero" id="about">
        <div className="hero-content">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            НОВИЙ ПОГЛЯД НА МОБІЛЬНІСТЬ
          </div>

          <h1>
            Місто без
            <br />
            бар'єрів<span className="hero-period">.</span>
            <br />
            <span className="hero-outline">Маршрут для кожного.</span>
          </h1>

          <p className="hero-description">
            Плануйте комфортні та доступні маршрути Львовом.
            Знаходьте шлях, який враховує ваші потреби,
            особливості пересування та міську інфраструктуру.
          </p>

          <div className="hero-actions">
            <a href="#route"
                  onClick={(event) => {
                    event.preventDefault();
                    setShowMap(true);
                  }} className="primary-button">
              Побудувати маршрут
              <ArrowRight size={19} />
            </a>
            <a href="#how" className="secondary-button">
              Як це працює
              <span className="play-icon">↗</span>
            </a>
          </div>

          <div className="hero-trust">
            <div className="trust-icon">
              <ShieldCheck size={19} />
            </div>
            <div>
              <strong>Доступність — пріоритет</strong>
              <span>Технології для комфортного пересування</span>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="visual-topline">
            <span>01 / ДОСТУПНА НАВІГАЦІЯ</span>
            <span>49°50' N · 24°01' E</span>
          </div>

          <MapPreview />

          <div className="floating-card">
            <div className="floating-icon">
              <Route size={21} />
            </div>
            <div>
              <span>РОЗУМНА МАРШРУТИЗАЦІЯ</span>
              <strong>Шлях з урахуванням потреб</strong>
            </div>
            <div className="floating-arrow">
              <ArrowRight size={18} />
            </div>
          </div>

          <div className="visual-caption">
            <span>ЛЬВІВ ТА ЛЬВІВСЬКА ОБЛАСТЬ</span>
            <span>ПРОСТІР ДЛЯ ВСІХ</span>
          </div>
        </div>

        <div className="hero-scroll">
          <span>ПРОКРУТІТЬ, ЩОБ ДІЗНАТИСЯ БІЛЬШЕ</span>
          <ChevronDown size={16} />
        </div>
      </section>

      <section className="features" id="features">
        <div className="section-heading">
          <span className="section-kicker">НАШ ПІДХІД</span>
          <h2>Місто має бути<br />доступним для всіх.</h2>
        </div>

        <div className="feature-grid">
          <article className="feature-card">
            <div className="feature-number">01</div>
            <div className="feature-icon"><MapPin /></div>
            <h3>Зрозуміла навігація</h3>
            <p>Зручний пошук адрес, об'єктів та точок призначення на карті.</p>
          </article>

          <article className="feature-card feature-highlight">
            <div className="feature-number">02</div>
            <div className="feature-icon"><Accessibility /></div>
            <h3>Доступність маршруту</h3>
            <p>Врахування перешкод, сходів, пандусів та особливостей покриття.</p>
          </article>

          <article className="feature-card">
            <div className="feature-number">03</div>
            <div className="feature-icon"><Navigation /></div>
            <h3>Розумний вибір</h3>
            <p>Пошук оптимального шляху з урахуванням індивідуальних потреб.</p>
          </article>
        </div>
      </section>

      <section className="route-cta" id="route">
        <div>
          <span className="section-kicker">ВАШ НАСТУПНИЙ КРОК</span>
          <h2>Свобода руху<br />починається з маршруту.</h2>
          <p>Ми працюємо над інструментом, який допоможе зробити пересування доступнішим.</p>
        </div>
        <a href="#contact" onClick={(event) => {
  event.preventDefault();
  setShowMap(true);
}} className="primary-button">
          Переглянути можливості
          <ArrowRight size={19} />
        </a>
      </section>

      <footer className="footer" id="contact">
        <a href="#" className="brand footer-brand">
          <div className="brand-icon">
            <Accessibility size={23} />
          </div>
          <span>inclusive<span className="brand-accent">.</span><small>LVIV</small></span>
        </a>
        <span>Інтелектуальна система планування інклюзивних маршрутів</span>
        <span>© 2026 Inclusive Lviv</span>
      </footer>
    </main>
  );
}

export default App;
