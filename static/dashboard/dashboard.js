document.addEventListener('DOMContentLoaded', () => {
    let chartsInstance = {};
    const API_BASE = '';

    // =========================================================================
    // 0. LANDING & LOGIN GATE
    // =========================================================================
    async function initApp() {
        try {
            const res  = await fetch(`${API_BASE}/api/auth/status`);
            const data = await res.json();
            if (data.is_logged_in) {
                showDashboard(data);
            } else {
                showLandingPage();
            }
        } catch (e) {
            showLandingPage();
        }
    }

    function showLandingPage() {
        document.getElementById('landingPage').style.display = 'flex';
        document.getElementById('loginGate').style.display = 'none';
        document.getElementById('dashboardWrap').style.display = 'none';
    }

    function showLoginGate() {
        document.getElementById('landingPage').style.display = 'none';
        document.getElementById('loginGate').style.display = 'flex';
        document.getElementById('dashboardWrap').style.display = 'none';
    }

    function showDashboard(userData) {
        document.getElementById('landingPage').style.display = 'none';
        document.getElementById('loginGate').style.display = 'none';
        document.getElementById('dashboardWrap').style.display = 'flex';

        const fullName = userData.full_name || userData.user || '—';
        document.getElementById('adminBadgeName').innerText = fullName;

        // --- Menampilkan Role di Atas & Nama Lengkap di Bawah ---
        const roleLabel = userData.role === 'admin' ? 'Administrator' : 'Tim Redaksi';
        const sidebarNameEl = document.getElementById('sidebarUserName');
        const sidebarRoleEl = document.getElementById('sidebarUserRole');

        if (sidebarNameEl) sidebarNameEl.innerText = roleLabel; 
        if (sidebarRoleEl) sidebarRoleEl.innerText = fullName;
        // ---------------------------------------------------------------

        const adminBtn = document.getElementById('sidebarAdminBtn');
        if (userData.role === 'admin') {
            if (adminBtn) {
                adminBtn.style.display = 'inline-flex';
                adminBtn.onclick = openAdminPanel;
            }
        } else {
            if (adminBtn) adminBtn.style.display = 'none';
        }

        initDashboard();
    }

    const btnOpenLogin = document.getElementById('btnOpenLogin');
    if (btnOpenLogin) btnOpenLogin.onclick = showLoginGate;
    
    document.querySelectorAll('.trigger-login').forEach(btn => {
        btn.onclick = showLoginGate;
    });

    const btnCloseLogin = document.getElementById('btnCloseLogin');
    if (btnCloseLogin) btnCloseLogin.onclick = showLandingPage;

    const btnLoginSubmit = document.getElementById('gateLoginBtn');
    if (btnLoginSubmit) {
        btnLoginSubmit.onclick = async () => {
            const u     = document.getElementById('gateUsername').value.trim();
            const p     = document.getElementById('gatePassword').value;
            const alert = document.getElementById('gateAlert');
            const btnT  = document.getElementById('gateBtnText');
            const btnL  = document.getElementById('gateBtnLoading');

            if (!u || !p) {
                showAlert(alert, 'error', 'Username dan password wajib diisi.');
                return;
            }

            btnT.style.display = 'none';
            btnL.style.display = 'inline-block';

            try {
                const res  = await fetch(`${API_BASE}/api/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: u, password: p })
                });
                const data = await res.json();

                if (data.success) {
                    showDashboard(data);
                } else {
                    showAlert(alert, 'error', data.message);
                }
            } catch(e) {
                showAlert(alert, 'error', 'Gagal terhubung ke server.');
            } finally {
                btnT.style.display = 'inline-block';
                btnL.style.display = 'none';
            }
        };
    }

    ['gateUsername', 'gatePassword'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('keydown', e => {
                if (e.key === 'Enter') document.getElementById('gateLoginBtn').click();
            });
        }
    });

    // Toggle Password Halaman Login
    const togglePwBtn = document.getElementById('gateTogglePw');
    if (togglePwBtn) togglePwBtn.onclick = () => togglePwVisibility('gatePassword', 'gateTogglePw');

    // =========================================================================
    // 1. INISIALISASI DASHBOARD
    // =========================================================================
    function initDashboard() {
        startClock();
        setupSidebar();
        setupLogout();
        fetchStats();
        loadRtxPortalsDropdown();
    }

    // =========================================================================
    // 2. JAM LIVE
    // =========================================================================
    function startClock() {
        setInterval(() => {
            const now = new Date();
            const clockEl = document.getElementById('liveClock');
            if (clockEl) clockEl.innerText = now.toLocaleTimeString('id-ID') + ' WIB';
        }, 1000);
    }

    // =========================================================================
    // 3. NAVIGASI TOPBAR (Active State Handler)
    // =========================================================================
    function setupSidebar() {
        document.querySelectorAll('.sidebar-nav .nav-link-item[data-section]').forEach(link => {
            link.addEventListener('click', function() {
                document.querySelectorAll('.sidebar-nav .nav-link-item[data-section]').forEach(l => l.classList.remove('active'));
                this.classList.add('active');
            });
        });
    }

    // =========================================================================
    // 4. LOGOUT
    // =========================================================================
    function setupLogout() {
        async function doLogout() {
            await fetch(`${API_BASE}/api/logout`, { method: 'POST' });
            document.getElementById('gateUsername').value = '';
            document.getElementById('gatePassword').value = '';
            document.getElementById('gateAlert').style.display = 'none';
            showLandingPage();
        }
        const topbarLogout = document.getElementById('topbarLogoutBtn');
        const sidebarLogout = document.getElementById('sidebarLogoutBtn');
        if (topbarLogout) topbarLogout.onclick = doLogout;
        if (sidebarLogout) sidebarLogout.onclick = doLogout;
    }

    // =========================================================================
    // 5. TOMBOL REFRESH DATA
    // =========================================================================
    document.getElementById('refreshBtn')     && document.getElementById('refreshBtn').addEventListener('click', fetchStats);
    document.getElementById('heroRefreshBtn') && document.getElementById('heroRefreshBtn').addEventListener('click', fetchStats);

    // =========================================================================
    // 6. FETCH STATISTIK
    // =========================================================================
    async function fetchStats() {
        const icon = document.getElementById('refreshIcon');
        if (icon) { icon.style.animation = 'spin 1s linear infinite'; }

        try {
            const res  = await fetch(`${API_BASE}/api/stats`);
            const json = await res.json();

            if (json.success) {
                json.data.portals.sort((a, b) => {
                    const valA = a.avg_interval_min !== null ? a.avg_interval_min : Infinity;
                    const valB = b.avg_interval_min !== null ? b.avg_interval_min : Infinity;
                    return valA - valB;
                });
                renderHero(json.data);
                renderCards(json.data.portals);
                renderCharts(json.data.portals);
                renderTop5(json.data.portals);
                renderTable(json.data.portals);
            }
        } catch (e) {
            console.error('Error fetching stats:', e);
        } finally {
            if (icon) { icon.style.animation = ''; }
        }
    }

    function renderHero(data) {
        document.getElementById('heroPortals').innerText = data.total_portals;
        const opts = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
        document.getElementById('heroDate').innerText = new Date().toLocaleDateString('id-ID', opts);
    }

    function renderCards(portals) {
        const skeleton = document.getElementById('cardsSkeleton');
        if (skeleton) skeleton.style.display = 'none';
        
        const container = document.getElementById('cardsContainer');
        container.style.display = 'flex';
        container.innerHTML = '';
        
        portals.slice(0, 4).forEach(p => {
            container.innerHTML += `
                <div class="col-6 col-md-4 col-xl-3">
                    <div class="portal-card" style="padding:16px; display:flex; flex-direction:column; height:100%;">
                        <div class="pc-strip" style="background:${p.color}"></div>
                        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:14px;">
                            <div class="pc-name" style="font-size:1.05rem; font-weight:700; color:${p.color};">${p.label}</div>
                        </div>
                        <div style="margin-bottom:14px; flex:1;">
                            <div style="font-size:.75rem; color:var(--muted); font-weight:600; text-transform:uppercase; letter-spacing:.5px; margin-bottom:4px;">Update Terakhir</div>
                            <div style="font-family:var(--font-d); font-size:1.25rem; font-weight:800; color:var(--text); line-height:1.3;">${p.last_update}</div>
                        </div>
                    </div>
                </div>
            `;
        });
    }

    function renderCharts(portals) {
        const labels   = portals.map(p => p.label);
        const dataVals = portals.map(p => p.avg_interval_min !== null ? p.avg_interval_min : 0);
        const colors   = portals.map(p => p.color);

        if (chartsInstance.bar) chartsInstance.bar.destroy();
        const ctxBar = document.getElementById('barChart');
        if (ctxBar) {
            chartsInstance.bar = new Chart(ctxBar.getContext('2d'), {
                type: 'bar',
                data: { labels, datasets: [{ label: 'Interval Rilis', data: dataVals, backgroundColor: colors, borderRadius: 5 }] },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false }, tooltip: { displayColors: false, callbacks: { title: ctx => ctx[0].label, label: () => null } } },
                    scales: { x: { ticks: { display: false }, grid: { display: false } } }
                }
            });
        }

        if (chartsInstance.donut) chartsInstance.donut.destroy();
        const ctxDonut = document.getElementById('donutChart');
        if (ctxDonut) {
            chartsInstance.donut = new Chart(ctxDonut.getContext('2d'), {
                type: 'doughnut',
                data: { labels, datasets: [{ data: dataVals, backgroundColor: colors, borderWidth: 0 }] },
                options: {
                    responsive: true, maintainAspectRatio: false, cutout: '75%',
                    plugins: { legend: { display: false }, tooltip: { displayColors: false, callbacks: { label: ctx => ctx.label } } }
                }
            });
        }

        const donutLegend = document.getElementById('donutLegend');
        if (donutLegend) {
            donutLegend.innerHTML = portals.map(p => `<div class="dl-item"><div class="dl-dot" style="background:${p.color}"></div>${p.label} (${p.avg_interval_str})</div>`).join('');
        }
    }

    function renderTop5(portals) {
        const top5Container = document.getElementById('top5Container');
        if (top5Container) {
            top5Container.innerHTML = portals.slice(0, 5).map((p, i) => `
                <div class="top5-item" style="padding:14px 0;">
                    <div class="top5-rank rank-${i+1}">${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '#' + (i+1)}</div>
                    <div style="width:10px; height:10px; border-radius:3px; background:${p.color}; flex-shrink:0;"></div>
                    <div class="top5-info">
                        <div class="top5-name">${p.label}</div>
                        <div class="top5-count">Rata-rata interval: ${p.avg_interval_str}</div>
                    </div>
                    <div style="font-family:var(--font-d); font-weight:900; color:${p.color}; font-size:.9rem;">${p.avg_interval_str}</div>
                </div>
            `).join('');
        }
    }

    function renderTable(portals) {
        const statusClass = { active: 'sp-active', moderate: 'sp-moderate', slow: 'sp-slow' };
        const statusLabel = { active: 'Aktif', moderate: 'Moderat', slow: 'Lambat' };
        const rankClass   = ['rb-gold', 'rb-silver', 'rb-bronze'];

        const tableBody = document.getElementById('tableBody');
        if (tableBody) {
            tableBody.innerHTML = portals.map((p, i) => `
                <tr>
                    <td><span class="rank-badge ${rankClass[i] || ''}">${i+1}</span></td>
                    <td>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <div style="width:10px; height:10px; border-radius:3px; background:${p.color}; flex-shrink:0;"></div>
                            <span style="font-weight:600;">${p.label}</span>
                        </div>
                    </td>
                    <td style="font-weight:700; color:var(--text);">${p.avg_interval_str}</td>
                    <td style="color:var(--text2);">${p.last_update}</td>
                    <td><span class="status-pill ${statusClass[p.status] || 'sp-slow'}">${statusLabel[p.status] || 'Lambat'}</span></td>
                </tr>
            `).join('');
        }

        const tableSearch = document.getElementById('tableSearch');
        if (tableSearch && !tableSearch.dataset.listenerAdded) {
            tableSearch.addEventListener('input', function() {
                const q = this.value.toLowerCase();
                document.querySelectorAll('#mainTable tbody tr').forEach(row => {
                    row.style.display = row.innerText.toLowerCase().includes(q) ? '' : 'none';
                });
            });
            tableSearch.dataset.listenerAdded = true;
        }
    }

    // =========================================================================
    // 7. RTX GENERATOR
    // =========================================================================
    async function loadRtxPortalsDropdown() {
        try {
            const res = await fetch(`${API_BASE}/api/portals`);
            const json = await res.json();
            const select = document.getElementById('rtxPortalSelect');
            if(json.success && select) {
                select.innerHTML = '<option value="">-- Pilih Portal --</option><option value="Acak (Campuran)">Acak (Campuran)</option>';
                json.data.forEach(p => {
                    select.innerHTML += `<option value="${p.key}">${p.label}</option>`;
                });
            }
        } catch(e) { console.error("Gagal muat portal dropdown"); }
    }

    let currentNewsData = [];

    const btnFetchRtx = document.getElementById('btnFetchRtx');
    if (btnFetchRtx) {
        btnFetchRtx.onclick = async () => {
            const source = document.getElementById('rtxPortalSelect').value;
            if (!source) { alert("Pilih portal terlebih dahulu!"); return; }

            document.getElementById('rtxLoading').style.display = 'block';
            document.getElementById('rtxNewsContainer').innerHTML = '';
            document.getElementById('rtxResultContainer').style.display = 'none';
            btnFetchRtx.disabled = true;

            try {
                const res = await fetch(`${API_BASE}/api/news?source=${encodeURIComponent(source)}`);
                const json = await res.json();
                
                if (json.success) {
                    if (json.data.length > 0) {
                        currentNewsData = json.data;
                        renderRtxNews();
                    } else {
                        document.getElementById('rtxNewsContainer').innerHTML = `
                            <div class="alert alert-warning border-0 shadow-sm" style="background:#fff9c4; color:#857e4e; padding:16px; border-radius:10px;">
                                <i class="bi bi-exclamation-triangle-fill me-2"></i>Berita berhasil ditarik, tetapi <strong>seluruh judul ditolak oleh filter otomatis</strong> (mengandung kata klikbait atau terlalu pendek). Silakan coba pilih portal lain.
                            </div>`;
                    }
                } else {
                    document.getElementById('rtxNewsContainer').innerHTML = `
                        <div class="alert alert-danger border-0 shadow-sm" style="background:#fee2e2; color:#dc2626; padding:16px; border-radius:10px;">
                            <i class="bi bi-x-circle-fill me-2"></i><strong>Gagal Menarik Data:</strong> ${json.error || json.message || 'Koneksi ke portal bermasalah atau terblokir.'}
                        </div>`;
                }
            } catch (e) {
                document.getElementById('rtxNewsContainer').innerHTML = `
                    <div class="alert alert-danger border-0 shadow-sm" style="background:#fee2e2; color:#dc2626; padding:16px; border-radius:10px;">
                        <i class="bi bi-wifi-off me-2"></i>Terjadi kesalahan jaringan atau koneksi ke server lokal terputus.
                    </div>`;
            } finally {
                document.getElementById('rtxLoading').style.display = 'none';
                btnFetchRtx.disabled = false;
            }
        };
    }

    function renderRtxNews() {
        const container = document.getElementById('rtxNewsContainer');
        container.innerHTML = currentNewsData.map((news, i) => `
            <div class="d-flex align-items-center gap-3 p-3 bg-white border rounded shadow-sm" style="transition: all 0.2s;">
                <input type="checkbox" class="rtx-checkbox form-check-input" data-index="${i}" checked style="width: 22px; height: 22px; cursor: pointer; flex-shrink: 0;">
                <div style="flex: 1; min-width: 0;">
                    <div style="font-weight: 700; color: var(--accent); margin-bottom: 4px; font-size: 0.95rem;">${news.title_display}</div>
                    <div style="font-size: 0.75rem; color: var(--muted); display: flex; justify-content: space-between;">
                        <span><i class="bi bi-clock me-1"></i>${news.published}</span>
                        <a href="${news.link}" target="_blank" style="color: var(--accent2); text-decoration: none;"><i class="bi bi-link-45deg"></i>Sumber Berita</a>
                    </div>
                </div>
            </div>
        `).join('');

        document.getElementById('rtxResultContainer').style.display = 'block';
        updateRtxFinalText();

        document.querySelectorAll('.rtx-checkbox').forEach(chk => {
            chk.addEventListener('change', updateRtxFinalText);
        });
    }

    function updateRtxFinalText() {
        const selectedTexts = [];
        document.querySelectorAll('.rtx-checkbox').forEach(chk => {
            if (chk.checked) {
                const idx = chk.getAttribute('data-index');
                selectedTexts.push(currentNewsData[idx].title_rtx);
            }
        });
        
        const finalText = selectedTexts.length > 0 ? "   ^   " + selectedTexts.join("   ^   ") : "";
        document.getElementById('rtxFinalText').value = finalText;
    }

    const btnDownloadRtx = document.getElementById('btnDownloadRtx');
    if (btnDownloadRtx) {
        btnDownloadRtx.onclick = () => {
            const text = document.getElementById('rtxFinalText').value;
            if (!text) return;
            
            const blob = new Blob([text], { type: "text/plain" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            
            const now = new Date();
            const pad = (n) => n.toString().padStart(2, '0');
            const dateStr = `${pad(now.getDate())}${pad(now.getMonth()+1)}${now.getFullYear().toString().slice(-2)}_${pad(now.getHours())}${pad(now.getMinutes())}`;
            
            // Penamaan nama file .txt download diganti agar menjadi netral dan general
            a.href = url;
            a.download = `RTX_NASKAH_${dateStr}.txt`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        };
    }

    // =========================================================================
    // 8. PANEL MANAGEMENT ADMIN CONTROL
    // =========================================================================
    const adminModal = document.getElementById('adminPanelOverlay');

    function openAdminPanel() {
        adminModal.classList.add('show');
        loadAdminPortals();
        loadAdminUsers();
        switchTab('portals');
    }

    const closeAdminPanelBtn = document.getElementById('closeAdminPanel');
    if (closeAdminPanelBtn) {
        closeAdminPanelBtn.onclick = () => adminModal.classList.remove('show');
    }
    
    if (adminModal) {
        adminModal.addEventListener('click', e => { if (e.target === adminModal) adminModal.classList.remove('show'); });
    }

    function switchTab(tabId) {
        document.querySelectorAll('.admin-tab-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.tab === tabId));
        document.querySelectorAll('.admin-tab-content').forEach(el => el.classList.toggle('active', el.id === `adminTab${tabId.charAt(0).toUpperCase()+tabId.slice(1)}`));
    }
    document.querySelectorAll('.admin-tab-btn').forEach(btn => {
        btn.onclick = () => switchTab(btn.dataset.tab);
    });

    async function loadAdminPortals() {
        try {
            const res  = await fetch(`${API_BASE}/api/portals`);
            const json = await res.json();
            document.getElementById('adminPortalList').innerHTML = json.data.map(p => `
                <div class="admin-portal-item">
                    <div style="flex:1; min-width:0; margin-right:15px;">
                        <div style="font-weight:600; margin-bottom:2px; text-transform:capitalize;">${p.label}</div>
                        <div style="color:var(--muted); font-size:.75rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${p.url}</div>
                    </div>
                    <button class="btn-del" onclick="deletePortal('${p.key}')">
                        <i class="bi bi-trash me-1"></i>Hapus
                    </button>
                </div>
            `).join('');
        } catch(e) {
            document.getElementById('adminPortalList').innerHTML = '<p class="text-danger">Gagal memuat daftar portal.</p>';
        }
    }

    const adminAddBtn = document.getElementById('adminAddBtn');
    if (adminAddBtn) {
        adminAddBtn.onclick = async () => {
            const name     = document.getElementById('adminPortalName').value.trim();
            const url      = document.getElementById('adminPortalUrl').value.trim();
            const alertBox = document.getElementById('adminAlert');

            if (!name || !url) {
                showAlert(alertBox, 'error', 'Nama portal dan URL RSS wajib diisi!');
                return;
            }

            const btn = document.getElementById('adminAddBtn');
            btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';
            btn.disabled  = true;

            try {
                const res  = await fetch(`${API_BASE}/api/admin/portals`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, url })
                });
                const data = await res.json();
                if (data.success) {
                    showAlert(alertBox, 'success', data.message);
                    document.getElementById('adminPortalName').value = '';
                    document.getElementById('adminPortalUrl').value  = '';
                    loadAdminPortals();
                    fetchStats();
                    loadRtxPortalsDropdown();
                } else {
                    showAlert(alertBox, 'error', data.message);
                }
            } finally {
                btn.innerHTML = '<i class="bi bi-plus-lg me-1"></i>Tambah';
                btn.disabled  = false;
            }
        };
    }

    window.deletePortal = async (key) => {
        if (!confirm(`Hapus portal "${key.toUpperCase()}" dari sistem?`)) return;
        try {
            const res  = await fetch(`${API_BASE}/api/admin/portals/${key}`, { method: 'DELETE' });
            const data = await res.json();
            const al   = document.getElementById('adminAlert');
            if (data.success) { 
                showAlert(al, 'success', data.message); 
                loadAdminPortals(); 
                fetchStats(); 
                loadRtxPortalsDropdown();
            }
            else { showAlert(al, 'error', data.message); }
        } catch(e) { alert('Terjadi kesalahan saat menghapus portal.'); }
    };

    async function loadAdminUsers() {
        const container = document.getElementById('adminUserList');
        container.innerHTML = '<div class="text-center py-3" style="color:var(--muted)">Memuat…</div>';
        try {
            const res  = await fetch(`${API_BASE}/api/admin/users`);
            const json = await res.json();
            if (!json.success) throw new Error();
            container.innerHTML = json.data.map(u => `
                <div class="admin-portal-item">
                    <div style="flex:1; min-width:0; margin-right:10px;">
                        <div style="font-weight:600; margin-bottom:1px;">${u.full_name} <span style="font-weight:400; color:var(--muted);">(${u.username})</span></div>
                        <div style="font-size:.72rem; color:var(--muted);">
                            <span class="status-pill ${u.role==='admin'?'sp-active':'sp-moderate'}" style="font-size:.65rem;">${u.role==='admin'?'Administrator':'Tim Redaksi'}</span>
                            &nbsp;· Dibuat: ${u.created_at}
                        </div>
                    </div>
                    <div style="display:flex; gap:6px; flex-shrink:0;">
                        <button class="btn-del" style="background:rgba(42,82,152,.1); border-color:rgba(42,82,152,.25); color:var(--accent2);"
                            onclick="openResetPw('${u.username}')">
                            <i class="bi bi-key-fill me-1"></i>Reset PW
                        </button>
                        <button class="btn-del" onclick="deleteUser('${u.username}')">
                            <i class="bi bi-trash me-1"></i>Hapus
                        </button>
                    </div>
                </div>
            `).join('');
        } catch(e) {
            container.innerHTML = '<p class="text-danger">Gagal memuat daftar akun.</p>';
        }
    }

    const createUserBtn = document.getElementById('createUserBtn');
    if (createUserBtn) {
        createUserBtn.onclick = async () => {
            const username  = document.getElementById('newUsername').value.trim();
            const full_name = document.getElementById('newFullName').value.trim();
            const password  = document.getElementById('newPassword').value.trim();
            const role      = document.getElementById('newRole').value;
            const alertBox  = document.getElementById('adminUserAlert');

            if (!username || !password) {
                showAlert(alertBox, 'error', 'Username dan password wajib diisi!');
                return;
            }

            const btn = document.getElementById('createUserBtn');
            btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Memproses…';
            btn.disabled  = true;

            try {
                const res  = await fetch(`${API_BASE}/api/admin/users`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, full_name, password, role })
                });
                const data = await res.json();
                if (data.success) {
                    showAlert(alertBox, 'success', data.message);
                    document.getElementById('newUsername').value  = '';
                    document.getElementById('newFullName').value  = '';
                    document.getElementById('newPassword').value  = '';
                    document.getElementById('newRole').value      = 'redaksi';
                    loadAdminUsers();
                } else {
                    showAlert(alertBox, 'error', data.message);
                }
            } finally {
                btn.innerHTML = '<i class="bi bi-person-plus-fill me-2"></i>Buat Akun';
                btn.disabled  = false;
            }
        };
    }

    window.deleteUser = async (username) => {
        if (!confirm(`Hapus akun "${username}"?`)) return;
        try {
            const res  = await fetch(`${API_BASE}/api/admin/users/${username}`, { method: 'DELETE' });
            const data = await res.json();
            const al   = document.getElementById('adminUserAlert');
            if (data.success) { showAlert(al, 'success', data.message); loadAdminUsers(); }
            else               { showAlert(al, 'error', data.message); }
        } catch(e) { alert('Terjadi kesalahan.'); }
    };

    window.openResetPw = (username) => {
        const form = document.getElementById('resetPwForm');
        document.getElementById('resetPwUsername').innerText = username;
        document.getElementById('resetPwInput').value = '';
        form.style.display = 'block';
        form._target = username;
        form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    const resetPwCancel = document.getElementById('resetPwCancel');
    if (resetPwCancel) {
        resetPwCancel.onclick = () => {
            document.getElementById('resetPwForm').style.display = 'none';
        };
    }

    const resetPwSubmit = document.getElementById('resetPwSubmit');
    if (resetPwSubmit) {
        resetPwSubmit.onclick = async () => {
            const form     = document.getElementById('resetPwForm');
            const username = form._target;
            const newPw    = document.getElementById('resetPwInput').value.trim();
            const alertBox = document.getElementById('adminUserAlert');

            if (!newPw || newPw.length < 6) {
                showAlert(alertBox, 'error', 'Password minimal 6 karakter.');
                return;
            }

            try {
                const res  = await fetch(`${API_BASE}/api/admin/users/${username}/password`, {
                    method: 'PUT', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ new_password: newPw })
                });
                const data = await res.json();
                if (data.success) {
                    showAlert(alertBox, 'success', data.message);
                    form.style.display = 'none';
                } else {
                    showAlert(alertBox, 'error', data.message);
                }
            } catch(e) { showAlert(alertBox, 'error', 'Terjadi kesalahan.'); }
        };
    }

    // Toggle Password Halaman Tambah Akun Admin
    const newPwToggle = document.getElementById('newPwToggle');
    if (newPwToggle) newPwToggle.onclick = () => togglePwVisibility('newPassword', 'newPwToggle');

    // =========================================================================
    // 9. UTILITIES
    // =========================================================================
    function showAlert(el, type, msg) {
        el.style.display = 'block';
        el.className     = `login-alert ${type}`;
        el.innerHTML     = (type === 'success' ? '<i class="bi bi-check-circle me-1"></i>' : '<i class="bi bi-exclamation-triangle me-1"></i>') + msg;
    }

    // FUNGSI UMUM UNTUK MENGGANTI IKON MATA & TIPE INPUT
    function togglePwVisibility(inputId, btnId) {
        const input = document.getElementById(inputId);
        const btn   = document.getElementById(btnId);
        if (!input || !btn) return;
        
        const icon = btn.querySelector('i');
        if (!icon) return;

        if (input.type === 'password') {
            input.type = 'text';
            icon.className = 'bi bi-eye'; // Tampilkan mata terbuka
        } else {
            input.type = 'password';
            icon.className = 'bi bi-eye-slash'; // Tampilkan mata tertutup/dicoret
        }
    }

    // =========================================================================
    // 10. USER PROFILE (GANTI PASSWORD MANDIRI)
    // =========================================================================
    const profileBtn = document.getElementById('sidebarProfileBtn');
    const profileModal = document.getElementById('userProfileOverlay');
    const closeProfileBtn = document.getElementById('closeUserProfile');
    const saveProfileBtn = document.getElementById('btnSaveProfile');

    if (profileBtn) {
        profileBtn.addEventListener('mouseenter', () => profileBtn.style.background = 'rgba(30, 60, 114, 0.08)');
        profileBtn.addEventListener('mouseleave', () => profileBtn.style.background = 'transparent');
        
        profileBtn.onclick = () => {
            profileModal.classList.add('show');
            document.getElementById('profileOldPw').value = '';
            document.getElementById('profileNewPw').value = '';
            document.getElementById('userProfileAlert').style.display = 'none';
            
            // Mengembalikan input menjadi password saat modal dibuka
            document.getElementById('profileOldPw').type = 'password';
            document.getElementById('profileNewPw').type = 'password';
            document.getElementById('toggleOldPw').querySelector('i').className = 'bi bi-eye-slash';
            document.getElementById('toggleNewPw').querySelector('i').className = 'bi bi-eye-slash';
        };
    }

    if (closeProfileBtn) {
        closeProfileBtn.onclick = () => profileModal.classList.remove('show');
    }
    if (profileModal) {
        profileModal.addEventListener('click', e => {
            if (e.target === profileModal) profileModal.classList.remove('show');
        });
    }

    // Pasang tombol mata untuk modal ganti password
    const toggleOldBtn = document.getElementById('toggleOldPw');
    if (toggleOldBtn) toggleOldBtn.onclick = () => togglePwVisibility('profileOldPw', 'toggleOldPw');

    const toggleNewBtn = document.getElementById('toggleNewPw');
    if (toggleNewBtn) toggleNewBtn.onclick = () => togglePwVisibility('profileNewPw', 'toggleNewPw');

    if (saveProfileBtn) {
        saveProfileBtn.onclick = async () => {
            const oldPw = document.getElementById('profileOldPw').value;
            const newPw = document.getElementById('profileNewPw').value;
            const alertBox = document.getElementById('userProfileAlert');

            if (!oldPw || !newPw) {
                showAlert(alertBox, 'error', 'Password lama dan baru wajib diisi!');
                return;
            }

            saveProfileBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Menyimpan...';
            saveProfileBtn.disabled = true;

            try {
                const res = await fetch(`${API_BASE}/api/user/password`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ old_password: oldPw, new_password: newPw })
                });
                const data = await res.json();
                
                if (data.success) {
                    showAlert(alertBox, 'success', data.message);
                    setTimeout(() => profileModal.classList.remove('show'), 1500);
                } else {
                    showAlert(alertBox, 'error', data.message);
                }
            } catch (e) {
                showAlert(alertBox, 'error', 'Terjadi kesalahan jaringan.');
            } finally {
                saveProfileBtn.innerHTML = '<i class="bi bi-shield-lock-fill me-2"></i>Simpan Password Baru';
                saveProfileBtn.disabled = false;
            }
        };
    }

    initApp();
});