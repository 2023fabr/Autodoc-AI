/* ============================
   COMPONENT - Dropdown menu
   ============================ */

function initDropdowns() {
    const toggles = document.querySelectorAll(".menu-toggle");
    
    toggles.forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const li = btn.closest(".menu-group");
            const isOpen = li.classList.toggle("open");
            btn.setAttribute("aria-expanded", isOpen);
        });
    });

    document.addEventListener("click", (e) => {
        if (!e.target.closest(".menu-group")) {
            document.querySelectorAll(".menu-group.open").forEach(group => {
                group.classList.remove("open");
                const btn = group.querySelector(".menu-toggle");
                if (btn) btn.setAttribute("aria-expanded", "false");
            });
        }
    });
}