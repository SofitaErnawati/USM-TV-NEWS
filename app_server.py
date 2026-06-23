"""
Server Flask API & Dashboard Terpadu USM TV
Berisi API untuk Statistik, Manajemen User, dan RTX Generator.
"""

from flask import Flask, jsonify, request, session, send_from_directory
from flask_cors import CORS
import backend as api
import config
import os
import json
import hashlib
import functools

app = Flask(__name__, static_folder="static", static_url_path="/static")
app.secret_key = config.FLASK_SECRET_KEY

# Menambahkan IP lokal agar tidak terjadi masalah CORS saat diakses via jaringan LAN
CORS(app, supports_credentials=True, origins=[
    "http://localhost:5001", 
    "http://127.0.0.1:5001", 
    "http://192.168.100.204:5001",
    "null"
])

# ─────────────────────────────────────────────────────────────
# MANAJEMEN AKUN PENGGUNA (users.json)
# ─────────────────────────────────────────────────────────────
USERS_FILE = "users.json"

def _hash_password(password: str) -> str:
    """Hash password menggunakan SHA-256."""
    return hashlib.sha256(password.encode()).hexdigest()

def load_users() -> dict:
    if os.path.exists(USERS_FILE):
        with open(USERS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    default_users = {
        "admin": {
            "password": _hash_password(config.ADMIN_PASSWORD),
            "role": "admin",
            "full_name": "Administrator",
            "created_at": "sistem"
        }
    }
    save_users(default_users)
    return default_users

def save_users(users: dict):
    with open(USERS_FILE, "w", encoding="utf-8") as f:
        json.dump(users, f, indent=4, ensure_ascii=False)

# ─────────────────────────────────────────────────────────────
# DECORATOR AKSES
# ─────────────────────────────────────────────────────────────
def login_required(f):
    @functools.wraps(f)
    def decorated(*args, **kwargs):
        if not session.get("username"):
            return jsonify({"error": "Unauthorized", "message": "Login diperlukan"}), 401
        return f(*args, **kwargs)
    return decorated

def admin_required(f):
    @functools.wraps(f)
    def decorated(*args, **kwargs):
        if session.get("role") != "admin":
            return jsonify({"error": "Forbidden", "message": "Akses hanya untuk Admin"}), 403
        return f(*args, **kwargs)
    return decorated

# ─────────────────────────────────────────────────────────────
# AUTENTIKASI & PROFIL
# ─────────────────────────────────────────────────────────────
@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    username  = data.get("username", "").strip().lower()
    password  = data.get("password", "")

    users = load_users()
    user  = users.get(username)

    if user and user["password"] == _hash_password(password):
        session["username"]  = username
        session["role"]      = user["role"]
        session["full_name"] = user.get("full_name", username)
        return jsonify({
            "success":   True,
            "message":   "Login berhasil",
            "user":      username,
            "role":      user["role"],
            "full_name": user.get("full_name", username)
        })
    return jsonify({"success": False, "message": "Username atau password salah"}), 401

@app.route("/api/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({"success": True, "message": "Logout berhasil"})

@app.route("/api/auth/status", methods=["GET"])
def auth_status():
    return jsonify({
        "is_logged_in": bool(session.get("username")),
        "is_admin":     session.get("role") == "admin",
        "user":         session.get("username"),
        "role":         session.get("role"),
        "full_name":    session.get("full_name")
    })

# API Baru: Ganti Password Mandiri untuk User
@app.route("/api/user/password", methods=["PUT", "POST"])
@login_required
def user_change_password():
    data = request.get_json(silent=True) or {}
    old_pass = data.get("old_password", "").strip()
    new_pass = data.get("new_password", "").strip()

    if not old_pass or not new_pass:
        return jsonify({"success": False, "message": "Password lama dan baru wajib diisi"}), 400
    if len(new_pass) < 6:
        return jsonify({"success": False, "message": "Password baru minimal 6 karakter"}), 400

    username = session.get("username")
    users = load_users()
    user = users.get(username)

    if not user or user["password"] != _hash_password(old_pass):
        return jsonify({"success": False, "message": "Password lama yang dimasukkan salah"}), 401

    users[username]["password"] = _hash_password(new_pass)
    save_users(users)
    return jsonify({"success": True, "message": "Password berhasil diperbarui!"})

# ─────────────────────────────────────────────────────────────
# STATISTIK & PORTAL (publik setelah login)
# ─────────────────────────────────────────────────────────────
@app.route("/api/stats", methods=["GET"])
@login_required
def get_stats():
    try:
        return jsonify({"success": True, "data": api.get_dashboard_stats()})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route("/api/portals", methods=["GET"])
@login_required
def get_portals():
    rss_db  = api.load_rss_db()
    portals = [
        {
            "key":   k,
            "label": k.title(),
            "url":   v,
            "color": api.PORTAL_COLORS.get(k, "#6b7a96"),
            "icon":  api.PORTAL_ICONS.get(k, "📰")
        }
        for k, v in rss_db.items()
    ]
    return jsonify({"success": True, "data": portals, "total": len(portals)})

# ─────────────────────────────────────────────────────────────
# ADMIN: MANAJEMEN PORTAL RSS & AKUN
# ─────────────────────────────────────────────────────────────
@app.route("/api/admin/portals", methods=["POST"])
@login_required
@admin_required
def admin_add_portal():
    data = request.get_json(silent=True) or {}
    name = data.get("name", "").strip()
    url  = data.get("url",  "").strip()
    if not name or not url:
        return jsonify({"success": False, "message": "Nama dan URL wajib diisi"}), 400
    rss_db = api.load_rss_db()
    rss_db[name.lower()] = url
    api.save_rss_db(rss_db)
    return jsonify({"success": True, "message": f"Portal '{name}' berhasil ditambahkan"})

@app.route("/api/admin/portals/<portal_key>", methods=["DELETE"])
@login_required
@admin_required
def admin_delete_portal(portal_key):
    rss_db = api.load_rss_db()
    if portal_key in rss_db:
        del rss_db[portal_key]
        api.save_rss_db(rss_db)
        return jsonify({"success": True, "message": "Berhasil dihapus"})
    return jsonify({"success": False, "message": "Portal tidak ditemukan"}), 404

@app.route("/api/admin/users", methods=["GET"])
@login_required
@admin_required
def admin_list_users():
    users = load_users()
    result = [
        {
            "username":   uname,
            "full_name":  udata.get("full_name", uname),
            "role":       udata.get("role", "redaksi"),
            "created_at": udata.get("created_at", "-")
        }
        for uname, udata in users.items()
    ]
    return jsonify({"success": True, "data": result})

@app.route("/api/admin/users", methods=["POST"])
@login_required
@admin_required
def admin_create_user():
    data      = request.get_json(silent=True) or {}
    username  = data.get("username",  "").strip().lower()
    password  = data.get("password",  "").strip()
    full_name = data.get("full_name", "").strip()
    role      = data.get("role", "redaksi").strip()

    if not username or not password:
        return jsonify({"success": False, "message": "Username dan password wajib diisi"}), 400
    if role not in ("admin", "redaksi"):
        return jsonify({"success": False, "message": "Role harus 'admin' atau 'redaksi'"}), 400

    users = load_users()
    if username in users:
        return jsonify({"success": False, "message": f"Username '{username}' sudah digunakan"}), 400

    from datetime import datetime
    users[username] = {
        "password":   _hash_password(password),
        "role":       role,
        "full_name":  full_name or username,
        "created_at": datetime.now().strftime("%d %b %Y")
    }
    save_users(users)
    return jsonify({"success": True, "message": f"Akun '{username}' berhasil dibuat"})

@app.route("/api/admin/users/<username>", methods=["DELETE"])
@login_required
@admin_required
def admin_delete_user(username):
    if username == session.get("username"):
        return jsonify({"success": False, "message": "Tidak dapat menghapus akun sendiri"}), 400
    users = load_users()
    if username not in users:
        return jsonify({"success": False, "message": "Akun tidak ditemukan"}), 404
    del users[username]
    save_users(users)
    return jsonify({"success": True, "message": f"Akun '{username}' berhasil dihapus"})

@app.route("/api/admin/users/<username>/password", methods=["PUT"])
@login_required
@admin_required
def admin_reset_password(username):
    data     = request.get_json(silent=True) or {}
    new_pass = data.get("new_password", "").strip()
    if not new_pass or len(new_pass) < 6:
        return jsonify({"success": False, "message": "Password minimal 6 karakter"}), 400
    users = load_users()
    if username not in users:
        return jsonify({"success": False, "message": "Akun tidak ditemukan"}), 404
    users[username]["password"] = _hash_password(new_pass)
    save_users(users)
    return jsonify({"success": True, "message": f"Password akun '{username}' berhasil diperbarui"})

# ─────────────────────────────────────────────────────────────
# API RTX GENERATOR
# ─────────────────────────────────────────────────────────────
@app.route("/api/news", methods=["GET"])
@login_required
def fetch_rtx_news():
    source = request.args.get("source", "").strip()
    if not source:
        return jsonify({"success": False, "message": "Pilih portal terlebih dahulu"}), 400
    try:
        data = api.get_news_data(source)
        return jsonify({"success": True, "data": data})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

# ─────────────────────────────────────────────────────────────
# ROUTE HTML & ASET STATIS
# ─────────────────────────────────────────────────────────────
@app.route("/")
@app.route("/dashboard")
def serve_dashboard():
    return send_from_directory(
        os.path.join(os.path.dirname(__file__), "static", "dashboard"),
        "index.html"
    )

@app.route("/<path:filename>")
def serve_dashboard_assets(filename):
    dash_dir  = os.path.join(os.path.dirname(__file__), "static", "dashboard")
    file_path = os.path.join(dash_dir, filename)
    if os.path.exists(file_path):
        return send_from_directory(dash_dir, filename)
    return jsonify({"error": "File not found"}), 404

if __name__ == "__main__":
    load_users()
    app.run(host="0.0.0.0", port=config.FLASK_PORT, debug=True, use_reloader=False)