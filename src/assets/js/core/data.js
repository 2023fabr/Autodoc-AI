/* ============================
   CORE - Data Store (localStorage)
   ============================ */

const AUTODOC_KEYS = {
    docs: 'autodoc_documentos',
    projects: 'autodoc_proyectos',
    relations: 'autodoc_relaciones',
    chats: 'autodoc_chats',
    config: 'autodoc_config'
};

const DataStore = {
    _get(key, def = []) {
        try {
            const d = localStorage.getItem(key);
            return d ? JSON.parse(d) : def;
        } catch { return def; }
    },
    _set(key, val) {
        try { localStorage.setItem(key, JSON.stringify(val)); return true; }
        catch { return false; }
    },

    // --- Documentos ---
    getDocs() {
        return this._get(AUTODOC_KEYS.docs);
    },
    getDoc(id) {
        return this.getDocs().find(d => d.id === id) || null;
    },
    saveDoc(doc) {
        const docs = this.getDocs();
        const idx = docs.findIndex(d => d.id === doc.id);
        if (idx >= 0) docs[idx] = { ...docs[idx], ...doc, fechaMod: todayStr() };
        else docs.unshift(doc);
        this._set(AUTODOC_KEYS.docs, docs);
        return doc;
    },
    deleteDoc(id) {
        let docs = this.getDocs();
        docs = docs.filter(d => d.id !== id);
        this._set(AUTODOC_KEYS.docs, docs);
    },
    toggleFav(id) {
        const docs = this.getDocs();
        const d = docs.find(x => x.id === id);
        if (d) d.favorito = !d.favorito;
        this._set(AUTODOC_KEYS.docs, docs);
        return d ? d.favorito : false;
    },
    getActiveDocs() {
        return this.getDocs().filter(d => !d.deleted);
    },
    getTrash() {
        return this.getDocs().filter(d => d.deleted);
    },
    emptyTrash() {
        let docs = this.getDocs();
        docs = docs.filter(d => !d.deleted);
        this._set(AUTODOC_KEYS.docs, docs);
    },

    // --- Proyectos ---
    getProjects() {
        return this._get(AUTODOC_KEYS.projects, [
            { id: 'auditoria-2026', nombre: 'Auditoría 2026' },
            { id: 'legal-abc', nombre: 'Legal ABC' },
            { id: 'finanzas-q1', nombre: 'Finanzas Q1' }
        ]);
    },
    getProject(id) {
        return this.getProjects().find(p => p.id === id) || null;
    },
    getDocCountByProject(projectId) {
        return this.getDocs().filter(d => d.proyecto === projectId && !d.deleted).length;
    },

    // --- Relaciones (mapa) ---
    getRelations() {
        return this._get(AUTODOC_KEYS.relations);
    },
    getRelationsForProject(projectId) {
        return this.getRelations().filter(r => r.projectId === projectId);
    },
    addRelation(rel) {
        const rels = this.getRelations();
        rels.push({ id: genId(), ...rel, fecha: todayStr() });
        this._set(AUTODOC_KEYS.relations, rels);
    },
    removeRelation(id) {
        let rels = this.getRelations();
        rels = rels.filter(r => r.id !== id);
        this._set(AUTODOC_KEYS.relations, rels);
    },
    getIaRelations(projectId) {
        return this.getRelationsForProject(projectId).filter(r => r.origen === 'ia');
    },
    getManualRelations(projectId) {
        return this.getRelationsForProject(projectId).filter(r => r.origen === 'manual');
    },

    // --- Chats ---
    getChats() {
        return this._get(AUTODOC_KEYS.chats);
    },
    getCurrentChat() {
        const chats = this.getChats();
        return chats.length > 0 ? chats[chats.length - 1] : null;
    },
    saveChat(chat) {
        const chats = this.getChats();
        const idx = chats.findIndex(c => c.id === chat.id);
        if (idx >= 0) chats[idx] = chat;
        else chats.push(chat);
        this._set(AUTODOC_KEYS.chats, chats);
    },
    deleteChat(id) {
        let chats = this.getChats();
        chats = chats.filter(c => c.id !== id);
        this._set(AUTODOC_KEYS.chats, chats);
    },
    clearChats() {
        this._set(AUTODOC_KEYS.chats, []);
    },
    addMessage(chatId, rol, contenido) {
        const chats = this.getChats();
        const chat = chats.find(c => c.id === chatId);
        if (chat) {
            chat.mensajes.push({ rol, contenido, ts: Date.now() });
            chat.fecha = todayStr();
            if (chat.mensajes.length === 1) chat.titulo = contenido.slice(0, 60);
            this._set(AUTODOC_KEYS.chats, chats);
        }
    },
    createNewChat() {
        const chat = {
            id: genId(),
            titulo: 'Nuevo chat',
            fecha: todayStr(),
            mensajes: []
        };
        this.saveChat(chat);
        return chat;
    },

    // --- Actividad (derivada) ---
    getActivityFeed(limit = 20) {
        const docs = this.getDocs();
        const activities = [];
        docs.forEach(d => {
            activities.push({
                icon: 'document',
                title: `Documento generado: <strong>${esc(d.titulo)}</strong> para ${esc(d.cliente)}`,
                type: 'Generación',
                time: d.fecha,
                dot: 'var(--secondary)'
            });
            if (d.fechaMod && d.fechaMod !== d.fecha) {
                activities.push({
                    icon: 'edit',
                    title: `Modificación: <strong>${esc(d.titulo)}</strong>`,
                    type: 'Edición',
                    time: d.fechaMod,
                    dot: 'var(--warning)'
                });
            }
        });
        const rels = this.getRelations();
        rels.forEach(r => {
            const src = this.getDoc(r.sourceId);
            const tgt = this.getDoc(r.targetId);
            if (src && tgt) {
                activities.push({
                    icon: 'nodes',
                    title: `Relación ${r.origen === 'ia' ? 'IA' : 'manual'}: <strong>${esc(src.titulo)}</strong> &rarr; <strong>${esc(tgt.titulo)}</strong>`,
                    type: r.origen === 'ia' ? 'Relación IA' : 'Relación manual',
                    time: r.fecha,
                    dot: r.origen === 'ia' ? 'var(--primary)' : 'var(--secondary)'
                });
            }
        });
        activities.sort((a, b) => {
            if (a.time === b.time) return 0;
            return a.time > b.time ? -1 : 1;
        });
        return activities.slice(0, limit);
    }
};

