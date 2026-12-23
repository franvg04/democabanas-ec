/* Mapa de ubicación: MapLibre GL + OpenFreeMap, con estilo propio.
   El punto sale de data-lng y data-lat en index.html (#ubicacion). */
(() => {
  const sec = document.querySelector("#ubicacion"), caja = document.querySelector(".mapa-lienzo");
  if (!sec || !caja) return;
  const punto = [+caja.dataset.lng, +caja.dataset.lat];
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tactil = matchMedia("(pointer: coarse)").matches;

  const C = { tierra: "#21130e", verde: "#2a1a11", urbano: "#28170f", agua: "#a9452a", casa: "#3b241a", calle: "#4b3025", avenida: "#7a5140", ruta: "#a87a63", luz: "#f2ece1", luz2: "#cbbab0" };
  const titulo = ["Marcellus"], texto = ["Instrument Sans"];
  const nombre = ["coalesce", ["get", "name:es"], ["get", "name"]];
  const ancho = (...p) => ["interpolate", ["exponential", 1.5], ["zoom"], ...p];
  const via = (id, clases, color, w, minzoom = 0) => ({ id, type: "line", source: "ofm", "source-layer": "transportation", minzoom, filter: ["in", ["get", "class"], ["literal", clases]], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": color, "line-width": w } });
  const borde = { "text-halo-color": C.tierra, "text-halo-width": 1.6 };

  const costanera = ["in", "Costanera Río Suquía", ["coalesce", ["get", "name"], ""]];

  // Sin "glyphs": MapLibre dibuja los nombres con las tipografías de la página
  const estilo = {
    version: 8,
    sources: { ofm: { type: "vector", url: "https://tiles.openfreemap.org/planet" } },
    layers: [
      { id: "tierra", type: "background", paint: { "background-color": C.tierra } },
      { id: "verde", type: "fill", source: "ofm", "source-layer": "landcover", filter: ["in", ["get", "class"], ["literal", ["wood", "grass", "farmland"]]], paint: { "fill-color": C.verde, "fill-opacity": 0.7 } },
      { id: "urbano", type: "fill", source: "ofm", "source-layer": "landuse", filter: ["==", ["get", "class"], "residential"], paint: { "fill-color": C.urbano } },
      { id: "rio-luz", type: "line", source: "ofm", "source-layer": "waterway", filter: ["==", ["get", "class"], "river"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": C.agua, "line-opacity": 0.28, "line-width": ancho(10, 6, 16, 60), "line-blur": ancho(10, 5, 16, 45) } },
      { id: "arroyo", type: "line", source: "ofm", "source-layer": "waterway", filter: ["!=", ["get", "class"], "river"], paint: { "line-color": C.agua, "line-opacity": 0.55, "line-width": ancho(11, 0.4, 16, 2.5) } },
      { id: "rio", type: "line", source: "ofm", "source-layer": "waterway", filter: ["==", ["get", "class"], "river"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": C.agua, "line-width": ancho(10, 1.5, 16, 9) } },
      { id: "agua", type: "fill", source: "ofm", "source-layer": "water", paint: { "fill-color": C.agua } },
      via("sendero", ["path", "track"], C.calle, ancho(14, 0.5, 17, 2), 14),
      via("calle", ["minor", "service"], C.calle, ancho(12, 0.4, 14, 1.4, 17, 11), 12),
      via("avenida", ["secondary", "tertiary"], C.avenida, ancho(10, 0.7, 14, 2.6, 17, 14)),
      via("ruta", ["motorway", "trunk", "primary"], C.ruta, ancho(8, 0.8, 14, 3.4, 17, 17)),
      { id: "costanera", type: "line", source: "ofm", "source-layer": "transportation_name", minzoom: 12, filter: costanera, layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#e3b9a4", "line-width": ancho(12, 0.8, 14, 2, 17, 9) } },
      { id: "casas", type: "fill-extrusion", source: "ofm", "source-layer": "building", minzoom: 14, paint: { "fill-extrusion-color": C.casa, "fill-extrusion-height": ["coalesce", ["get", "render_height"], 4], "fill-extrusion-opacity": 0.85 } },
      { id: "n-rio", type: "symbol", source: "ofm", "source-layer": "waterway", minzoom: 12, filter: ["==", ["get", "class"], "river"], layout: { "symbol-placement": "line", "symbol-spacing": 420, "text-field": nombre, "text-font": titulo, "text-size": 17, "text-offset": [0, 1.3] }, paint: { "text-color": "#eda68c", ...borde } },
      { id: "n-calle", type: "symbol", source: "ofm", "source-layer": "transportation_name", minzoom: 13.5, filter: ["!", costanera], layout: { "symbol-placement": "line", "symbol-spacing": 340, "text-field": nombre, "text-font": texto, "text-size": 14 }, paint: { "text-color": C.luz2, ...borde } },
      { id: "n-costanera", type: "symbol", source: "ofm", "source-layer": "transportation_name", minzoom: 13.5, filter: costanera, layout: { "symbol-placement": "line", "symbol-spacing": 260, "text-field": "Costanera Río Suquía", "text-font": texto, "text-size": 15, "text-offset": [0, -1] }, paint: { "text-color": C.luz, ...borde } },
      { id: "n-lugar", type: "symbol", source: "ofm", "source-layer": "place", filter: ["in", ["get", "class"], ["literal", ["city", "town", "village", "suburb", "neighbourhood"]]], layout: { "text-field": nombre, "text-font": titulo, "text-max-width": 8, "text-size": ["match", ["get", "class"], ["city", "town"], 23, 17] }, paint: { "text-color": C.luz, ...borde } },
    ],
  };

  const cargar = (src) => new Promise((ok, mal) => {
    const css = Object.assign(document.createElement("link"), { rel: "stylesheet", href: "js/maplibre-gl.css" });
    document.head.prepend(css); // antes que styles.css, para poder ajustarlo desde ahí
    document.head.append(Object.assign(document.createElement("script"), { src, onload: ok, onerror: mal }));
  });

  const iniciar = async () => {
    await Promise.all([cargar("js/maplibre-gl.js"), document.fonts.load('17px "Marcellus"'), document.fonts.load('13px "Instrument Sans"')]);
    // En pantallas anchas el texto ocupa la izquierda: el punto va al centro del espacio libre
    const margen = () => ({ top: 60, bottom: 0, right: 0, left: innerWidth > 820 ? innerWidth * 0.36 : 0 });
    const llegada = () => ({ center: punto, zoom: innerWidth > 820 ? 15.6 : 15.1, pitch: 52, bearing: -18, padding: margen() });

    const mapa = new maplibregl.Map({
      container: caja, style: estilo, center: [-64.5475, -32.064], zoom: 12.2, minZoom: 9, maxZoom: 18, maxPitch: 60,
      scrollZoom: false, cooperativeGestures: tactil, attributionControl: false,
      locale: {
        "Map.Title": "Mapa con la ubicación de El Capricho", "NavigationControl.ZoomIn": "Acercar", "NavigationControl.ZoomOut": "Alejar",
        "CooperativeGesturesHandler.MobileHelpText": "Usá dos dedos para mover el mapa", "CooperativeGesturesHandler.WindowsHelpText": "Usá Ctrl + rueda para acercar", "CooperativeGesturesHandler.MacHelpText": "Usá ⌘ + rueda para acercar",
      },
    });
    mapa.addControl(new maplibregl.AttributionControl({ compact: false }), "bottom-right");
    mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");

    const pin = document.createElement("div");
    pin.className = "pin";
    pin.innerHTML = '<div class="pin-cuerpo"><svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 5 28 27H4z"/><path fill="#f2ece1" d="M16 15l6.500 12h-13z"/></svg><span>El Capricho</span></div>';
    new maplibregl.Marker({ element: pin, anchor: "bottom" }).setLngLat(punto).addTo(mapa);
    pin.setAttribute("aria-label", "El Capricho");

    mapa.once("load", () => {
      sec.classList.add("lista");
      if (quieto) { mapa.jumpTo(llegada()); sec.classList.add("llego"); return; }
      // La cámara baja desde las sierras hasta la puerta cuando el mapa está a la vista
      new IntersectionObserver((es, o) => {
        if (!es[0].isIntersecting) return;
        o.disconnect();
        mapa.flyTo({ ...llegada(), duration: 4200, curve: 1.3, essential: true });
        mapa.once("moveend", () => sec.classList.add("llego"));
      }, { threshold: 0.45 }).observe(caja);
    });
    let w = innerWidth;
    addEventListener("resize", () => { if (innerWidth === w) return; w = innerWidth; if (sec.classList.contains("llego")) mapa.jumpTo(llegada()); });
    window.__mapa = mapa;
  };

  // Se descarga recién al acercarse. Si falla, quedan la dirección y el enlace.
  new IntersectionObserver((es, o) => {
    if (!es[0].isIntersecting) return;
    o.disconnect();
    iniciar().catch(() => sec.classList.add("sin-mapa"));
  }, { rootMargin: "1200px 0px" }).observe(sec);
})();
