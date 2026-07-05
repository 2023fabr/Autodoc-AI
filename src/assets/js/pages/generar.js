document.addEventListener('DOMContentLoaded', () => {

    const form = document.getElementById('docForm');
    const btn = document.getElementById('btnSubmit');
    const resultado = document.getElementById('resultado');
    const objetivo = document.getElementById('objetivo');
    const objetivoOtroLabel = document.getElementById('objetivoOtroLabel');
    const objetivoOtro = document.getElementById('objetivoOtro');

    objetivo.addEventListener('change', () => {
        if (objetivo.value === 'Otros') {
            objetivoOtroLabel.classList.remove('hidden');
            objetivoOtro.required = true;
        } else {
            objetivoOtroLabel.classList.add('hidden');
            objetivoOtro.required = false;
            objetivoOtro.value = '';
        }
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const cliente = document.getElementById('cliente').value.trim();
        const sector = document.getElementById('sector').value.trim();
        let tipo = objetivo.value;
        const objetivoPersonalizado = objetivoOtro.value.trim();
        const titulo = document.getElementById('titulo').value.trim();
        const descripcion = document.getElementById('descripcion').value.trim();

        if (tipo === 'Otros') tipo = objetivoPersonalizado || 'Documento personalizado';
        if (!cliente || !sector || !tipo || !titulo || !descripcion) {
            alert('Completa todos los campos obligatorios.');
            return;
        }

        btn.disabled = true;
        btn.textContent = 'Analizando datos...';

        const data = { titulo, cliente, sector, tipo, descripcion };

        setTimeout(() => {
            const doc = IA.generateDoc(data);
            DataStore.saveDoc(doc);

            // Auto-detect IA relations
            const docs = DataStore.getActiveDocs().filter(d => d.proyecto === doc.proyecto);
            const newRels = IA.detectRelations(docs);
            newRels.forEach(r => DataStore.addRelation(r));

            mostrarResultado(doc);

            btn.disabled = false;
            btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg> Generar documento';
            form.reset();
            objetivoOtroLabel.classList.add('hidden');
            objetivoOtro.required = false;
        }, 900);
    });

    function mostrarResultado(doc) {
        resultado.classList.remove('empty');
        resultado.innerHTML = `
            <div class="result-header">
                <div>
                    <span class="result-badge">${esc(doc.tipo)}</span>
                    <span class="result-badge result-badge-sec">${esc(doc.sector)}</span>
                </div>
                <div class="result-actions">
                    <a href="biblioteca.html" class="result-btn">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>
                        Ir a Biblioteca
                    </a>
                </div>
            </div>
            <h3>${esc(doc.titulo)}</h3>
            <div class="result-meta">
                <span><strong>Cliente:</strong> ${esc(doc.cliente)}</span>
                <span><strong>Versión:</strong> ${doc.version}</span>
                <span><strong>Fecha:</strong> ${formatDate(doc.fecha)}</span>
                <span><strong>Estado:</strong> ${doc.estado}</span>
            </div>
            <div class="doc-preview">
                <div class="doc-preview-section">
                    <h4>Resumen IA</h4>
                    <p>${esc(doc.resumen)}</p>
                </div>
                <div class="doc-preview-section">
                    <h4>Estructura sugerida</h4>
                    <ul>${doc.estructura.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
                </div>
                <div class="doc-preview-section">
                    <h4>Contenido generado</h4>
                    <pre class="doc-content">${doc.contenido}</pre>
                </div>
                <div class="doc-preview-section">
                    <h4>Recomendaciones</h4>
                    <ul>${doc.recomendaciones.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
                </div>
            </div>
        `;
        resultado.scrollIntoView({ behavior: 'smooth' });
    }
});
