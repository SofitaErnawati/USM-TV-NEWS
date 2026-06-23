"""
config.py — Konfigurasi News Aggregator System
Berisi: password admin, CSS kustom Streamlit, dan konstanta sistem.
"""

# ─── Autentikasi Admin ────────────────────────────────────────────────
ADMIN_PASSWORD = "adminrtx123"

# ─── Kunci sesi Flask (untuk dashboard) ──────────────────────────────────────
FLASK_SECRET_KEY = "news-system-secret-key-2026-ganti-di-production"

# ─── Port Flask API ───────────────────────────────────────────────────────────
FLASK_PORT = 5001

# ─── Batas maksimal berita per portal ─────────────────────────────────────────
MAX_NEWS_PER_FETCH = 25

# ─── CSS kustom untuk tampilan Streamlit ─────────────────────────────────────
CUSTOM_CSS = """
<style>
/* Import Font & Icon agar seragam dengan Dashboard */
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
@import url('https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.css');

/* Global Font Settings */
html, body, [class*="st-"] {
    font-family: 'Plus Jakarta Sans', sans-serif;
}
.stApp {
    background-color: #F8F9FA;
}

/* Typography Headings */
h1, h2, h3, h4 {
    font-family: 'Outfit', sans-serif !important;
    font-weight: 800 !important;
    color: #1F2937 !important;
    letter-spacing: -0.3px;
}

/* Sidebar Customization */
[data-testid="stSidebar"] {
    background-color: #ffffff;
    border-right: 1px solid #E5E7EB;
}

/* Main Header */
.main-header {
    background: linear-gradient(135deg, #1e3c72, #2a5298);
    padding: 24px 32px;
    border-radius: 16px 16px 0 0;
    color: white;
    text-align: center;
    font-family: 'Outfit', sans-serif;
    font-size: 2rem;
    font-weight: 800;
    letter-spacing: -0.5px;
}

/* Custom Navigation Bar Container */
.navbar-box {
    background-color: #ffffff;
    padding: 6px 16px;
    border-radius: 0 0 16px 16px;
    border-bottom: 1px solid #E5E7EB;
    border-left: 1px solid #E5E7EB;
    border-right: 1px solid #E5E7EB;
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.05);
    margin-bottom: 30px;
}

/* Styling untuk tombol navigasi yang aktif / tidak aktif */
div.stButton > button[kind="secondary"].nav-active {
    background: #1e3c72 !important;
    color: white !important;
    border: 1px solid #1e3c72 !important;
    font-weight: 700 !important;
    border-radius: 8px !important;
    width: 100% !important;
}
div.stButton > button[kind="secondary"].nav-inactive {
    background: transparent !important;
    color: #4B5563 !important;
    border: 1px solid transparent !important;
    font-weight: 600 !important;
    border-radius: 8px !important;
    width: 100% !important;
}
div.stButton > button[kind="secondary"].nav-inactive:hover {
    background: #F1F3F5 !important;
    color: #1e3c72 !important;
}

/* Time Display Pill */
.time-wrapper {
    text-align: center;
    margin-bottom: 24px;
}
.time-display {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: #ffffff;
    border: 1px solid #E5E7EB;
    padding: 8px 20px;
    border-radius: 99px;
    color: #4B5563;
    font-size: 0.85rem;
    font-weight: 600;
    box-shadow: 0 4px 12px rgba(0,0,0,0.03);
}

/* Button Dashboard Link di Sidebar */
.dashboard-btn-wrapper { margin-top: 12px; }
.dashboard-link {
    display: block;
    background: linear-gradient(135deg, #1e3c72, #2a5298);
    color: white !important;
    text-align: center;
    padding: 12px 16px;
    border-radius: 10px;
    font-weight: 700;
    font-size: 14px;
    text-decoration: none !important;
    transition: opacity 0.2s;
    box-shadow: 0 4px 12px rgba(30, 60, 114, 0.15);
}
.dashboard-link:hover { opacity: 0.9; color: white !important; transform: translateY(-1px); }

/* Primary Button (Tarik Berita) */
div.stButton > button[kind="primary"] {
    background: linear-gradient(135deg, #1e3c72, #2a5298) !important;
    color: white !important;
    border: none !important;
    border-radius: 10px !important;
    padding: 12px 24px !important;
    font-weight: 700 !important;
    box-shadow: 0 8px 20px rgba(30, 60, 114, 0.2) !important;
    transition: all 0.2s ease !important;
}
div.stButton > button[kind="primary"]:hover {
    transform: translateY(-2px) !important;
    box-shadow: 0 12px 24px rgba(30, 60, 114, 0.3) !important;
}

/* News Cards (Aktivitas Terkini Style) */
.news-card {
    background-color: #ffffff;
    padding: 20px;
    border-radius: 14px;
    border-left: 5px solid #1e3c72;
    border-top: 1px solid #E5E7EB;
    border-right: 1px solid #E5E7EB;
    border-bottom: 1px solid #E5E7EB;
    box-shadow: 0 4px 12px rgba(0,0,0,0.03);
    margin-bottom: 12px;
}
.news-title {
    font-family: 'Outfit', sans-serif;
    font-size: 1.1rem;
    font-weight: 700;
    color: #1F2937;
    margin-bottom: 12px;
    line-height: 1.4;
}
.news-meta {
    font-size: 0.8rem; 
    color: #6B7280; 
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px dashed #E5E7EB;
    padding-top: 12px;
    margin-top: 12px;
}
.news-meta a {
    color: #1e3c72;
    text-decoration: none;
    font-weight: 700;
    background: rgba(30, 60, 114, 0.08);
    padding: 4px 14px;
    border-radius: 99px;
}

/* Info Box / Info Sistem Style */
.info-card-custom {
    background: white;
    padding: 24px;
    border-radius: 14px;
    border: 1px solid #E5E7EB;
    box-shadow: 0 4px 12px rgba(0,0,0,0.03);
    margin-bottom: 16px;
}
</style>
"""