// --- Helpers ---
function genId() {
    return 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
}

function todayStr() {
    return new Date().toISOString().slice(0, 10);
}

function formatDate(iso) {
    if (!iso) return '—';
    const p = iso.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
}

function esc(v) {
    if (v == null) return '';
    return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function nl2br(text) {
    return esc(text).replace(/\n/g, '<br>');
}

function formatSize(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(i > 0 ? 1 : 0) + ' ' + units[i];
}

// --- Simulated IA ---
const IA = {
    generateDoc(data) {
        const plantillas = {
            'Informar': {
                estructura: ['Resumen ejecutivo', 'Datos principales', 'Análisis situacional', 'Conclusiones', 'Recomendaciones'],
                contenido: `El presente informe tiene como objetivo presentar un análisis detallado de la situación actual de ${esc(data.cliente)} en el sector ${esc(data.sector)}. A continuación se exponen los hallazgos más relevantes identificados durante la revisión.\n\n## Datos clave\n${esc(data.descripcion)}\n\n## Análisis\nSe identificaron oportunidades de mejora en los procesos operativos y administrativos. La implementación de las recomendaciones sugeridas permitirá optimizar los resultados.`
            },
            'Analizar': {
                estructura: ['Objetivo del análisis', 'Metodología', 'Hallazgos', 'Impacto', 'Recomendaciones'],
                contenido: `## Objetivo\nRealizar un análisis exhaustivo de ${esc(data.cliente)} en el ámbito ${esc(data.sector)}.\n\n## Metodología\nRevisión documental y análisis de datos proporcionados.\n\n## Hallazgos\nBasado en la información suministrada:\n${esc(data.descripcion)}\n\nSe concluye que existen áreas críticas que requieren atención inmediata.`
            },
            'Proponer': {
                estructura: ['Resumen ejecutivo', 'Alcance', 'Propuesta', 'Beneficios', 'Próximos pasos'],
                contenido: `## Propuesta para ${esc(data.cliente)}\n\n### Alcance\nLa presente propuesta cubre las necesidades identificadas en el sector ${esc(data.sector)}.\n\n### Desarrollo\n${esc(data.descripcion)}\n\n### Beneficios esperados\n- Optimización de procesos\n- Reducción de costos operativos\n- Mejora en la calidad del servicio`
            },
            'Formalizar': {
                estructura: ['Partes', 'Objeto', 'Cláusulas', 'Firmas'],
                contenido: `## Documento de formalización\n\n### Partes intervinientes\n${esc(data.cliente)}\n\n### Objeto\nEl presente documento tiene por objeto formalizar los términos y condiciones acordados.\n\n### Cláusulas\n${esc(data.descripcion)}\n\nEn señal de conformidad, las partes firman el presente documento.`
            },
            'Documentar procesos': {
                estructura: ['Introducción', 'Diagrama de procesos', 'Procedimientos', 'Controles', 'Anexos'],
                contenido: `## Documentación de procesos\n\n### Introducción\nEl presente documento describe los procesos de ${esc(data.cliente)} en el sector ${esc(data.sector)}.\n\n### Procedimientos\n${esc(data.descripcion)}\n\n### Controles\nSe recomienda establecer puntos de control en cada etapa crítica del proceso.`
            },
            'Evaluar riesgos': {
                estructura: ['Alcance', 'Identificación de riesgos', 'Matriz de impacto', 'Plan de mitigación'],
                contenido: `## Evaluación de riesgos\n\n### Alcance\nEvaluación realizada para ${esc(data.cliente)} en el contexto de ${esc(data.sector)}.\n\n### Identificación\n${esc(data.descripcion)}\n\n### Matriz de impacto\nSe han clasificado los riesgos según su probabilidad e impacto potencial.\n\n### Mitigación\nSe proponen medidas correctivas y preventivas para cada riesgo identificado.`
            }
        };
        const defaultPlantilla = {
            estructura: ['Introducción', 'Desarrollo', 'Conclusiones'],
            contenido: `Documento generado para ${esc(data.cliente)}\n\n${esc(data.descripcion)}`
        };
        const plantilla = plantillas[data.tipo] || defaultPlantilla;

        const resumen = data.descripcion.length > 200
            ? data.descripcion.slice(0, 200) + '...'
            : data.descripcion;

        const recs = [
            `Validar cifras, fechas y nombres antes de exportar.`,
            `Revisar el tono según el cliente y el nivel de formalidad requerido.`,
            `Guardar una versión final después de la aprobación interna.`,
            `Documento adaptado al sector ${esc(data.sector)}.`
        ];

        if (data.tipo === 'Evaluar riesgos') recs.unshift('Incluir matriz de probabilidad e impacto.');
        if (data.tipo === 'Proponer') recs.unshift('Asegurar que la propuesta incluya costos y plazos.');

        return {
            id: genId(),
            titulo: data.titulo,
            cliente: data.cliente,
            sector: data.sector,
            tipo: data.tipo,
            descripcion: data.descripcion,
            contenido: plantilla.contenido,
            estructura: plantilla.estructura,
            resumen,
            recomendaciones: recs,
            formato: 'PDF',
            proyecto: 'auditoria-2026',
            tags: [data.sector, data.tipo],
            favorito: false,
            deleted: false,
            version: 'v1.0',
            versiones: [{ version: 'v1.0', fecha: todayStr(), cambios: 'Versión inicial generada por IA' }],
            fecha: todayStr(),
            fechaMod: todayStr(),
            tamaño: Math.floor(15000 + Math.random() * 85000),
            estado: 'Borrador',
            origen: 'ia',
            paginaOrigen: 'generar'
        };
    },

    chatResponse(msg, docs) {
        const m = msg.toLowerCase();
        let text;
        if (m.includes('contrato') || m.includes('cláusula') || m.includes('clausula')) {
            text = 'Para un contrato, revisaría: partes, objeto, obligaciones, plazos, penalidades, confidencialidad y solución de controversias. ¿Tienes algún borrador o condiciones que quieras estructurar?';
        } else if (m.includes('resum') || m.includes('resume')) {
            text = 'Puedo reducir el contenido a: objetivo, hallazgo principal, impacto para el cliente y acción recomendada. Ese formato funciona bien para gerentes y socios. ¿Qué documento necesitas resumir?';
        } else if (m.includes('auditor') || m.includes('riesgo')) {
            text = 'Para auditoría conviene separar cada punto en: hallazgo, evidencia, riesgo, impacto y recomendación. Así el documento queda trazable y fácil de aprobar.';
        } else if (m.includes('financiero') || m.includes('reporte') || m.includes('ingreso')) {
            text = 'En un informe financiero incluiría: variación de ingresos, costos, margen, flujo de caja, alertas y una conclusión ejecutiva con acciones sugeridas. ¿Tienes cifras disponibles?';
        } else if (m.includes('hola') || m.includes('buenos') || m.includes('buenas')) {
            text = '¡Hola! Soy el asistente documental de AutoDoc AI. Puedo ayudarte a analizar documentos, redactar contenido, resumir información y mucho más. ¿En qué puedo ayudarte hoy?';
        } else if (docs.length > 0) {
            const docsStr = docs.slice(0, 3).map(d => `- "${d.titulo}" (${d.cliente})`).join('\n');
            text = `Tengo acceso a ${docs.length} documento(s) en tu biblioteca. Entre ellos:\n${docsStr}\n\n¿Sobre cuál te gustaría que trabajemos?`;
        } else {
            text = 'Puedo ayudarte a transformar datos sueltos en documentos profesionales. Indica el tipo de documento, cliente, sector y objetivo para proponerte una estructura lista para editar.';
        }
        return nl2br(text);
    },

    detectRelations(docs) {
        const rels = [];
        for (let i = 0; i < docs.length; i++) {
            for (let j = i + 1; j < docs.length; j++) {
                const a = docs[i], b = docs[j];
                if (a.deleted || b.deleted) continue;
                if (a.proyecto !== b.proyecto) continue;
                let tipo = null;
                if (a.cliente === b.cliente) tipo = 'Relacionado';
                else if (a.sector === b.sector && a.sector !== '') tipo = 'Complementa';
                else if (a.tipo === b.tipo) tipo = 'Referencia';
                if (tipo) {
                    const exists = DataStore.getRelations().some(r =>
                        ((r.sourceId === a.id && r.targetId === b.id) || (r.sourceId === b.id && r.targetId === a.id)) &&
                        r.projectId === a.proyecto
                    );
                    if (!exists) {
                        rels.push({
                            id: genId(),
                            sourceId: a.id,
                            targetId: b.id,
                            tipo,
                            origen: 'ia',
                            projectId: a.proyecto,
                            fecha: todayStr()
                        });
                    }
                }
            }
        }
        return rels;
    }
};
