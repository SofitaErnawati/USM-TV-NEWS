"""
backend.py — Logika backend USM TV News System
Berisi:
  • Manajemen database RSS (load/save rss_data.json)
  • Filter & pembersihan judul berita
  • Scraping RSS feed (get_news_data)
  • Kalkulasi statistik portal untuk Dashboard API (Waktu Terpola Jam & Menit)
"""

import feedparser
import re
import cloudscraper
import json
import os
import calendar
from datetime import datetime, timezone

def load_rss_db():
    """Memuat daftar portal dari file rss_data.json."""
    if os.path.exists('rss_data.json'):
        with open('rss_data.json', 'r') as f:
            return json.load(f)
    return {
        "antaranews": "https://www.antaranews.com/rss/top-news.xml",
        "detik":      "https://news.detik.com/rss"
    }


def save_rss_db(data):
    """Menyimpan daftar portal ke file rss_data.json."""
    with open('rss_data.json', 'w') as f:
        json.dump(data, f, indent=4, ensure_ascii=False)


def is_informative_title(title):
    if '?' in title or '!' in title:
        return False
    title_lower = title.lower()
    if re.match(r'^\d+\s+(ide|cara|fakta|tips|alasan|potret|langkah|rekomendasi|hal)\b', title_lower):
        return False
    blacklisted_words = [
        "simak", "intip", "begini", "ternyata", "fakta", "wow", "potret", "detik-detik",
        "berikut", "cara", "tips", "trik", "daftar", "rincian", "jadwal", "link", "unduh",
        "video", "foto", "segini", "sinopsis", "hikmah", "jejak", "profil", "rekomendasi",
        "review", "alasan", "makna", "arti", "deretan", "sejarah", "mengenal", "mitos",
        "heboh", "viral", "geger", "gempar", "nongkrong", "ngeri", "kepergok"
    ]
    for word in blacklisted_words:
        if re.search(r'\b' + word + r'\b', title_lower):
            return False
    if len(title.split()) < 5:
        return False
    return True

def clean_prefix(title):
    text = re.sub(r'\[.*?\]|【.*?】|\(.*\)', '', title)
    text = re.sub(r'^[A-Za-z\s]{2,30}\s*-\s+', '', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def paraphrase_title(title):
    replacements = {
        r'\bkena\b':    'terkena',
        r'\bbodoh\b':   'kurang pandai',
        r'\bbikin\b':   'membuat',
        r'\bcuma\b':    'hanya',
        r'\bnumpuk\b':  'menumpuk',
        r'\bkasih\b':   'memberi'
    }
    for pattern, replacement in replacements.items():
        title = re.sub(pattern, replacement, title, flags=re.IGNORECASE)
    return title


# ═══════════════════════════════════════════════════════════════════════════════
# BAGIAN 3 — KONFIGURASI SCRAPER & SCRAPING UTAMA
# ═══════════════════════════════════════════════════════════════════════════════

def get_robust_scraper():
    """Membuat scraper yang menyamar sebagai browser asli agar tidak diblokir portal."""
    return cloudscraper.create_scraper(
        browser={
            'browser': 'chrome',
            'platform': 'windows',
            'desktop': True
        }
    )

def get_news_data(source):
    scraper = get_robust_scraper()
    results = []
    rss_db  = load_rss_db()
    sources_to_fetch = list(rss_db.keys()) if source == "Acak (Campuran)" else [source]

    # Header tambahan agar terlihat lebih kredibel di mata server berita
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8'
    }

    all_entries = []
    for src in sources_to_fetch:
        url = rss_db.get(src)
        if not url:
            continue
        try:
            # Timeout dinaikkan menjadi 15 detik
            response = scraper.get(url, timeout=15, headers=headers)
            if response.status_code == 200:
                feed = feedparser.parse(response.content)
                for entry in feed.entries:
                    sort_time = 0
                    if hasattr(entry, 'published_parsed') and entry.published_parsed:
                        sort_time = calendar.timegm(entry.published_parsed)
                    elif hasattr(entry, 'updated_parsed') and entry.updated_parsed:
                        sort_time = calendar.timegm(entry.updated_parsed)
                    all_entries.append((entry, src, sort_time))
        except Exception as e:
            print(f"[Scraper Warning] Gagal mengambil data dari {src}: {e}")
            pass

    all_entries.sort(key=lambda x: x[2], reverse=True)

    for entry, src, _ in all_entries:
        judul_asli = entry.title
        if is_informative_title(judul_asli):
            judul_bersih = paraphrase_title(clean_prefix(judul_asli))
            if judul_bersih:
                judul_bersih = judul_bersih[0].upper() + judul_bersih[1:]
                judul_bersih = judul_bersih.rstrip(".'\"")

            waktu_terbit = getattr(entry, 'published', getattr(entry, 'updated', 'Waktu tidak terdeteksi'))
            results.append({
                "title_display": judul_asli,
                "title_rtx":     judul_bersih,
                "link":          getattr(entry, 'link', '#'),
                "published":     waktu_terbit
            })
        if len(results) == 25:
            break

    return results


