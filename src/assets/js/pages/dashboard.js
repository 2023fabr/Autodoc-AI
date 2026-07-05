document.addEventListener('DOMContentLoaded', () => {

    // --- Tab Switching ---
    const tabs = document.querySelectorAll('.sidebar-tab');
    const views = {
        inicio: document.getElementById('viewInicio'),
        historial: document.getElementById('viewHistorial'),
        planes: document.getElementById('viewPlanes')
    };

    function switchView(view) {
        tabs.forEach(t => t.classList.remove('active'));
        Object.values(views).forEach(v => v.classList.remove('active'));
        const targetTab = document.querySelector(`.sidebar-tab[data-view="${view}"]`);
        if (targetTab) targetTab.classList.add('active');
        if (views[view]) views[view].classList.add('active');
        if (view === 'historial') renderHistorial();
    }

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            switchView(tab.dataset.view);
            history.replaceState(null, '', `#${tab.dataset.view}`);
        });
    });
    const hash = location.hash.replace('#', '') || 'inicio';
    switchView(hash);

    // --- Dropdown Centro IA ---
    document.querySelectorAll('.menu-toggle').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const li = btn.closest('.menu-group');
            const isOpen = li.classList.toggle('open');
            btn.setAttribute('aria-expanded', isOpen);
        });
    });
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.menu-group')) {
            document.querySelectorAll('.menu-group').forEach(group => {
                group.classList.remove('open');
                const btn = group.querySelector('.menu-toggle');
                if (btn) btn.setAttribute('aria-expanded', 'false');
            });
        }
    });

    // --- Date & Greeting ---
    const dateEl = document.getElementById('currentDate');
    const greetingEl = document.getElementById('greeting');
    if (dateEl) {
        const now = new Date();
        dateEl.textContent = now.toLocaleDateString('es-PE', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
    }
    if (greetingEl) {
        const h = new Date().getHours();
        if (h < 12) greetingEl.textContent = 'Buenos días';
        else if (h < 18) greetingEl.textContent = 'Buenas tardes';
        else greetingEl.textContent = 'Buenas noches';
    }

    // --- Stats ---
    function renderStats() {
        const docs = DataStore.getDocs();
        const active = docs.filter(d => !d.deleted);
        const today = todayStr();

        document.getElementById('statTotalDocs').textContent = active.length;
        document.getElementById('statDocsToday').textContent = active.filter(d => d.fecha === today).length;
        document.getElementById('statTime').textContent = Math.max(1, active.length * 2) + 'h';

        const proyCount = document.getElementById('statProyectos');
        if (proyCount) proyCount.textContent = DataStore.getProjects().length;
    }

    // --- Mini Feed (Inicio) ---
    function renderMiniFeed() {
        const miniFeed = document.getElementById('miniFeed');
        if (!miniFeed) return;
        const docs = DataStore.getActiveDocs();
        if (!docs.length) {
            miniFeed.innerHTML = '<div class="feed-empty">No hay actividad reciente. Genera un documento para comenzar.</div>';
            return;
        }
        const recent = docs.slice(0, 5);
        miniFeed.innerHTML = recent.map(d => `
            <div class="feed-item">
                <span class="feed-item-dot" style="background:var(--secondary);"></span>
                <div class="feed-item-content">
                    <div class="feed-item-text">Se generó <strong>${esc(d.titulo)}</strong> para ${esc(d.cliente)}</div>
                    <div class="feed-item-time">${formatDate(d.fecha)}</div>
                </div>
            </div>
        `).join('');
    }

    // --- Mini Actividad (Inicio) ---
    function renderMiniActivity() {
        const miniActivity = document.getElementById('miniActivity');
        if (!miniActivity) return;
        const activities = DataStore.getActivityFeed(5);
        if (!activities.length) {
            miniActivity.innerHTML = '<div class="feed-empty">Sin actividad registrada.</div>';
            return;
        }
        miniActivity.innerHTML = activities.map(a => `
            <div class="activity-item">
                <div class="activity-icon" style="background:${a.dot}15;color:${a.dot};">${getIcon(a.icon)}</div>
                <div class="activity-body">
                    <div class="activity-title">${a.title}</div>
                    <div class="activity-meta"><span class="activity-type">${a.type}</span><span class="activity-time">${formatDate(a.time)}</span></div>
                </div>
            </div>
        `).join('');
    }

    // --- Historial ---
    function renderHistorial() {
        const tbody = document.querySelector('#historialTable tbody');
        if (!tbody) return;
        const docs = DataStore.getActiveDocs();
        if (!docs.length) {
            tbody.innerHTML = '<tr><td colspan="5" class="empty-row">Aún no hay documentos generados.</td></tr>';
        } else {
            tbody.innerHTML = docs.map(d => `<tr>
                <td>${esc(d.titulo)}</td>
                <td>${esc(d.cliente)}</td>
                <td>${esc(d.tipo)}</td>
                <td>${formatDate(d.fecha)}</td>
                <td>${d.estado}</td>
            </tr>`).join('');
        }

        // Historial search
        const buscador = document.getElementById('buscador');
        if (buscador) {
            buscador.onkeyup = () => {
                const q = buscador.value.toLowerCase();
                const rows = (tbody || document.querySelector('#historialTable tbody'));
                if (rows) rows.querySelectorAll('tr').forEach(row => {
                    row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
                });
            };
        }

        // Activity feed
        const activityFeed = document.getElementById('activityFeed');
        if (activityFeed) {
            const activities = DataStore.getActivityFeed(30);
            if (!activities.length) {
                activityFeed.innerHTML = '<div class="feed-empty">No hay actividad registrada.</div>';
            } else {
                activityFeed.innerHTML = activities.map(a => `
                    <div class="activity-item">
                        <div class="activity-icon" style="background:${a.dot}15;color:${a.dot};">${getIcon(a.icon)}</div>
                        <div class="activity-body">
                            <div class="activity-title">${a.title}</div>
                            <div class="activity-meta"><span class="activity-type">${a.type}</span><span class="activity-time">${formatDate(a.time)}</span></div>
                        </div>
                    </div>
                `).join('');
            }
        }
    }

    // --- Planes tab buttons ---
    document.querySelectorAll('.plan-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            alert('Redirigiendo al proceso de pago... (simulado)');
        });
    });

    // --- Helper ---
    function getIcon(type) {
        const icons = {
            document: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>',
            chat: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>',
            nodes: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M12 2v4m0 12v4m10-10h-4M6 12H2"></path></svg>',
            upload: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>',
            edit: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>'
        };
        return icons[type] || icons.document;
    }

    // Init
    renderStats();
    renderMiniFeed();
    renderMiniActivity();
    renderHistorial();

    // Counter animation
    document.querySelectorAll('.stat-value').forEach(counter => {
        const text = counter.textContent;
        if (text.includes('%')) {
            let val = 0;
            const target = parseInt(text);
            counter.textContent = '0%';
            const interval = setInterval(() => {
                val++;
                counter.textContent = val + '%';
                if (val >= target) clearInterval(interval);
            }, 20);
        }
    });
});
