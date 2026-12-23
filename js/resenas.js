/* Reseñas de Google. Copiarlas tal cual están en la ficha. Con la lista vacía, la sección no se muestra.
   Ejemplo:  { nombre: "Nombre como figura en Google", texto: "Texto completo de la reseña" },
   Se puede sumar  estrellas: 5  para mostrar el puntaje de esa reseña. */
const RESENAS = [
  { nombre: "Celia Marcos Martínez", texto: "Vinimos de España a conocer Córdoba y Argentina y nos encantó quedarnos en las cabañas El Capricho. Los dueños muy atentos de todo lo que necesitamos y la piscina muy limpia. Entorno tranquilo, recomendable. Volveremos!!!!" },
  { nombre: "Maria del Pilar Membrives", texto: "Increíble la estadia! El lugar perfecto para compartir con amigos y familia. Los dueños son muy amables y estan siempre disponibles. Definitivamente voy a volver !" },
  { nombre: "Facundo Del Giudice", texto: "Excelentes! fuimos con amigos y la pasamos 10 puntos, cada cabaña tiene su propia parrilla, clave! Tienen una pile divina pero no la usamos porque íbamos directo caminando al río que está pegado a las cabañas! Mención aparte para los anfitriones que son muy muy amables, súper recomiendo. Volveremos!" },
  { nombre: "Joaquin Baez", texto: "Un lugar hermoso para hospedarse! Las cabañas son muy lindas, grandes y en un lugar rodeadas de naturaleza. Los anfitriones excelentes, Elio y Mari nos trataron de primera, nos hicieron sentir como en casa. Volvería sin dudarlo, súper recomendable!" },
  { nombre: "Lourdes Delluanne", texto: "Los dueños super atentos! Pase unos días allí con amigas. Excelente estadía, la cabaña muy bien equipada, tenemos bajada al río. La verdad espectacular, recomiendo!!! Volveremos sin dudas" },
  { nombre: "Cata Moroni", texto: "Fuimos con un grupo de amigos y tuvimos una gran estadía! Las cabañas están super bien equipadas y re bien ubicadas! Está el río ahí al lado un placer! Los anfitriones super amables. Sin dudas volveremos!!" },
  { nombre: "Iñaki Podesta", texto: "Un lujo todo, cómodas, equipadas, al lado del río y lo mejor, sus dueños… Hasta la próxima!" },
];

(() => {
  const sec = document.querySelector("#resenas");
  if (!sec || !RESENAS.length) return;
  sec.hidden = false;
  const cinta = sec.querySelector(".cinta"), boton = sec.querySelector(".pausa");
  const tarjeta = ({ nombre, estrellas, texto }, copia) => {
    const f = document.createElement("figure"), q = document.createElement("blockquote"), c = document.createElement("figcaption"), e = document.createElement("span");
    if (estrellas) { e.className = "estrellas"; e.setAttribute("role", "img"); e.setAttribute("aria-label", `${estrellas} de 5 estrellas`); e.textContent = "★".repeat(estrellas) + "☆".repeat(5 - estrellas); f.append(e); }
    q.textContent = texto; c.textContent = nombre;
    if (copia) f.setAttribute("aria-hidden", "true");
    f.append(q, c);
    return f;
  };
  RESENAS.forEach((r) => cinta.append(tarjeta(r)));

  // Con movimiento reducido queda una fila que se desliza a mano
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const largoReal = cinta.children.length;
  for (let v = 0; v < Math.max(1, Math.ceil(3000 / (largoReal * 380))); v++) RESENAS.forEach((r) => cinta.append(tarjeta(r, true)));
  boton.hidden = false;

  let x = 0, antes = 0, visible = false, enfocada = false, detenida = false, espera = 0;
  const vuelta = () => cinta.children[largoReal].offsetLeft - cinta.children[0].offsetLeft;
  const paso = (t) => {
    if (!visible) return;
    const dt = Math.min(50, t - antes); antes = t;
    if (enfocada || detenida || t < espera) x = cinta.scrollLeft; // la persona manda
    else { x += dt * 0.045; const v = vuelta(); if (x >= v) x -= v; cinta.scrollLeft = x; }
    requestAnimationFrame(paso);
  };
  new IntersectionObserver(([e]) => {
    const antesVisible = visible; visible = e.isIntersecting;
    if (visible && !antesVisible) { antes = performance.now(); requestAnimationFrame(paso); }
  }).observe(cinta);
  cinta.addEventListener("wheel", (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) espera = performance.now() + 1200; }, { passive: true });
  cinta.addEventListener("focus", () => { enfocada = cinta.matches(":focus-visible"); });
  cinta.addEventListener("blur", () => { enfocada = false; });
  ["touchstart", "touchmove", "touchend"].forEach((n) => cinta.addEventListener(n, () => { espera = performance.now() + 2500; }, { passive: true }));
  boton.addEventListener("click", () => { detenida = !detenida; boton.textContent = detenida ? "Reanudar" : "Pausar"; });
})();
