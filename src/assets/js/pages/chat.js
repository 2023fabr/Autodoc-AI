document.addEventListener('DOMContentLoaded', () => {

    const chatWindow = document.getElementById('chatWindow');
    const welcome = document.getElementById('welcome');
    const messages = document.getElementById('messages');
    const chatForm = document.getElementById('chatForm');
    const chatInput = document.getElementById('chatInput');
    const sendBtn = document.getElementById('sendBtn');
    const historyList = document.getElementById('historyList');
    const newChatBtn = document.getElementById('newChatBtn');
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('chatSidebar');
    const chatSearch = document.getElementById('chatSearch');
    const attachBtn = document.getElementById('attachBtn');
    const libraryBtn = document.getElementById('libraryBtn');

    let currentChat = null;
    let attachedDocId = null;

    // Input auto-resize & enable send
    chatInput.addEventListener('input', () => {
        sendBtn.disabled = !chatInput.value.trim();
    });
    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            chatForm.dispatchEvent(new Event('submit'));
        }
    });

    // Sidebar toggle
    sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('open'));

    // New chat
    newChatBtn.addEventListener('click', () => {
        currentChat = DataStore.createNewChat();
        renderChat();
        renderHistory();
    });

    // Attach local file (attachBtn) — uploads and saves to biblioteca
    attachBtn.addEventListener('click', () => {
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
                descripcion: 'Archivo subido desde Chat IA.',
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
            attachedDocId = doc.id;
            document.getElementById('activeDocBadge').style.display = 'flex';
            document.getElementById('activeDocName').textContent = doc.titulo;
            addAIMsg(`Archivo <strong>${esc(doc.titulo)}</strong> subido y adjuntado a la conversaci&oacute;n. Ya est&aacute; disponible en la <a href="biblioteca.html" style="color:var(--secondary);">Biblioteca</a>. ¿Sobre qu&eacute; aspecto quieres consultar?`);
        };
        input.click();
    });
    libraryBtn.addEventListener('click', showDocPicker);

    function showDocPicker() {
        const docs = DataStore.getActiveDocs();
        if (!docs.length) {
            addAIMsg('No hay documentos en la biblioteca. Genera o sube un documento primero.');
            return;
        }
        let html = '<p>Selecciona un documento para adjuntar a esta conversaci&oacute;n:</p><div class="doc-picker">';
        docs.forEach(d => {
            html += `<button class="doc-pick-btn" data-id="${d.id}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                ${esc(d.titulo)}
            </button>`;
        });
        html += '</div>';
        addAIMsg(html);
        setTimeout(() => {
            document.querySelectorAll('.doc-pick-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = btn.dataset.id;
                    const doc = DataStore.getDoc(id);
                    if (doc) {
                        attachedDocId = id;
                        document.getElementById('activeDocBadge').style.display = 'flex';
                        document.getElementById('activeDocName').textContent = doc.titulo;
                        addAIMsg(`Documento <strong>${esc(doc.titulo)}</strong> adjuntado. ¿Sobre qué aspecto quieres consultar?`);
                    }
                });
            });
        }, 50);
    }

    // Detach document
    document.getElementById('detachDocBtn').addEventListener('click', () => {
        attachedDocId = null;
        document.getElementById('activeDocBadge').style.display = 'none';
    });

    // Send message
    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = chatInput.value.trim();
        if (!text) return;

        if (!currentChat) {
            currentChat = DataStore.createNewChat();
            renderHistory();
        }

        addUserMsg(text);
        chatInput.value = '';
        sendBtn.disabled = true;

        // Save user message
        DataStore.addMessage(currentChat.id, 'user', text);

        setTimeout(() => {
            const docs = attachedDocId ? [DataStore.getDoc(attachedDocId)].filter(Boolean) : DataStore.getActiveDocs();
            const response = IA.chatResponse(text, docs);
            addAIMsg(response);
            DataStore.addMessage(currentChat.id, 'ai', response);
            renderHistory();
        }, 600 + Math.random() * 400);
    });

    // Search conversations (with filter persistence)
    function applySearchFilter() {
        const q = chatSearch.value.toLowerCase().trim();
        document.querySelectorAll('.history-item').forEach(item => {
            item.style.display = (!q || item.textContent.toLowerCase().includes(q)) ? '' : 'none';
        });
    }
    chatSearch.addEventListener('input', applySearchFilter);

    // Helpers
    function addUserMsg(text) {
        hideWelcome();
        const div = document.createElement('div');
        div.className = 'msg msg-user';
        div.innerHTML = `
            <div class="msg-avatar user-avatar">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            </div>
            <div class="msg-body">
                <div class="msg-content"><p>${esc(text)}</p></div>
            </div>`;
        messages.appendChild(div);
        scrollBottom();
    }

    function addAIMsg(html) {
        hideWelcome();
        const div = document.createElement('div');
        div.className = 'msg msg-ai';
        div.innerHTML = `
            <div class="msg-avatar">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a4 4 0 0 1 4 4v2a4 4 0 0 1-8 0V6a4 4 0 0 1 4-4z"></path><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path></svg>
            </div>
            <div class="msg-body">
                <div class="msg-content">${html}</div>
                <div class="msg-actions">
                    <button class="msg-action" title="Copiar" onclick="navigator.clipboard.writeText(this.closest('.msg-body').textContent.trim())">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                    </button>
                </div>
            </div>`;
        messages.appendChild(div);
        scrollBottom();
    }

    function hideWelcome() {
        welcome.style.display = 'none';
        messages.style.display = 'flex';
    }

    function scrollBottom() {
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }

    function renderChat() {
        messages.innerHTML = '';
        messages.style.display = 'none';
        welcome.style.display = 'flex';
        if (currentChat && currentChat.mensajes.length) {
            hideWelcome();
            currentChat.mensajes.forEach(m => {
                const div = document.createElement('div');
                if (m.rol === 'user') {
                    div.className = 'msg msg-user';
                    div.innerHTML = `<div class="msg-avatar user-avatar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg></div><div class="msg-body"><div class="msg-content"><p>${esc(m.contenido)}</p></div></div>`;
                } else {
                    div.className = 'msg msg-ai';
                    div.innerHTML = `<div class="msg-avatar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a4 4 0 0 1 4 4v2a4 4 0 0 1-8 0V6a4 4 0 0 1 4-4z"></path><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path></svg></div><div class="msg-body"><div class="msg-content">${m.contenido}</div></div>`;
                }
                messages.appendChild(div);
            });
            scrollBottom();
        }
    }

    function renderHistory() {
        const chats = DataStore.getChats();
        if (!chats.length) {
            historyList.innerHTML = `<div class="history-empty">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                <span>Aún no hay conversaciones</span>
            </div>`;
            return;
        }
        historyList.innerHTML = chats.slice().reverse().map(c => `
            <div class="history-item-wrap ${currentChat && c.id === currentChat.id ? 'active' : ''}">
                <button class="history-item" data-id="${c.id}">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                    <span>${esc(c.titulo)}</span>
                    <small>${formatDate(c.fecha)}</small>
                </button>
                <button class="history-del-btn" title="Eliminar conversaci&oacute;n" data-id="${c.id}">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
            </div>
        `).join('');

        historyList.querySelectorAll('.history-item').forEach(item => {
            item.addEventListener('click', () => {
                const id = item.dataset.id;
                const chats = DataStore.getChats();
                currentChat = chats.find(c => c.id === id) || null;
                renderChat();
                renderHistory();
            });
        });

        historyList.querySelectorAll('.history-del-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                if (confirm('¿Eliminar esta conversación?')) {
                    if (currentChat && currentChat.id === id) {
                        currentChat = null;
                        attachedDocId = null;
                        document.getElementById('activeDocBadge').style.display = 'none';
                        renderChat();
                    }
                    DataStore.deleteChat(id);
                    renderHistory();
                }
            });
        });

        applySearchFilter();
    }

    // Init
    const lastChat = DataStore.getCurrentChat();
    if (lastChat && lastChat.mensajes.length) {
        currentChat = lastChat;
        renderChat();
    }
    renderHistory();
});
