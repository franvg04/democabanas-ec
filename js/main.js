(() => {
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  // Celular: el botón fijo aparece cuando no hay otro a la vista
  const float = $(".float"), aLaVista = new Set();
  float.classList.add("oculto");
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? aLaVista.add(e.target) : aLaVista.delete(e.target)));
    float.classList.toggle("oculto", aLaVista.size > 0);
  });
  $$("main .btn").forEach((b) => io.observe(b));

  // Encabezado
  const top = $(".top"); let previo = 0;
  addEventListener("scroll", () => {
    const y = scrollY;
    top.classList.toggle("solido", y > innerHeight * 0.6);
    if (Math.abs(y - previo) > 6) { top.classList.toggle("arriba", y > previo && y > innerHeight * 0.6); previo = y; }
  }, { passive: true });

  // Sin GSAP o con movimiento reducido, la página queda completa y quieta
  if (!window.gsap || !window.ScrollTrigger || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.registerPlugin(ScrollTrigger);
  root.classList.add("con-gsap");

  // Desplazamiento con inercia (en táctil queda el nativo)
  if (window.Lenis) {
    const lenis = new Lenis({ lerp: 0.09, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Recorrido
  const escena = $(".escena"), caps = $$(".cap");
  const cine = window.Cine?.iniciar(escena);
  if (cine) {
    root.classList.add("con-cine");
    const mostrar = (x) => {
      const i = Math.min(3, Math.floor(x)), f = x - i;
      const n = f < 0.6 || i === 3 ? i : f > 0.86 ? i + 1 : -1;
      caps.forEach((c, k) => c.classList.toggle("on", k === n));
    };
    requestAnimationFrame(() => requestAnimationFrame(() => mostrar(0)));
    ScrollTrigger.create({ trigger: ".cine", start: "top top", end: "bottom bottom", onUpdate: (s) => { const x = s.progress * 3.6; cine.set(x); mostrar(x); } });
  }

  // Titulares: cada palabra sube desde su máscara
  const partir = (el) => {
    const ps = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    ps.forEach((p, i) => { const m = document.createElement("span"), s = document.createElement("span"); m.className = "pal"; s.textContent = p; m.append(s); el.append(m); if (i < ps.length - 1) el.append(" "); });
    return $$(".pal > span", el);
  };
  $$("[data-split]").forEach((el) => {
    gsap.from(partir(el), { yPercent: 118, duration: 1.3, ease: "expo.out", stagger: 0.07, scrollTrigger: { trigger: el, start: "top 86%" } });
  });

  // Frase: se enciende palabra por palabra al ritmo del scroll
  const frase = $("[data-palabras]");
  frase.innerHTML = frase.textContent.trim().split(/\s+/).map((p) => `<span>${p}</span>`).join(" ");
  gsap.fromTo(frase.children, { opacity: 0.14 }, { opacity: 1, ease: "none", stagger: 0.5, scrollTrigger: { trigger: frase, start: "top 78%", end: "bottom 48%", scrub: true } });

  const mm = gsap.matchMedia();
  mm.add({ ancho: "(min-width: 821px) and (min-height: 600px)", angosto: "(max-width: 820px), (max-height: 599px)" }, (ctx) => {
    const { ancho } = ctx.conditions;

    // Estadías
    $$(".panel").forEach((p) => {
      gsap.fromTo($("img", p), { yPercent: -5 }, { yPercent: 5, ease: "none", scrollTrigger: { trigger: p, start: "top bottom", end: "bottom top", scrub: true } });
    });
    if (ancho) $$(".panel").slice(0, -1).forEach((p) => gsap.to(p, { scale: 0.9, opacity: 0.35, ease: "none", scrollTrigger: { trigger: p.nextElementSibling, start: "top bottom", end: "top top", scrub: true } }));

    // Pileta
    gsap.timeline({ scrollTrigger: { trigger: ".pileta", start: "top 60%", end: "bottom bottom", scrub: true } })
      .fromTo(".pileta-foto", { clipPath: ancho ? "inset(24% 34% 24% 34% round 4px)" : "inset(27% 18% 27% 18% round 4px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "power2.inOut", duration: 0.75 }, 0)
      .fromTo(".pileta-foto img", { scale: 1.45 }, { scale: 1, ease: "power2.inOut", duration: 0.75 }, 0)
      .fromTo(".pileta p", { opacity: 0, y: 24 }, { opacity: 1, y: 0, ease: "power2.out", duration: 0.15 }, 0.68)
      .to({}, { duration: 0.17 });

    // Un día acá
    const dia = $(".dia"), tira = $(".tira");
    if (ancho) {
      dia.classList.add("fija");
      const largo = () => tira.scrollWidth - innerWidth;
      const viaje = gsap.to(tira, { x: () => -largo(), ease: "none", scrollTrigger: { trigger: ".dia-escena", start: "top top", end: () => "+=" + largo(), pin: true, scrub: true, invalidateOnRefresh: true } });
      $$("figure img", tira).forEach((im) => {
        gsap.fromTo(im, { xPercent: -8 }, { xPercent: 8, ease: "none", scrollTrigger: { trigger: im.parentNode, containerAnimation: viaje, start: "left right", end: "right left", scrub: true } });
      });
    }

    // Conversación
    gsap.from(".msg", { opacity: 0, scale: 0.9, y: 22, duration: 0.8, ease: "expo.out", stagger: 0.55, scrollTrigger: { trigger: ".chat", start: "top 74%" } });

    // Cierre
    gsap.fromTo(".final > img", { yPercent: 9, scale: 1.12 }, { yPercent: 0, scale: 1, ease: "none", scrollTrigger: { trigger: ".final", start: "top bottom", end: "bottom bottom", scrub: true } });

    // Botones con leve atracción al cursor
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) $$("main .btn").filter((b) => !b.closest(".cap")).forEach((b) => {
      const x = gsap.quickTo(b, "x", { duration: 0.7, ease: "power3" }), y = gsap.quickTo(b, "y", { duration: 0.7, ease: "power3" });
      b.onpointermove = (e) => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.18); y((e.clientY - r.top - r.height / 2) * 0.28); };
      b.onpointerleave = () => { x(0); y(0); };
    });

    return () => dia.classList.remove("fija");
  });

  // Firma del pie: letra por letra
  const firma = $(".firma");
  firma.innerHTML = [...firma.textContent].map((c) => `<span>${c === " " ? "&nbsp;" : c}</span>`).join("");
  gsap.from(firma.children, { yPercent: 105, duration: 1.4, ease: "expo.out", stagger: 0.045, scrollTrigger: { trigger: firma, start: "top 96%" } });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