# ═══════════════════════════════════════════════════════════════════════════════
# BAGIAN 4 — FUNGSI STATISTIK UNTUK DASHBOARD
# ═══════════════════════════════════════════════════════════════════════════════

PORTAL_COLORS = {
    "antaranews":   "#3a8ef6",
    "tribun jateng":"#06b6d4",
    "republika":    "#a855f7",
    "cnn indonesia":"#f5a623",
    "tempo":        "#22c55e",
    "detik":        "#e83a5a",
    "sindonews":    "#8b5cf6",
}

PORTAL_ICONS = {
    "antaranews":   "🏛️",
    "tribun jateng":"🗞️",
    "republika":    "📜",
    "cnn indonesia":"📡",
    "tempo":        "⏱️",
    "detik":        "📰",
    "sindonews":    "📢",
}

_stats_cache = {}


def _count_articles_from_feed(url, scraper, max_articles=200):
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8'
        }
        # Timeout dinaikkan ke 15 detik agar koneksi lambat dari portal tetap tertangkap
        response = scraper.get(url, timeout=15, headers=headers)
        
        if response.status_code != 200:
            return 0, None, None

        feed = feedparser.parse(response.content)
        entries = feed.entries[:max_articles]

        timestamps = []
        for entry in entries:
            ts = None
            if hasattr(entry, 'published_parsed') and entry.published_parsed:
                ts = calendar.timegm(entry.published_parsed)
            elif hasattr(entry, 'updated_parsed') and entry.updated_parsed:
                ts = calendar.timegm(entry.updated_parsed)
            if ts:
                timestamps.append(ts)

        timestamps.sort(reverse=True)

        avg_interval = None
        if len(timestamps) >= 2:
            diffs = [(timestamps[i] - timestamps[i+1]) / 60
                     for i in range(min(len(timestamps)-1, 10))]
            diffs_positive = [d for d in diffs if 0 < d < 1440]
            if diffs_positive:
                avg_interval = round(sum(diffs_positive) / len(diffs_positive))

        newest_ts = timestamps[0] if timestamps else None
        return len(entries), newest_ts, avg_interval

    except Exception as e:
        print(f"[Stat Warning] Gagal memeriksa statistik url {url}: {e}")
        return 0, None, None


def get_dashboard_stats():
    global _stats_cache
    scraper  = get_robust_scraper() # Memanggil scraper yang sudah disamarkan
    rss_db   = load_rss_db()
    portals  = []
    total    = 0

    for name, url in rss_db.items():
        key = name.lower()
        count, newest_ts, avg_interval = _count_articles_from_feed(url, scraper)

        if newest_ts:
            diff_sec = datetime.now(timezone.utc).timestamp() - newest_ts
            diff_sec = max(0, diff_sec) 
            
            if diff_sec < 120:
                last_update = "Baru saja"
            elif diff_sec < 3600:
                last_update = f"{int(diff_sec // 60)} menit lalu"
            elif diff_sec < 86400:
                hours = int(diff_sec // 3600)
                minutes = int((diff_sec % 3600) // 60)
                if minutes > 0:
                    last_update = f"{hours} jam {minutes} menit lalu"
                else:
                    last_update = f"{hours} jam lalu"
            else:
                last_update = f"{int(diff_sec // 86400)} hari lalu"
        else:
            last_update = "Tidak terdeteksi"

        if avg_interval is None:
            status = "slow"
        elif avg_interval <= 15:
            status = "active"
        elif avg_interval <= 30:
            status = "moderate"
        else:
            status = "slow"

        prev_count = _stats_cache.get(key, count)
        diff       = count - prev_count
        if diff > 1:    trend_dir, trend_pct = "up", f"+{diff}"
        elif diff < -1: trend_dir, trend_pct = "down", str(diff)
        else:           trend_dir, trend_pct = "flat", "~"

        _stats_cache[key] = count
        total += count

        if avg_interval is None:
            avg_str = "N/A"
        elif avg_interval < 60:
            avg_str = f"{avg_interval} mnt"
        else:
            hrs = avg_interval // 60
            mns = avg_interval % 60
            if mns > 0:
                avg_str = f"{hrs} jam {mns} mnt"
            else:
                avg_str = f"{hrs} jam"

        portals.append({
            "key":              key,
            "label":            name.title(),
            "url":              url,
            "color":            PORTAL_COLORS.get(key, "#6b7a96"),
            "icon":             PORTAL_ICONS.get(key, "📰"),
            "today_articles":   count,
            "last_update":      last_update,
            "avg_interval_min": avg_interval,
            "avg_interval_str": avg_str,
            "status":           status,
            "trend_direction":  trend_dir,
            "trend_pct":        trend_pct,
        })

    portals.sort(key=lambda p: p["today_articles"], reverse=True)

    return {
        "generated_at":  datetime.now().strftime("%d %b %Y %H:%M:%S WIB"),
        "total_articles": total,
        "total_portals":  len(portals),
        "top_portal":     portals[0]["label"] if portals else "-",
        "portals":        portals,
    }