document.addEventListener('DOMContentLoaded', () => {

    // --- State ---
    let currentView = 'grid';
    let currentFilter = 'all';
    let selectedDocId = null;

    // --- DOM refs ---
    const gridView = document.getElementById('biblioGridView');
    const listView = document.getElementById('biblioListView');
    const tableBody = document.getElementById('biblioTableBody');
    const viewGrid = document.getElementById('viewGrid');
    const viewList = document.getElementById('viewList');
    const searchInput = document.getElementById('biblioSearchInput');
    const newDocBtn = document.getElementById('newDocBtn');
    const uploadBtn = document.getElementById('uploadBtn');
    const infoEmpty = document.getElementById('biblioInfoEmpty');
    const infoDetail = document.getElementById('biblioInfoDetail');
    const infoClose = document.getElementById('infoPanelClose');
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('biblioSidebar');
    const statDocs = document.getElementById('statDocs');
    const statIa = document.getElementById('statIa');
    const statUploaded = document.getElementById('statUploaded');
    const statSize = document.getElementById('statSize');

    // --- Sidebar nav ---
    document.querySelectorAll('.biblio-sidenav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('.biblio-sidenav-link').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            const text = link.textContent.trim().toLowerCase();
            if (text.includes('todos')) currentFilter = 'all';
            else if (text.includes('favoritos')) currentFilter = 'fav';
            else if (text.includes('recientes')) currentFilter = 'recent';
            else if (text.includes('papelera')) currentFilter = 'trash';
            render();
        });
    });

    sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('open'));

    // --- View toggle ---
    viewGrid.addEventListener('click', () => {
        currentView = 'grid';
        viewGrid.classList.add('active');
        viewList.classList.remove('active');
        gridView.style.display = '';
        listView.style.display = 'none';
    });
    viewList.addEventListener('click', () => {
        currentView = 'list';
        viewList.classList.add('active');
        viewGrid.classList.remove('active');
        gridView.style.display = 'none';
        listView.style.display = '';
    });

    // --- Search ---
    searchInput.addEventListener('input', render);

    // --- Actions ---
    newDocBtn.addEventListener('click', () => {
        window.location.href = 'generar.html';
    });

    uploadBtn.addEventListener('click', () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.txt,.csv';
        input.onchange = () => {
            const file = input.files[0];
            if (!file) return;
            const ext = file.name.split('.').pop().toLowerCase();
            const formatMap = {
                pdf: 'PDF', doc: 'Word', docx: 'Word',
                xls: 'Excel', xlsx: 'Excel',
                png: 'Imagen', jpg: 'Imagen', jpeg: 'Imagen',
                txt: 'Texto', csv: 'CSV'
            };
            const format = formatMap[ext] || 'Otro';
            const doc = {
                id: genId(),
                titulo: file.name.replace(/\.[^.]+$/, ''),
                cliente: '—',
                sector: '—',
                tipo: 'Documento',
                descripcion: 'Archivo subido por el usuario.',
                contenido: '',
                estructura: [],
                resumen: 'Archivo subido manualmente.',
                recomendaciones: [],
                formato: format,
                proyecto: 'auditoria-2026',
                tags: [format],
                favorito: false,
                deleted: false,
                version: 'v1.0',
                versiones: [{ version: 'v1.0', fecha: todayStr(), cambios: 'Archivo subido' }],
                fecha: todayStr(),
                fechaMod: todayStr(),
                tamaño: file.size,
                estado: 'Subido',
                origen: 'uploaded'
            };
            DataStore.saveDoc(doc);
            render();
        };
        input.click();
    });

    infoClose.addEventListener('click', () => {
        infoEmpty.style.display = 'flex';
        infoDetail.style.display = 'none';
        selectedDocId = null;
    });

    // --- Render ---
    function render() {
        let docs = DataStore.getDocs();

        // Filter
        if (currentFilter === 'trash') {
            docs = docs.filter(d => d.deleted);
        } else {
            docs = docs.filter(d => !d.deleted);
            if (currentFilter === 'fav') docs = docs.filter(d => d.favorito);
            else if (currentFilter === 'recent') {
                docs = docs.sort((a, b) => {
                    if (a.fechaMod === b.fechaMod) return 0;
                    return a.fechaMod > b.fechaMod ? -1 : 1;
                }).slice(0, 10);
            }
        }

        // Search
        const q = searchInput.value.toLowerCase().trim();
        if (q) {
            docs = docs.filter(d =>
                d.titulo.toLowerCase().includes(q) ||
                d.cliente.toLowerCase().includes(q) ||
                d.tipo.toLowerCase().includes(q) ||
                d.tags.some(t => t.toLowerCase().includes(q))
            );
        }

        renderGrid(docs);
        renderList(docs);
        updateStats();

        // Trash count
        const trashCount = document.querySelector('.biblio-trash-count');
        if (trashCount) trashCount.textContent = DataStore.getTrash().length;

        // Update trash link in sidebar
        const trashLink = document.querySelector('.biblio-sidenav-link:last-child .biblio-trash-count');
        if (trashLink) trashLink.textContent = DataStore.getTrash().length;
    }

    function renderGrid(docs) {
        if (!docs.length) {
            gridView.innerHTML = `<div class="biblio-empty">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                <h3>${currentFilter === 'trash' ? 'La papelera está vacía' : 'No hay documentos para mostrar'}</h3>
                <p>${currentFilter === 'trash' ? 'Los documentos eliminados aparecerán aquí.' : 'Genera un documento con IA o sube un archivo para comenzar.'}</p>
            </div>`;
            return;
        }

        gridView.innerHTML = docs.map(d => {
            const iconMap = {
                PDF: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline>',
                Word: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line>',
                Excel: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="8" y1="13" x2="16" y2="13"></line><line x1="8" y1="17" x2="16" y2="17"></line>',
                Imagen: '<rect x="3" y="3" width="18" height="18" rx="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline>'
            };
            const icon = iconMap[d.formato] || iconMap.PDF;
            return `<article class="biblio-card ${selectedDocId === d.id ? 'selected' : ''}" data-id="${d.id}">
                <div class="biblio-card-icon"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">${icon}</svg></div>
                <div class="biblio-card-body">
                    <div class="biblio-card-title">${esc(d.titulo)}</div>
                    <div class="biblio-card-meta">
                        <span class="biblio-card-badge">${esc(d.tipo)}</span>
                        <span class="biblio-card-badge">${esc(d.formato)}</span>
                    </div>
                    <div class="biblio-card-footer">
                        <span>${formatDate(d.fecha)}</span>
                        <span>${formatSize(d.tamaño)}</span>
                        <span>${d.estado}</span>
                    </div>
                </div>
                <div class="biblio-card-actions">
                    <button class="biblio-act-btn" title="Abrir" data-action="open" data-id="${d.id}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg></button>
                    <button class="biblio-act-btn" title="Editar" data-action="edit" data-id="${d.id}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg></button>
                    <button class="biblio-act-btn" title="Renombrar" data-action="rename" data-id="${d.id}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg></button>
                    <button class="biblio-act-btn" title="Descargar" data-action="download" data-id="${d.id}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg></button>
                    <button class="biblio-act-btn" title="Duplicar" data-action="duplicate" data-id="${d.id}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                    <button class="biblio-act-btn" title="Ver en Mapa documental" data-action="map" data-id="${d.id}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M12 2v4m0 12v4m10-10h-4M6 12H2"></path></svg></button>
                    <button class="biblio-act-btn" title="Abrir en Chat IA" data-action="chat" data-id="${d.id}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg></button>
                    <button class="biblio-act-btn ${d.deleted ? '' : 'biblio-act-danger'}" title="${d.deleted ? 'Restaurar' : 'Eliminar'}" data-action="${d.deleted ? 'restore' : 'delete'}" data-id="${d.id}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>
                    ${d.deleted ? `<button class="biblio-act-btn biblio-act-danger" title="Eliminar definitivamente" data-action="destroy" data-id="${d.id}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>` : ''}
                </div>
            </article>`;
        }).join('');

        // Attach card action handlers
        gridView.querySelectorAll('.biblio-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (e.target.closest('.biblio-act-btn')) return;
                const id = card.dataset.id;
                if (!id) return;
                selectedDocId = id;
                gridView.querySelectorAll('.biblio-card').forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
                showInfo(id);
            });
        });
        gridView.querySelectorAll('.biblio-act-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const action = btn.dataset.action;
                const id = btn.dataset.id;
                handleAction(action, id);
            });
        });
    }

    function renderList(docs) {
        if (!docs.length) {
            tableBody.innerHTML = `<tr class="biblio-empty-row"><td colspan="7">No hay documentos para mostrar.</td></tr>`;
            return;
        }
        tableBody.innerHTML = docs.map(d => `<tr data-id="${d.id}">
            <td>${esc(d.titulo)}</td>
            <td>${esc(d.tipo)}</td>
            <td>${esc(d.formato)}</td>
            <td>${formatDate(d.fechaMod || d.fecha)}</td>
            <td>${formatSize(d.tamaño)}</td>
            <td>${d.estado}</td>
            <td>
                <button class="biblio-act-btn" data-action="open" data-id="${d.id}" title="Abrir"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg></button>
                <button class="biblio-act-btn biblio-act-danger" data-action="delete" data-id="${d.id}" title="Eliminar"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>
            </td>
        </tr>`).join('');
        tableBody.querySelectorAll('tr').forEach(row => {
            row.addEventListener('click', (e) => {
                if (e.target.closest('.biblio-act-btn')) return;
                showInfo(row.dataset.id);
            });
            row.querySelectorAll('.biblio-act-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    handleAction(btn.dataset.action, btn.dataset.id);
                });
            });
        });
    }

    function showInfo(id) {
        const doc = DataStore.getDoc(id);
        if (!doc) return;
        selectedDocId = id;
        infoEmpty.style.display = 'none';
        infoDetail.style.display = 'block';

        document.getElementById('infoFormat').textContent = doc.formato;
        document.getElementById('infoDocName').textContent = doc.titulo;
        document.getElementById('infoTipo').textContent = doc.tipo;
        document.getElementById('infoFormato').textContent = doc.formato;
        document.getElementById('infoFechaCreacion').textContent = formatDate(doc.fecha);
        document.getElementById('infoUltimaMod').textContent = formatDate(doc.fechaMod);
        document.getElementById('infoTamano').textContent = formatSize(doc.tamaño);
        document.getElementById('infoEstado').textContent = doc.estado;

        // Relaciones
        const rels = DataStore.getRelations().filter(r => r.sourceId === id || r.targetId === id);
        document.getElementById('infoRelated').innerHTML = rels.length
            ? rels.map(r => {
                const oid = r.sourceId === id ? r.targetId : r.sourceId;
                const odoc = DataStore.getDoc(oid);
                return odoc ? `<div class="map-related-item">↗ ${esc(odoc.titulo)} <small>(${r.tipo})</small></div>` : '';
            }).join('')
            : '<div class="biblio-related-empty">Sin relaciones.</div>';

        // Versiones
        const versiones = doc.versiones || [];
        document.getElementById('infoVersions').innerHTML = versiones.length
            ? versiones.map(v => `<div class="map-related-item">${v.version} — ${formatDate(v.fecha)} <small>${esc(v.cambios)}</small></div>`).join('')
            : '<div class="biblio-related-empty">Sin versiones.</div>';
    }

    function handleAction(action, id) {
        const doc = DataStore.getDoc(id);
        if (!doc) return;
        switch (action) {
            case 'open':
                showInfo(id);
                break;
            case 'edit':
                window.location.href = `generar.html?edit=${id}`;
                break;
            case 'rename': {
                const name = prompt('Nuevo nombre:', doc.titulo);
                if (name && name.trim()) {
                    doc.titulo = name.trim();
                    DataStore.saveDoc(doc);
                    render();
                }
                break;
            }
            case 'download':
                // Simulate download by creating a text blob
                const content = doc.contenido || `Documento: ${doc.titulo}\nCliente: ${doc.cliente}\nTipo: ${doc.tipo}`;
                const blob = new Blob([content], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${doc.titulo}.txt`;
                a.click();
                URL.revokeObjectURL(url);
                break;
            case 'duplicate': {
                const copy = { ...doc, id: genId(), titulo: doc.titulo + ' (copia)', version: 'v1.0', versiones: [{ version: 'v1.0', fecha: todayStr(), cambios: 'Duplicado' }], fecha: todayStr(), fechaMod: todayStr() };
                DataStore.saveDoc(copy);
                render();
                break;
            }
            case 'map':
                window.location.href = `documental.html?doc=${id}`;
                break;
            case 'chat':
                window.location.href = `chat.html?doc=${id}`;
                break;
            case 'delete': {
                if (confirm(`¿Mover "${doc.titulo}" a la papelera?`)) {
                    doc.deleted = true;
                    DataStore.saveDoc(doc);
                    render();
                }
                break;
            }
            case 'restore': {
                doc.deleted = false;
                DataStore.saveDoc(doc);
                render();
                break;
            }
            case 'destroy': {
                if (confirm(`¿Eliminar definitivamente "${doc.titulo}"? No se podrá recuperar.`)) {
                    DataStore.deleteDoc(doc.id);
                    render();
                }
                break;
            }
        }
    }

    function updateStats() {
        const all = DataStore.getDocs();
        const active = all.filter(d => !d.deleted);
        const ia = active.filter(d => d.origen === 'ia');
        const uploaded = active.filter(d => d.origen === 'uploaded');
        const totalSize = active.reduce((s, d) => s + (d.tamaño || 0), 0);
        statDocs.textContent = active.length;
        statIa.textContent = ia.length;
        statUploaded.textContent = uploaded.length;
        statSize.textContent = formatSize(totalSize);
    }

    // Init
    render();
});
