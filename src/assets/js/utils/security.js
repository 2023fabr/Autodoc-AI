/* ============================
   UTILS - Security helpers
   ============================ */

function escapeHtml(value = "") {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function sanitizeDocument(doc) {
    return {
        ...doc,
        titulo: escapeHtml(doc.titulo || ""),
        tipo: escapeHtml(doc.tipo || ""),
        sector: escapeHtml(doc.sector || ""),
        cliente: escapeHtml(doc.cliente || ""),
        objetivo: escapeHtml(doc.objetivo || doc.tipo || ""),
        resumen: escapeHtml(doc.resumen || ""),
        fecha: escapeHtml(doc.fecha || ""),
        estado: escapeHtml(doc.estado || ""),
        version: escapeHtml(doc.version || ""),
        recomendaciones: (doc.recomendaciones || []).map(escapeHtml)
    };
}