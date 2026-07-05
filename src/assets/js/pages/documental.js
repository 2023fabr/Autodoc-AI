document.addEventListener('DOMContentLoaded', () => {

    const graph = document.getElementById('mapGraph');
    const canvas = document.getElementById('mapCanvas');
    const zoomLevel = document.getElementById('zoomLevel');
    const zoomInBtn = document.getElementById('zoomInBtn');
    const zoomOutBtn = document.getElementById('zoomOutBtn');
    const centerBtn = document.getElementById('centerBtn');
    const emptyPanel = document.getElementById('mapEmptyPanel');
    const mapNodes = document.getElementById('mapNodes');
    const mapEdges = document.getElementById('mapEdges');
    const projectSelect = document.getElementById('projectSelect');
    const toggleIa = document.getElementById('toggleIa');
    const toggleManual = document.getElementById('toggleManual');
    const activeProjectName = document.getElementById('activeProjectName');
    const statDocs = document.getElementById('statDocs');
    const statIa = document.getElementById('statIa');
    const statManual = document.getElementById('statManual');
    const ctxMenu = document.getElementById('mapContextMenu');
    const ctxDocName = document.getElementById('ctxDocName');
    const infoPanelEmpty = document.getElementById('mapInfoEmpty');
    const infoDetail = document.getElementById('mapInfoDetail');
    const manualForm = document.getElementById('mapManualForm');
    const manualSource = document.getElementById('manualSource');
    const manualTarget = document.getElementById('manualTarget');
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('mapSidebar');
    const resetViewBtn = document.getElementById('resetViewBtn');
    const mapSearch = document.getElementById('mapSearch');
    const createRelBtn = document.getElementById('createRelBtn');

    let scale = 1, panX = 0, panY = 0;
    let isDragging = false, startX, startY, startPanX, startPanY;

    // --- Pan & Zoom ---
    function updateTransform() {
        canvas.style.transform = `translate(${panX}px,${panY}px) scale(${scale})`;
        zoomLevel.textContent = Math.round(scale * 100) + '%';
    }
    function centerGraph() { scale = 1; panX = 0; panY = 0; updateTransform(); }

    canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || e.target.closest('.map-node')) return;
        isDragging = true;
        canvas.classList.add('grabbing');
        startX = e.clientX; startY = e.clientY;
        startPanX = panX; startPanY = panY;
        e.preventDefault();
    });
    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        panX = startPanX + (e.clientX - startX);
        panY = startPanY + (e.clientY - startY);
        updateTransform();
    });
    document.addEventListener('mouseup', () => {
        if (!isDragging) return;
        isDragging = false;
        canvas.classList.remove('grabbing');
    });
    zoomInBtn.addEventListener('click', () => { scale = Math.min(scale + 0.1, 3); updateTransform(); });
    zoomOutBtn.addEventListener('click', () => { scale = Math.max(scale - 0.1, 0.2); updateTransform(); });
    centerBtn.addEventListener('click', centerGraph);
    resetViewBtn.addEventListener('click', centerGraph);
    canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        scale = Math.max(0.2, Math.min(3, scale + (e.deltaY > 0 ? -0.05 : 0.05)));
        updateTransform();
    }, { passive: false });
    sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('open'));
    updateTransform();

    // --- Load Map Data ---
    function loadMap(projectId) {
        const project = DataStore.getProject(projectId);
        activeProjectName.textContent = project ? project.nombre : 'Sin proyecto';
        mapNodes.dataset.project = projectId;
        mapEdges.dataset.project = projectId;

        const docs = DataStore.getActiveDocs().filter(d => d.proyecto === projectId);
        const rels = DataStore.getRelationsForProject(projectId);
        const showIa = toggleIa.checked;
        const showManual = toggleManual.checked;

        // Render nodes
        if (!docs.length) {
            emptyPanel.style.display = 'flex';
            graph.classList.remove('has-nodes');
            mapNodes.innerHTML = '';
            mapEdges.innerHTML = '';
            updateStats(projectId);
            return;
        }
        emptyPanel.style.display = 'none';
        graph.classList.add('has-nodes');

        const nodeGridSpacing = 260;
        const cols = Math.ceil(Math.sqrt(docs.length));
        mapNodes.innerHTML = docs.map((d, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = 60 + col * nodeGridSpacing;
            const y = 80 + row * nodeGridSpacing;
            const iconMap = {
                'ia': `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline>`,
                'uploaded': `<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line>`
            };
            const iconPath = iconMap[d.origen] || iconMap.ia;
            const nodeClass = d.origen === 'uploaded' ? 'uploaded' : 'generated';
            return `<div class="map-node" style="left:${x}px;top:${y}px;" data-doc-id="${d.id}" data-proyecto="${d.proyecto}">
                <div class="map-node-body">
                    <div class="map-node-icon ${nodeClass}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${iconPath}</svg></div>
                    <div class="map-node-info">
                        <div class="map-node-name">${esc(d.titulo)}</div>
                        <div class="map-node-sub">${esc(d.cliente)}</div>
                    </div>
                </div>
                ${d.favorito ? `<div class="map-node-pin"><svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M17 1l4 4-4 4"></path><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><path d="M7 23l-4-4 4-4"></path><path d="M21 13v2a4 4 0 0 1-4 4H3"></path></svg></div>` : ''}
            </div>`;
        }).join('');

        // Render edges
        const filteredRels = rels.filter(r => {
            if (r.origen === 'ia' && !showIa) return false;
            if (r.origen === 'manual' && !showManual) return false;
            return docs.some(d => d.id === r.sourceId) && docs.some(d => d.id === r.targetId);
        });

        if (!filteredRels.length) {
            mapEdges.innerHTML = '<svg class="map-edges-svg" width="100%" height="100%" preserveAspectRatio="none"></svg>';
        } else {
            const nodeEls = mapNodes.querySelectorAll('.map-node');
            const nodeMap = {};
            nodeEls.forEach(el => {
                const id = el.dataset.docId;
                nodeMap[id] = { x: parseInt(el.style.left), y: parseInt(el.style.top) };
            });

            let svgPaths = '';
            filteredRels.forEach(r => {
                const src = nodeMap[r.sourceId];
                const tgt = nodeMap[r.targetId];
                if (src && tgt) {
                    const cx = (src.x + tgt.x) / 2;
                    const sx = src.x + 80, sy = src.y + 34;
                    const tx = tgt.x + 80, ty = tgt.y + 34;
                    const cpOffset = Math.abs(sy - ty) < 30 ? 60 : Math.max(30, Math.abs(sy - ty) / 2);
                    const pathClass = r.origen === 'ia' ? 'map-edge-line ia' : 'map-edge-line manual';
                    svgPaths += `<path class="${pathClass}" d="M${sx},${sy} C${sx},${sy + cpOffset} ${tx},${ty - cpOffset} ${tx},${ty}" data-rel-id="${r.id}"></path>`;
                }
            });
            mapEdges.innerHTML = `<svg class="map-edges-svg" width="100%" height="100%" preserveAspectRatio="none">${svgPaths}</svg>`;
        }

        // Node click handlers
        mapNodes.querySelectorAll('.map-node').forEach(el => {
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                mapNodes.querySelectorAll('.map-node').forEach(n => n.classList.remove('selected'));
                el.classList.add('selected');
                showNodeInfo(el.dataset.docId);
                ctxMenu.style.display = 'none';
            });
        });

        // Context menu
        mapNodes.querySelectorAll('.map-node').forEach(el => {
            el.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const doc = DataStore.getDoc(el.dataset.docId);
                if (!doc) return;
                ctxDocName.textContent = doc.titulo;
                ctxMenu.style.display = 'block';
                ctxMenu.style.left = Math.min(e.clientX, window.innerWidth - 220) + 'px';
                ctxMenu.style.top = Math.min(e.clientY, window.innerHeight - 320) + 'px';
                ctxMenu.dataset.docId = el.dataset.docId;
            });
        });

        updateStats(projectId);
    }

    // --- Global document click: close menus when clicking outside ---
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.map-context-menu')) ctxMenu.style.display = 'none';
        if (!e.target.closest('.map-manual-form') && !e.target.closest('[data-action="create-rel"]') && !e.target.closest('#createRelBtn')) {
            manualForm.style.display = 'none';
        }
    });

    // Prevent manual form clicks from closing itself
    manualForm.addEventListener('click', (e) => e.stopPropagation());

    // Context menu actions (registered once)
    document.querySelectorAll('[data-action]').forEach(btn => {
        btn.onclick = () => {
            const action = btn.dataset.action;
            const id = ctxMenu.dataset.docId;
            const doc = DataStore.getDoc(id);
            if (!doc) return;
            switch (action) {
                case 'open':
                    showNodeInfo(id);
                    break;
                case 'relations':
                    showNodeInfo(id);
                    document.querySelector('.map-info-block')?.scrollIntoView({ behavior: 'smooth' });
                    break;
                case 'hide':
                    const nodeEl = mapNodes.querySelector(`[data-doc-id="${id}"]`);
                    if (nodeEl) nodeEl.style.display = 'none';
                    break;
                case 'pin':
                    DataStore.toggleFav(id);
                    loadMap(projectSelect.value);
                    return;
                case 'delete-rel':
                    const mrels = DataStore.getManualRelations(projectSelect.value).filter(r => r.sourceId === id || r.targetId === id);
                    if (mrels.length) DataStore.removeRelation(mrels[0].id);
                    loadMap(projectSelect.value);
                    return;
                case 'create-rel':
                    openManualForm(id);
                    break;
                case 'chat':
                    window.location.href = `chat.html?doc=${id}`;
                    break;
            }
            ctxMenu.style.display = 'none';
        };
    });

    function showNodeInfo(docId) {
        const doc = DataStore.getDoc(docId);
        if (!doc) return;
        infoPanelEmpty.style.display = 'none';
        infoDetail.style.display = 'block';

        document.getElementById('infoDocType').textContent = doc.origen === 'ia' ? 'Generado IA' : 'Subido';
        document.getElementById('infoDocName').textContent = doc.titulo;
        document.getElementById('infoCliente').textContent = doc.cliente;
        document.getElementById('infoTipo').textContent = doc.tipo;
        document.getElementById('infoFecha').textContent = formatDate(doc.fecha);
        document.getElementById('infoEstado').textContent = doc.estado;

        const rels = DataStore.getRelationsForProject(doc.proyecto).filter(r => r.sourceId === docId || r.targetId === docId);
        const relHtml = rels.length ? rels.map(r => {
            const otherId = r.sourceId === docId ? r.targetId : r.sourceId;
            const other = DataStore.getDoc(otherId);
            return other ? `<div class="map-related-item">${esc(other.titulo)} <small>(${r.tipo})</small></div>` : '';
        }).join('') : '<div class="map-related-empty">No tiene relaciones.</div>';
        document.getElementById('infoRelatedDocs').innerHTML = relHtml;

        document.getElementById('infoReasons').innerHTML = rels.length
            ? rels.map(r => `<div class="map-related-item">${esc(r.tipo)} — ${r.origen === 'ia' ? 'Detectada por IA' : 'Creada manualmente'}</div>`).join('')
            : '<div class="map-related-empty">Sin relaciones.</div>';
    }

    function openManualForm(sourceId) {
        const projectId = projectSelect.value;
        const docs = DataStore.getActiveDocs().filter(d => d.proyecto === projectId);
        if (docs.length < 2) { alert('Se necesitan al menos 2 documentos en el proyecto.'); return; }

        manualForm.style.display = 'flex';
        const opts = docs.map(d => `<option value="${d.id}" ${d.id === sourceId ? 'selected' : ''}>${esc(d.titulo)}</option>`).join('');
        manualSource.innerHTML = `<option value="">Seleccionar...</option>${opts}`;
        manualTarget.innerHTML = `<option value="">Seleccionar...</option>${opts}`;
        if (sourceId) manualSource.value = sourceId;
    }

    document.getElementById('manualSaveBtn').addEventListener('click', () => {
        const src = manualSource.value;
        const tgt = manualTarget.value;
        const tipo = document.getElementById('manualType').value;
        if (!src || !tgt || src === tgt) { alert('Selecciona dos documentos diferentes.'); return; }
        DataStore.addRelation({ sourceId: src, targetId: tgt, tipo, origen: 'manual', projectId: projectSelect.value });
        manualForm.style.display = 'none';
        loadMap(projectSelect.value);
    });

    document.getElementById('manualFormClose').addEventListener('click', () => { manualForm.style.display = 'none'; });
    document.getElementById('ctxCloseBtn').addEventListener('click', () => { ctxMenu.style.display = 'none'; });
    document.getElementById('infoPanelClose').addEventListener('click', () => {
        infoDetail.style.display = 'none';
        infoPanelEmpty.style.display = 'flex';
    });

    createRelBtn.addEventListener('click', () => openManualForm(null));

    function updateStats(projectId) {
        const docs = DataStore.getActiveDocs().filter(d => d.proyecto === projectId);
        const rels = DataStore.getRelationsForProject(projectId);
        statDocs.textContent = docs.length;
        statIa.textContent = rels.filter(r => r.origen === 'ia').length;
        statManual.textContent = rels.filter(r => r.origen === 'manual').length;
    }

    // Project change
    projectSelect.addEventListener('change', () => {
        loadMap(projectSelect.value);
        centerGraph();
    });

    // Toggle filters
    toggleIa.addEventListener('change', () => loadMap(projectSelect.value));
    toggleManual.addEventListener('change', () => loadMap(projectSelect.value));

    // Search filter
    mapSearch.addEventListener('input', () => {
        const q = mapSearch.value.toLowerCase();
        mapNodes.querySelectorAll('.map-node').forEach(el => {
            el.style.display = el.textContent.toLowerCase().includes(q) ? '' : 'none';
        });
    });

    // Init
    loadMap(projectSelect.value);
});
