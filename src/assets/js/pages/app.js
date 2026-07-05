// ============================
// EFECTO ESCRITURA
// ============================

const texto = `
Resumen Ejecutivo Q2 2026

Ingresos: S/ 152,000
Costos: S/ 89,500

La empresa presenta un crecimiento sostenido del 14% respecto al periodo anterior.
`;

const cardText = document.querySelector(".card p");

if(cardText){

    let i = 0;

    function escribir(){

        if(i < texto.length){
            cardText.textContent += texto.charAt(i);
            i++;
            setTimeout(escribir, 20);
        }

    }

    cardText.textContent = "";
    escribir();

}

// ============================
// ANIMACIÓN HERO
// ============================

const hero = document.querySelector(".hero-content");

if(hero){

    hero.style.opacity = "0";
    hero.style.transform = "translateY(30px)";

    setTimeout(() => {

        hero.style.transition = "all 1s ease";

        hero.style.opacity = "1";
        hero.style.transform = "translateY(0)";

    }, 200);

}

// ============================
// SCROLL SUAVE
// ============================

document.querySelectorAll('a[href^="#"]').forEach(link => {

    link.addEventListener("click", e => {

        e.preventDefault();

        const destino = document.querySelector(
            link.getAttribute("href")
        );

        if(destino){

            destino.scrollIntoView({
                behavior:"smooth"
            });

        }

    });

});