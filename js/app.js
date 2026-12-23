/* El simulador con usuarios: un adulto inicia sesión con Microsoft y cada niño escoge su usuario. Cada usuario tiene
   un id (HW-XXXXX), sus carritos con medidas y fotos, y sus carreras. Sin sesión, todo queda en este navegador. */
"use strict";
(function () {
  const { CFG, AlmacenLocal, AlmacenPC, PC, AlmacenSharePoint, Sesion } = window.HWMT;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = v => { if (v === null || v === undefined || v === "") return null; const x = typeof v === "number" ? v : parseFloat(String(v).replace(",", ".")); return isFinite(x) ? x : null; };
  const copia = o => JSON.parse(JSON.stringify(o));
  const marco = $("marco");

  // ---------------------------------------------------------------- las pistas
  const PISTAS = [
    { id: "curvas", nombre: "Circuito de las Curvas", lema: "Bajan de lo alto, se recuestan en una curva a la izquierda y otra a la derecha, y entran juntos a la meta.",
      espacio: "390 × 240 cm", salida: "80 cm a 38°", meta: "75 × 70 cm", llegan: 33, de: 36,
      ruta: [["Salida", "80 cm de alto a 38°, bajando de una montaña; cuatro carriles de 9 cm con separadores"],
             ["Curva del Barranco", "90° a la izquierda, radio 105 cm, peralte de 15° y pared forrada lisa"],
             ["Tramo plano", "12 cm para enderezarse"],
             ["Curva de la Peña", "90° a la derecha, radio 65 cm: el carril que iba por dentro en la primera va por fuera en esta"],
             ["Meta", "75 × 70 cm, con fieltro y borde de toalla para frenar"]],
      fines: [["Llegan a la meta", 33], ["Se quedan en el camino", 2], ["Se voltea en la segunda curva", 1]],
      paso: "Las curvas giran a lados contrarios, así que todos los carriles miden lo mismo. En 120 carreras de prueba cada carril ganó entre el 22 y el 31 %; antes, con las dos curvas a la izquierda, el carril 4 ganaba el 77 %." },
    { id: "canon", nombre: "Bajada del Cañón de Lava", lema: "Bajan juntos por el canal, saltan el río de lava y llegan a la meta grande.",
      espacio: "400 × 160 cm", salida: "60 cm a 35°", meta: "90 × 125 cm", llegan: 29, de: 36,
      ruta: [["Salida", "60 cm de alto a 35°; los cuatro carriles se juntan en un canal"],
             ["Salto de la lava", "rampa de 6 cm a 22°"],
             ["Hueco con lava", "34 cm; vuelan entre 48 y 60 cm"],
             ["Aterrizaje", "76 cm de ancho a 12°, suelto hasta probar"],
             ["Canal entre rocas", "35 cm de largo y 76 de ancho, con muros de roca y ríos de lava al lado"],
             ["Meta", "90 × 125 cm, con el cartel en un cordel y los palos afuera"]],
      fines: [["Llegan a la meta", 29], ["Se voltean en la meta", 7]],
      paso: "Los 7 que se voltean ya cruzaron la línea de meta: en la carrera cuentan como llegados, así que en estas corridas cruzaron los 36. Con cuatro juntos se empujan al frenar en la meta." },
    { id: "arena", nombre: "Arena Libre", lema: "Salen del canal a una arena abierta: rampa ancha, carros aplastados, mesa y meta gigante.",
      espacio: "420 × 220 cm", salida: "60 cm a 38°", meta: "95 × 200 cm", llegan: 30, de: 36,
      ruta: [["Salida", "60 cm de alto a 38°; cuatro carriles de 14 cm, más separados para que no se estorben"],
             ["Rampa ancha", "70 cm de ancho, 5 cm de alto a 20°, sin paredes"],
             ["Aplastadero", "carros viejos acostados para caerles encima"],
             ["Aterrizaje abierto", "92 cm de ancho"],
             ["La Mesa", "3 cm de alto y 160 cm de ancho"],
             ["Meta gigante", "95 × 200 cm, con valla alrededor y el cartel en un cordel"]],
      fines: [["Llegan a la meta", 30], ["Se voltean en la mesa", 2], ["Se voltean al aterrizar", 2], ["Se queda en la mesa", 1], ["Se voltea en la meta", 1]],
      paso: "Es la más de show: con cuatro sueltos en una arena abierta a veces se chocan, y casi todos los que no llegan se voltean por el empujón de otro." },
  ];
  const nombrePista = id => (PISTAS.find(p => p.id === id) || {}).nombre || id;
  const botones = $("botones");
  botones.innerHTML = PISTAS.map(p => `<button type="button" data-id="${p.id}" aria-pressed="false"><img src="img/${p.id}.jpg" alt="" width="92" height="55"><span><b>${p.nombre}</b>${p.llegan} de ${p.de} llegan a la meta</span></button>`).join("");
  function mostrar(id) {
    const p = PISTAS.find(q => q.id === id) || PISTAS[1];
    for (const b of botones.children) b.setAttribute("aria-pressed", b.dataset.id === p.id);
    if (marco.dataset.id !== p.id) { marco.dataset.id = p.id; marco.src = `pistas/${p.id}.html`; marco.title = `Simulador 3D: ${p.nombre}`; }
    $("nombre").textContent = p.nombre;
    $("lema").textContent = p.lema;
    $("cifras").innerHTML = [["Espacio", p.espacio], ["Salida", p.salida], ["Meta", p.meta]].map(([a, b]) => `<div><small>${a}</small><strong>${b}</strong></div>`).join("")
      + `<div class="clave"><small>Llegan a la meta</small><strong>${p.llegan} de ${p.de}</strong></div>`;
    $("ruta").innerHTML = p.ruta.map(([a, b], i) => `<li><i>${i + 1}</i><span><b>${a}:</b> ${b}</span></li>`).join("");
    $("barras").innerHTML = p.fines.map(([a, n], i) => `<div class="barra${i ? "" : " ok"}"><span>${a}</span><div><span style="width:${(100 * n / p.de).toFixed(1)}%"></span></div><em>${n}</em></div>`).join("");
    $("pasó").textContent = p.paso;
  }
  botones.addEventListener("click", ev => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (location.hash !== "#" + b.dataset.id) location.hash = b.dataset.id; else mostrar(b.dataset.id);
  });
  const hashPista = () => { const h = location.hash.slice(1); return PISTAS.some(p => p.id === h) ? h : null; };
  addEventListener("hashchange", () => { const h = hashPista(); if (h) mostrar(h); });

  // ---------------------------------------------------------------- estado
  let almacen = new AlmacenLocal(), perfiles = [], perfil = null, eleccion = [], spPendiente = null, pcGuardado = null;
  const sesion = new Sesion();
  const urls = new Map();            // ruta de una foto → dirección blob: que usan <img> y el simulador
  const avisar = (t, malo) => { const el = $("aviso"); el.textContent = t || ""; el.classList.toggle("malo", !!malo); };
  const decirG = t => { $("estado-g").textContent = t; };

  // ---------------------------------------------------------------- lo que recibe el simulador
  const CAMPOS = [["largo", "Largo"], ["ancho", "Ancho"], ["alto", "Alto"], ["llanta", "Llanta"], ["batalla", "Entre ejes"]];
  const LIM = { largo: [5, 16], ancho: [4, 10], alto: [4, 11], llanta: [2, 5.5], batalla: [3, 10] };
  const PALETA = ["#e0569b", "#e8862a", "#5a5f69", "#1f2633", "#7cc72b", "#1e9fd6", "#e2461f", "#8e5bd6", "#f2c12e", "#2fa36b"];
  const EJEMPLOS = [["pushicat", "Pushicat", "#e0569b"], ["picapiedras", "Los Picapiedras", "#e8862a"], ["batman-viejo", "Batman viejo", "#5a5f69"],
    ["batman-nuevo", "Batman nuevo", "#1f2633"], ["rhinomite-toxico", "Rhinomite tóxico", "#7cc72b"], ["tiger-shark-agua", "Tiger Shark de agua", "#1e9fd6"],
    ["mega-wrex-lava", "Mega-Wrex de lava", "#e2461f"]];
  function paraVisor(c) {
    const camion = {}, m = c.medidas || {}, t = c.tuerce || {}, r = c.rueda || {};
    for (const [k] of CAMPOS) { const v = num(m[k]); if (v !== null && v >= LIM[k][0] && v <= LIM[k][1]) camion[k] = v; }
    const cm = num(t.cm), a = num(r.alto), b = num(r.base), l = num(r.llego);
    const rod = a > 0 && b !== null && b >= 0 && l > 0 ? a / (b + l) : null;
    return { id: c.id, nombre: c.nombre, color: c.color, camion, foto: (c.foto && urls.get(c.foto)) || null,
      desvio: cm !== null && cm >= 0 && cm <= 80 ? cm : null,
      lado: t.hacia === "izquierda" || t.hacia === "derecha" ? t.hacia : null,
      rodadura: rod !== null && rod >= 0.01 && rod <= 0.25 ? +rod.toFixed(4) : null };
  }
  const medido = c => { const v = paraVisor(c); return Object.keys(v.camion).length > 0 || v.desvio !== null || v.rodadura !== null; };
  function resumen(c) {
    const v = paraVisor(c), n = Object.keys(v.camion).length, d = v.camion;
    const medidas = n === 5 ? `${d.largo} × ${d.ancho} × ${d.alto} cm, llanta de ${d.llanta}` : n ? `${n} de 5 medidas; las demás, típicas` : "medidas típicas (9 × 6 × 7 cm)";
    const tuerce = v.desvio !== null ? `se corre ${v.desvio} cm ${v.lado ? "a la " + v.lado : "(falta saber hacia dónde)"} por metro` : "se tuerce al azar";
    const rueda = v.rodadura !== null ? `rueda ${v.rodadura.toFixed(3)}: ${v.rodadura < 0.045 ? "rueda mejor que uno típico" : v.rodadura > 0.055 ? "rueda menos que uno típico" : "como uno típico"} (0.050)` : "rueda como uno típico";
    return `${medidas} · ${tuerce} · ${rueda}.`;
  }
  let reiniciarVisor = true;
  function avisarVisor() {
    if (!marco.contentWindow) return;
    const carros = perfil ? perfil.carritos.map(paraVisor) : null;
    if (!carros) return;                 // sin usuario el simulador corre con sus carritos de siempre
    try { marco.contentWindow.postMessage({ tipo: "garaje", carros, eleccion, reiniciar: reiniciarVisor }, "*"); reiniciarVisor = false; } catch (err) { /* el simulador aún carga */ }
  }
  addEventListener("message", ev => {
    if (!marco.contentWindow || ev.source !== marco.contentWindow) return;
    const d = ev.data;
    if (!d || typeof d !== "object") return;
    if (d.tipo === "visor-listo") { reiniciarVisor = true; avisarVisor(); }
    if (d.tipo === "eleccion" && Array.isArray(d.ids)) {
      eleccion = d.ids.filter(x => typeof x === "string").slice(0, 4);
      if (perfil) try { localStorage.setItem("hwmt-eleccion-" + perfil.id, JSON.stringify(eleccion)); } catch (err) { /* sin espacio */ }
    }
    if (d.tipo === "resultado") guardarCarrera(d);
  });

  // ---------------------------------------------------------------- sesión y carpeta
  function pintarSesion() {
    const sp = almacen.modo === "sharepoint", pc = almacen.modo === "pc";
    $("sesion-texto").textContent = sp ? `${sesion.nombre} · se guarda en ${almacen.donde}`
      : pc ? `Se guarda en ${almacen.donde}.`
      : sesion.cuenta ? `${sesion.nombre} · por ahora se guarda en este navegador`
      : pcGuardado ? `La carpeta ${pcGuardado.h.name} de este PC está desconectada: mientras tanto se guarda en este navegador, y pasa a la carpeta al conectarla.`
      : sesion.disponible ? "Sin iniciar sesión: lo que hagas queda en este navegador."
      : PC.soportado ? "Lo que hagas queda en este navegador. Para guardarlo en el disco del PC, elige la carpeta."
      : "Lo que hagas queda en este navegador. Para llevarlo al PC, haz una copia (abajo, en «Dónde se guarda») y cárgala en el PC.";
    $("entrar").hidden = !sesion.disponible || !!sesion.cuenta || pc;
    $("salir").hidden = !sesion.cuenta;
    $("subir-local").hidden = !sp;
    $("otra-carpeta").hidden = !sesion.cuenta;
    $("pc-elegir").hidden = !PC.soportado || sp || pc || !!pcGuardado;
    $("pc-conectar").hidden = sp || pc || !pcGuardado;
    $("pc-otra").hidden = !PC.soportado || sp || !(pc || pcGuardado);
    $("pc-dejar").hidden = sp || !(pc || pcGuardado);
    $("sin-usuarios").textContent = !sp && !pc && pcGuardado
      ? "Los usuarios guardados en el PC aparecen al tocar «Conectar la carpeta del PC»."
      : "Crea el primer usuario para guardar sus carritos, fotos y carreras. Mientras tanto, el simulador corre con carritos de ejemplo.";
  }
  $("entrar").addEventListener("click", () => sesion.entrar().catch(err => avisar("No pude abrir el inicio de sesión: " + err.message, true)));
  $("salir").addEventListener("click", () => sesion.salir().catch(err => avisar("No pude cerrar la sesión: " + err.message, true)));
  function pedirCarpeta(sp, texto) {
    $("carpeta").hidden = false;
    $("carpeta-texto").textContent = texto;
    $("crear-carpeta").hidden = !sp;
    spPendiente = sp;
    $("carpeta").scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  $("otra-carpeta").addEventListener("click", () => pedirCarpeta(new AlmacenSharePoint(sesion), "Pega el enlace de la carpeta compartida (en OneDrive: Compartir › Copiar vínculo). Queda guardado solo en este navegador."));
  $("usar-enlace").addEventListener("click", async () => {
    const v = $("enlace").value.trim();
    if (!/^https:\/\/[a-z0-9-]+(-my)?\.sharepoint\.com\//i.test(v) && !/^https:\/\/1drv\.ms\//i.test(v)) { avisar("Ese no parece un enlace de SharePoint o OneDrive.", true); return; }
    localStorage.setItem("hwmt-enlace-carpeta", v);
    await usarCarpeta(spPendiente || new AlmacenSharePoint(sesion), "abrir");
  });
  $("crear-carpeta").addEventListener("click", () => usarCarpeta(spPendiente, "crear"));
  $("olvidar-enlace").addEventListener("click", async () => { localStorage.removeItem("hwmt-enlace-carpeta"); $("enlace").value = ""; await usarCarpeta(new AlmacenSharePoint(sesion), "abrir"); });
  async function usarCarpeta(sp, como) {
    avisar("Abriendo la carpeta…");
    try {
      await (como === "crear" ? sp.crearCarpeta() : sp.abrir());
      almacen = sp;
      $("carpeta").hidden = true;
      avisar("Listo: se guarda en " + sp.donde + ".");
      await cargarPerfiles();
    } catch (err) {
      if (err.code === "sin-carpeta") pedirCarpeta(sp, err.message + " Pega el enlace de la carpeta o créala en tu OneDrive.");
      else avisar("No pude abrir la carpeta: " + explicar(err), true);
    }
    pintarSesion();
    medirUso();
  }
  // ---------------------------------------------------------------- la carpeta del PC (disco D)
  $("pc-elegir").addEventListener("click", () => elegirCarpetaPC());
  $("pc-otra").addEventListener("click", () => elegirCarpetaPC());
  $("pc-conectar").addEventListener("click", () => { if (pcGuardado) conectarPC(pcGuardado, true); });
  $("pc-dejar").addEventListener("click", async () => {
    try { await PC.olvidar(); } catch (err) { /* ya no estaba */ }
    pcGuardado = null;
    almacen = new AlmacenLocal();
    avisar("Listo: la página dejó de usar la carpeta del PC. Lo que tiene sigue ahí; de aquí en adelante se guarda en este navegador.");
    pintarSesion();
    await cargarPerfiles();
    medirUso();
  });
  async function elegirCarpetaPC() {
    let pc;
    try { pc = await AlmacenPC.elegir(); }
    catch (err) {
      if (err.name !== "AbortError") avisar("No pude usar esa carpeta: " + explicar(err), true);    // AbortError: cerraron la ventana sin elegir
      return;
    }
    pcGuardado = pc;
    await conectarPC(pc, true);
  }
  // conecta la carpeta y le pasa lo que quedó en este navegador mientras estaba desconectada
  async function conectarPC(pc, pedir) {
    if (pedir) avisar("Abriendo la carpeta del PC…");
    try {
      if (await pc.permiso(pedir) !== "granted") {
        if (pedir) avisar("Chrome no dio permiso para usar la carpeta. Toca otra vez «Conectar la carpeta del PC» y elige «Permitir».", true);
        pintarSesion();
        return false;
      }
      await pc.abrir();
      almacen = pc;
      let pasado = "";
      try { pasado = await pasarPendientes(); }
      catch (err) { pasado = null; avisar("La carpeta quedó conectada, pero no pude pasarle lo que estaba en este navegador: " + explicar(err), true); }
      if (pasado) avisar(`Listo: se guarda en ${pc.donde}. Le pasé lo que había quedado en este navegador: ${pasado}.`);
      else if (pasado === "" && pedir) avisar(`Listo: se guarda en ${pc.donde}.`);
      else if (pasado === "") avisar("");
      pintarSesion();
      await cargarPerfiles();
      medirUso();
      return true;
    } catch (err) {
      if (almacen === pc) almacen = new AlmacenLocal();
      avisar(err.code === "sin-carpeta" ? err.message : "No pude abrir la carpeta del PC: " + explicar(err), true);
      pintarSesion();
      return false;
    }
  }
  async function pasarPendientes() {
    const local = new AlmacenLocal(), lista = await local.listarPerfiles();
    if (!lista.length) return "";
    const r = await desempacar(await empacar(local), almacen);
    for (const p of lista) await local.borrarPerfil(p.id);      // ya están en la carpeta: así no se repiten ni reviven
    const partes = [];
    if (r.nuevos) partes.push(r.nuevos === 1 ? "1 usuario nuevo" : r.nuevos + " usuarios nuevos");
    if (r.actualizados) partes.push(r.actualizados === 1 ? "1 usuario actualizado" : r.actualizados + " usuarios actualizados");
    if (r.carrerasN) partes.push(r.carrerasN === 1 ? "1 carrera" : r.carrerasN + " carreras");
    return partes.join(", ") || "nada nuevo";
  }
  function explicar(err) {
    if (err.status === 403) return "tu cuenta no tiene permiso para esa carpeta (pídele a quien la compartió que te dé permiso para editar).";
    if (err.status === 404) return "no la encontré (revisa el enlace).";
    if (err.name === "NotAllowedError") return "Chrome no dio permiso para esa carpeta.";
    if (err.name === "SecurityError") return "Chrome no deja usar esa carpeta porque es del sistema. Crea una carpeta en el disco D y elígela.";
    if (err.name === "NotFoundError") return "no la encontré: puede que la hayan movido o borrado.";
    if (err.name === "NoModificationAllowedError" || err.name === "InvalidStateError") return "la carpeta está ocupada o es de solo lectura.";
    if (err.name === "QuotaExceededError") return "el disco está lleno.";
    return err.message || String(err);
  }

  // ---------------------------------------------------------------- usuarios
  const GRUPOS = { taller: "Taller o laboratorio", familia: "Familia", universidad: "Universidad" };
  async function cargarPerfiles() {
    try { perfiles = await almacen.listarPerfiles(); }
    catch (err) { perfiles = []; avisar("No pude leer los usuarios: " + explicar(err), true); }
    pintarPerfiles();
    const ultimo = localStorage.getItem("hwmt-usuario");
    const elegido = perfiles.find(p => p.id === ultimo) || (perfiles.length === 1 ? perfiles[0] : null);
    await elegir(elegido ? elegido.id : null);
  }
  function pintarPerfiles() {
    $("usuarios").innerHTML = perfiles.map(p => `<button type="button" class="usuario" data-id="${esc(p.id)}" aria-pressed="${!!perfil && perfil.id === p.id}"><b>${esc(p.nombre)}</b><small>${esc(p.id)}${p.grupo && GRUPOS[p.grupo] ? " · " + GRUPOS[p.grupo] : ""}</small></button>`).join("")
      + `<button type="button" class="usuario nuevo" id="nuevo-usuario">+ Nuevo usuario</button>`;
    $("sin-usuarios").hidden = perfiles.length > 0;
  }
  $("usuarios").addEventListener("click", ev => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.id === "nuevo-usuario") { $("nuevo").hidden = false; $("apodo").focus(); return; }
    elegir(b.dataset.id);
  });
  $("cancelar-nuevo").addEventListener("click", () => { $("nuevo").hidden = true; $("nuevo").reset(); });
  $("nuevo").addEventListener("submit", async ev => {
    ev.preventDefault();
    const nombre = $("apodo").value.trim().slice(0, 30);
    if (!nombre) { $("apodo").focus(); return; }
    $("crear").disabled = true;
    try {
      const p = await almacen.crearPerfil({ nombre, grupo: $("grupo").value, notas: $("notas").value.trim().slice(0, 200) });
      $("nuevo").hidden = true; $("nuevo").reset();
      perfiles = await almacen.listarPerfiles();
      await elegir(p.id);
      avisar(`Listo: ${p.nombre} tiene el id ${p.id}.`);
    } catch (err) { avisar("No pude crear el usuario: " + explicar(err), true); }
    $("crear").disabled = false;
  });
  async function elegir(id) {
    perfil = null;
    if (id) {
      try { perfil = await almacen.leerPerfil(id); } catch (err) { avisar("No pude abrir ese usuario: " + explicar(err), true); }
      if (perfil && !Array.isArray(perfil.carritos)) perfil.carritos = [];
    }
    try { if (perfil) localStorage.setItem("hwmt-usuario", perfil.id); } catch (err) { /* sin espacio */ }
    try { eleccion = perfil ? JSON.parse(localStorage.getItem("hwmt-eleccion-" + perfil.id) || "[]") : []; } catch (err) { eleccion = []; }
    pintarPerfiles();
    $("garaje").hidden = !perfil;
    $("carreras").hidden = !perfil;
    if (!perfil) { avisarVisor(); return; }
    $("titulo-garaje").textContent = "Los carritos de " + perfil.nombre;
    $("id-usuario").textContent = perfil.id + (perfil.grupo && GRUPOS[perfil.grupo] ? " · " + GRUPOS[perfil.grupo] : "");
    $("titulo-carreras").textContent = "Las carreras de " + perfil.nombre;
    tarjetas.innerHTML = "";
    pintarGaraje();
    reiniciarVisor = true;
    avisarVisor();
    cargarFotos();
    pintarCarreras();
  }
  $("renombrar").addEventListener("click", async () => {
    if (!perfil) return;
    const campo = $("nuevo-apodo");
    if ($("renombre").hidden) { campo.value = perfil.nombre; $("renombre").hidden = false; campo.focus(); return; }
  });
  $("renombre").addEventListener("submit", async ev => {
    ev.preventDefault();
    const v = $("nuevo-apodo").value.trim().slice(0, 30);
    if (!v || !perfil) return;
    perfil.nombre = v;
    $("renombre").hidden = true;
    await guardar(true);
    perfiles = await almacen.listarPerfiles();
    pintarPerfiles();
    $("titulo-garaje").textContent = "Los carritos de " + perfil.nombre;
    $("titulo-carreras").textContent = "Las carreras de " + perfil.nombre;
  });
  $("borrar-usuario").addEventListener("click", async ev => {
    const b = ev.currentTarget;
    if (!perfil) return;
    if (!b.dataset.seguro) {
      b.dataset.seguro = "1"; b.textContent = `¿Seguro? Se borran ${perfil.nombre}, sus fotos y sus carreras. Toca otra vez`;
      setTimeout(() => { if (b.isConnected) { delete b.dataset.seguro; b.textContent = "Borrar este usuario"; } }, 5000);
      return;
    }
    delete b.dataset.seguro; b.textContent = "Borrar este usuario";
    try {
      await almacen.borrarPerfil(perfil.id);
      localStorage.removeItem("hwmt-eleccion-" + perfil.id);
      avisar(perfil.nombre + " quedó borrado.");
      perfiles = await almacen.listarPerfiles();
      await elegir(null);
    } catch (err) { avisar("No pude borrar el usuario: " + explicar(err), true); }
    medirUso();
  });

  // ---------------------------------------------------------------- el garaje del usuario
  const tarjetas = $("tarjetas");
  function tarjeta(c) {
    const id = esc(c.id), campo = (k, t, v) => `<label>${t}<input data-k="${k}" type="number" inputmode="decimal" step="0.1" min="0" value="${esc(v ?? "")}"></label>`;
    const op = (v, t) => `<option value="${v}"${(c.tuerce && c.tuerce.hacia || "") === v ? " selected" : ""}>${t}</option>`;
    return `<div class="tarjeta" data-id="${id}"><div class="tope"><span class="punto"></span><b class="nom"></b><span class="sello"></span></div>
    <div class="foto"><img alt="" hidden><span class="sin">Sin foto</span><label class="subir">Poner foto<input type="file" accept="image/*" data-foto></label><button type="button" class="quitar-foto" hidden>Quitar foto</button><span class="nota nota-foto"></span></div>
    <details class="mas"><summary>Nombre, color y medidas</summary>
    <div class="campos">
      <label>Nombre<input data-k="nombre" type="text" maxlength="40" value="${esc(c.nombre)}"></label>
      <label>Color<input data-k="color" type="color" value="${esc(c.color)}"></label>
      <fieldset><legend>Medidas con regla (cm)</legend><div class="rej">${CAMPOS.map(([k, t]) => campo("medidas." + k, t, c.medidas && c.medidas[k])).join("")}</div></fieldset>
      <fieldset><legend>Cuánto se tuerce</legend><div class="rej">${campo("tuerce.cm", "Se corre a 1 m (cm)", c.tuerce && c.tuerce.cm)}<label>Hacia<select data-k="tuerce.hacia">${op("", "no sé")}${op("izquierda", "la izquierda")}${op("derecha", "la derecha")}</select></label></div></fieldset>
      <fieldset><legend>Cuánto rueda: prueba de la tabla (cm)</legend><div class="rej">${campo("rueda.alto", "Alto", c.rueda && c.rueda.alto)}${campo("rueda.base", "Base", c.rueda && c.rueda.base)}${campo("rueda.llego", "Llegó", c.rueda && c.rueda.llego)}</div></fieldset>
      <p class="resumen"></p>
      <div class="acciones"><button type="button" class="quitar">Quitar este carrito</button></div>
    </div></details></div>`;
  }
  function valorDe(c, k) {
    if (k === "nombre" || k === "color") return c[k] || "";
    const [g, f] = k.split(".");
    const v = c[g] && c[g][f];
    return v === null || v === undefined ? "" : String(v);
  }
  function refrescar(card, c) {
    const punto = card.querySelector(".punto"), im = card.querySelector(".foto img"), sin = card.querySelector(".foto .sin"), url = c.foto && urls.get(c.foto);
    punto.style.backgroundColor = c.color;
    punto.style.backgroundImage = url ? `url("${url}")` : "none";
    if (url) { if (im.getAttribute("src") !== url) im.src = url; im.alt = "Foto de " + c.nombre; im.style.setProperty("--c", c.color); im.hidden = false; sin.hidden = true; }
    else { im.hidden = true; im.removeAttribute("src"); sin.hidden = false; sin.textContent = c.foto ? "Cargando foto…" : "Sin foto"; }
    card.querySelector(".quitar-foto").hidden = !c.foto;
    card.querySelector(".nom").textContent = c.nombre;
    card.querySelector(".sello").textContent = medido(c) ? "medido" : "sin medir";
    card.dataset.medido = medido(c);
    card.querySelector(".resumen").textContent = resumen(c);
  }
  function pintarGaraje() {
    if (!perfil) return;
    const vivos = new Set(perfil.carritos.map(c => c.id));
    for (const card of [...tarjetas.children]) if (!vivos.has(card.dataset.id) && !card.contains(document.activeElement)) card.remove();
    for (const c of perfil.carritos) {
      let card = [...tarjetas.children].find(x => x.dataset.id === c.id);
      if (!card) { tarjetas.insertAdjacentHTML("beforeend", tarjeta(c)); card = tarjetas.lastElementChild; }
      else for (const el of card.querySelectorAll("[data-k]")) if (el !== document.activeElement) el.value = valorDe(c, el.dataset.k);
      refrescar(card, c);
    }
    $("ejemplos").hidden = perfil.carritos.length > 0;
    $("agregar").disabled = perfil.carritos.length >= CFG.maxCarritos;
  }
  async function cargarFotos() {
    if (!perfil) return;
    const dueno = perfil.id;
    for (const c of perfil.carritos) {
      if (!c.foto || urls.has(c.foto)) continue;
      try {
        const b = await almacen.blobFoto(c.foto);
        if (b) urls.set(c.foto, URL.createObjectURL(b));
      } catch (err) { /* sin foto */ }
      if (!perfil || perfil.id !== dueno) return;
      const card = [...tarjetas.children].find(x => x.dataset.id === c.id);
      if (card) refrescar(card, c);
      avisarVisor();
    }
  }
  // guardar el usuario: espera a que dejen de escribir, y nunca dos a la vez
  let tGuardar = 0, cola = Promise.resolve();
  function guardar(ya) {
    clearTimeout(tGuardar);
    return new Promise(ok => {
      tGuardar = setTimeout(() => {
        const p = perfil;
        if (!p) return ok();
        const copiaP = copia(p);
        cola = cola.then(() => almacen.guardarPerfil(copiaP))
          .then(() => decirG("Guardado en " + almacen.donde + "."))
          .catch(err => decirG("No se pudo guardar: " + explicar(err)))
          .then(ok);
      }, ya ? 0 : 700);
    });
  }
  function cambio(ev) {
    const t = ev.target, card = t.closest(".tarjeta");
    if (!card || !t.dataset.k || !perfil) return;
    const c = perfil.carritos.find(x => x.id === card.dataset.id);
    if (!c) return;
    const k = t.dataset.k;
    if (k === "nombre") c.nombre = t.value.trim().slice(0, 40) || "Sin nombre";
    else if (k === "color") { if (/^#[0-9a-f]{6}$/i.test(t.value)) c.color = t.value.toLowerCase(); }
    else { const [g, f] = k.split("."); c[g] = Object.assign({}, c[g]); c[g][f] = f === "hacia" ? (t.value || null) : num(t.value); }
    refrescar(card, c);
    guardar();
    avisarVisor();
  }
  tarjetas.addEventListener("input", cambio);
  tarjetas.addEventListener("change", ev => { if (!ev.target.matches("input[data-foto]")) cambio(ev); });
  async function achicar(archivo) {
    // la foto se achica aquí antes de subirla (480 px por el lado largo), ya derecha según el celular
    let img = null;
    try { img = await createImageBitmap(archivo, { imageOrientation: "from-image" }); } catch (err) { img = null; }
    if (!img) {
      const u = URL.createObjectURL(archivo);
      try { img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = u; }); }
      finally { setTimeout(() => URL.revokeObjectURL(u), 2000); }
    }
    const k = Math.min(1, 480 / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
    const lienzo = document.createElement("canvas"); lienzo.width = w; lienzo.height = h;
    const g = lienzo.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
    return await new Promise((ok, mal) => lienzo.toBlob(b => b ? ok(b) : mal(new Error("sin imagen")), "image/jpeg", 0.85));
  }
  tarjetas.addEventListener("change", async ev => {
    const t = ev.target;
    if (!t.matches("input[data-foto]") || !perfil) return;
    const card = t.closest(".tarjeta"), c = card && perfil.carritos.find(x => x.id === card.dataset.id), archivo = t.files && t.files[0];
    t.value = "";
    if (!c || !archivo) return;
    const nota = card.querySelector(".nota-foto");
    nota.textContent = "Subiendo la foto…";
    try {
      const blob = await achicar(archivo);
      const ruta = await almacen.subirFoto(perfil.id, c.id, blob);
      const vieja = c.foto;
      urls.set(ruta, URL.createObjectURL(blob));
      c.foto = ruta;
      refrescar(card, c);
      await guardar(true);
      avisarVisor();
      nota.textContent = "Lista.";
      if (vieja && vieja !== ruta) almacen.borrarFoto(vieja).catch(() => {});
    } catch (err) {
      nota.textContent = err.code === "tope" ? err.message : "No pude usar esa foto: " + explicar(err);
    }
    medirUso();
  });
  tarjetas.addEventListener("click", async ev => {
    const b = ev.target.closest("button");
    if (!b || !perfil) return;
    const card = b.closest(".tarjeta"), c = card && perfil.carritos.find(x => x.id === card.dataset.id);
    if (!c) return;
    if (b.classList.contains("quitar-foto")) {
      const vieja = c.foto;
      c.foto = null;
      refrescar(card, c);
      await guardar(true);
      avisarVisor();
      if (vieja) almacen.borrarFoto(vieja).catch(() => {});
      medirUso();
    }
    if (b.classList.contains("quitar")) {
      if (!b.dataset.seguro) {
        b.dataset.seguro = "1"; b.textContent = "¿Seguro? Toca otra vez para quitarlo";
        setTimeout(() => { if (b.isConnected) { delete b.dataset.seguro; b.textContent = "Quitar este carrito"; } }, 4000);
        return;
      }
      perfil.carritos = perfil.carritos.filter(x => x !== c);
      eleccion = eleccion.filter(x => x !== c.id);
      card.remove();
      pintarGaraje();
      await guardar(true);
      avisarVisor();
      if (c.foto) almacen.borrarFoto(c.foto).catch(() => {});
    }
  });
  const nuevoCarrito = (id, nombre, color) => ({ id, nombre, color, foto: null, medidas: {}, tuerce: {}, rueda: {} });
  $("agregar").addEventListener("click", async () => {
    if (!perfil || perfil.carritos.length >= CFG.maxCarritos) return;
    const n = perfil.carritos.length, c = nuevoCarrito("c-" + Date.now().toString(36), "Carrito nuevo", PALETA[n % PALETA.length]);
    perfil.carritos.push(c);
    pintarGaraje();
    guardar(true);
    avisarVisor();
    const card = [...tarjetas.children].find(x => x.dataset.id === c.id);
    if (card) { const d = card.querySelector("details"); if (d) d.open = true; const i = card.querySelector('[data-k="nombre"]'); i.focus(); i.select(); }
  });
  $("ejemplos").addEventListener("click", async () => {
    if (!perfil) return;
    for (const [id, nombre, color] of EJEMPLOS) if (!perfil.carritos.some(c => c.id === id)) perfil.carritos.push(nuevoCarrito(id, nombre, color));
    pintarGaraje();
    await guardar(true);
    avisarVisor();
  });

  // ---------------------------------------------------------------- las carreras del usuario
  async function guardarCarrera(d) {
    if (!perfil) { avisar("Elige arriba quién juega para guardar sus carreras."); return; }
    const r = { fecha: new Date().toISOString(), pista: marco.dataset.id, linea: String(d.linea || "").slice(0, 60), semilla: d.semilla, segundos: d.segundos,
      ganador: d.ganador || null,
      carritos: (Array.isArray(d.carritos) ? d.carritos : []).slice(0, 4).map(k => ({ id: String(k.id).slice(0, 60), nombre: String(k.nombre).slice(0, 40), carril: k.carril,
        puesto: k.puesto, cruce: k.cruce, fin: String(k.fin).slice(0, 20), avance: k.avance, u: k.u, f: k.f })) };
    // una ronda de un torneo (cada carrito corre una vez en cada carril); la última trae la tabla y el campeón
    const t = d.torneo && typeof d.torneo === "object" ? d.torneo : null;
    if (t) r.torneo = { id: String(t.id).slice(0, 20), ronda: +t.ronda || 0, de: +t.de || 0, campeon: t.campeon ? String(t.campeon).slice(0, 60) : null,
      tabla: Array.isArray(t.tabla) ? t.tabla.slice(0, 4).map(x => ({ id: String(x.id).slice(0, 60), nombre: String(x.nombre).slice(0, 40), puesto: +x.puesto || null,
        total: +x.total || 0, tiempos: (Array.isArray(x.tiempos) ? x.tiempos : []).slice(0, 8).map(Number), carriles: (Array.isArray(x.carriles) ? x.carriles : []).slice(0, 8).map(Number) })) : undefined };
    try { await almacen.agregarCarrera(perfil.id, r); pintarCarreras(); }
    catch (err) { avisar(err.code === "tope" ? err.message : "No pude guardar la carrera: " + explicar(err), true); }
    medirUso();
  }
  const fecha = iso => { try { return new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }); } catch (err) { return iso; } };
  async function pintarCarreras() {
    if (!perfil) return;
    const dueno = perfil.id;
    let lista = [];
    try {
      const meses = await almacen.meses(perfil.id);
      for (const m of meses.slice(-2)) lista = lista.concat(await almacen.leerCarreras(perfil.id, m));
    } catch (err) { $("lista-carreras").innerHTML = `<tr><td colspan="4">No pude leer las carreras: ${esc(explicar(err))}</td></tr>`; return; }
    if (!perfil || perfil.id !== dueno) return;
    const nombre = id => { const c = perfil.carritos.find(x => x.id === id); return c ? c.nombre : id; };
    const victorias = new Map();
    for (const r of lista) if (r.ganador) victorias.set(r.ganador, (victorias.get(r.ganador) || 0) + 1);
    const max = Math.max(1, ...victorias.values());
    $("victorias").innerHTML = [...victorias.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
      .map(([id, n]) => `<div class="barra ok"><span>${esc(nombre(id))}</span><div><span style="width:${(100 * n / max).toFixed(1)}%"></span></div><em>${n}</em></div>`).join("")
      || `<p class="nota">Todavía no hay carreras guardadas. Cada vez que termina una, queda aquí.</p>`;
    $("lista-carreras").innerHTML = lista.slice(-15).reverse().map(r => {
      const orden = (r.carritos || []).slice().sort((a, b) => (a.puesto || 9) - (b.puesto || 9))
        .map(k => k.puesto ? `${k.puesto}.º ${esc(k.nombre)}` : `${esc(k.nombre)} (${esc(k.fin === "volteado" ? "se volteó" : k.fin === "fuera" ? "se salió" : "no llegó")})`).join(", ");
      const t = r.torneo, campeon = t && t.tabla ? (t.campeon ? `<br><small>Campeón del torneo: ${esc(nombre(t.campeon))}</small>` : "<br><small>El torneo quedó empatado</small>") : "";
      return `<tr><td>${esc(fecha(r.fecha))}</td><td>${esc(nombrePista(r.pista))}${t ? `<br><small>Torneo, ronda ${t.ronda} de ${t.de}</small>` : ""}</td>`
        + `<td>${r.ganador ? esc(nombre(r.ganador)) : "nadie"}${campeon}</td><td>${orden}</td></tr>`;
    }).join("") || `<tr><td colspan="4">Sin carreras todavía.</td></tr>`;
    $("cuenta-carreras").textContent = lista.length ? `${lista.length} carreras en los dos últimos meses.` : "";
  }

  // ---------------------------------------------------------------- cuánto espacio se usa
  let tUso = 0;
  function medirUso() {
    clearTimeout(tUso);
    tUso = setTimeout(async () => {
      try {
        const u = await almacen.uso();
        const mb = b => b >= 1e9 ? (b / 1e9).toFixed(2).replace(".", ",") + " GB" : b >= 1e6 ? (b / 1e6).toFixed(1).replace(".", ",") + " MB" : Math.max(b > 0 ? 1 : 0, Math.round(b / 1e3)) + " KB";
        const parte = Math.min(1, u.bytes / u.limite);
        $("uso-barra").style.width = (100 * parte).toFixed(1) + "%";
        $("uso-barra").classList.toggle("lleno", parte > 0.8);
        $("uso-texto").textContent = `${mb(u.bytes)} de ${mb(u.limite)} en ${u.donde}` + (parte > 0.8 ? ": se está llenando." : ".")
          + (u.libre !== null && u.libre !== undefined && u.libre < 5e8 ? " Al OneDrive le queda poco espacio." : "");
      } catch (err) { $("uso-texto").textContent = "No pude medir el espacio."; }
    }, 600);
  }

  // ---------------------------------------------------------------- exportar, importar y subir lo de este navegador
  const aDataURL = b => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(b); });
  const deDataURL = u => { const [cab, datos] = u.split(","); const tipo = (cab.match(/^data:([^;]+)/) || [])[1] || "image/jpeg"; const bin = atob(datos); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: tipo }); };
  async function empacar(desde) {
    const usuarios = [];
    for (const r of await desde.listarPerfiles()) {
      const p = await desde.leerPerfil(r.id);
      if (!p) continue;
      const fotos = {}, carreras = {};
      for (const c of p.carritos || []) if (c.foto) { const b = await desde.blobFoto(c.foto).catch(() => null); if (b) fotos[c.foto] = await aDataURL(b); }
      for (const m of await desde.meses(p.id)) carreras[m] = await desde.leerCarreras(p.id, m);
      usuarios.push({ perfil: p, fotos, carreras });
    }
    return { app: "simualdor_hotwheels_monster_truck", version: 1, exportado: new Date().toISOString(), usuarios };
  }
  async function desempacar(paquete, hacia) {
    if (!paquete || paquete.app !== "simualdor_hotwheels_monster_truck" || !Array.isArray(paquete.usuarios)) throw new Error("ese archivo no es una copia de este simulador.");
    let nuevos = 0, actualizados = 0, carrerasN = 0;
    const existentes = new Map((await hacia.listarPerfiles()).map(p => [p.id, p]));
    for (const u of paquete.usuarios) {
      const p = u.perfil;
      if (!p || !window.HWMT.idValido(p.id)) continue;
      const ya = existentes.get(p.id);
      if (!ya || String(p.actualizado) > String(ya.actualizado)) {
        for (const c of p.carritos || []) {
          if (!c.foto) continue;
          if (u.fotos && typeof u.fotos[c.foto] === "string" && u.fotos[c.foto].startsWith("data:image/")) {
            c.foto = await hacia.subirFoto(p.id, c.id, deDataURL(u.fotos[c.foto]), /^fotos\/HW-[A-Z0-9]{5}\/[\w.-]+\.jpg$/.test(c.foto) ? c.foto : undefined);
          } else c.foto = null;
        }
        await hacia.guardarPerfil(p, true);
        if (ya) actualizados++; else nuevos++;
      }
      for (const [m, lista] of Object.entries(u.carreras || {})) {
        if (!/^\d{4}-\d{2}$/.test(m) || !Array.isArray(lista)) continue;
        const ahora = await hacia.leerCarreras(p.id, m), vistas = new Set(ahora.map(r => r.fecha + "|" + r.semilla));
        const faltan = lista.filter(r => r && r.fecha && !vistas.has(r.fecha + "|" + r.semilla));
        if (faltan.length) { await hacia.ponerCarreras(p.id, m, ahora.concat(faltan).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)))); carrerasN += faltan.length; }
      }
    }
    return { nuevos, actualizados, carrerasN };
  }
  $("exportar").addEventListener("click", async () => {
    avisar("Preparando la copia…");
    try {
      const paquete = await empacar(almacen);
      const url = URL.createObjectURL(new Blob([JSON.stringify(paquete)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url; a.download = "simulador-monster-trucks-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      avisar(`Listo: la copia tiene ${paquete.usuarios.length} usuarios. Guárdala o súbela a la carpeta.`);
    } catch (err) { avisar("No pude hacer la copia: " + explicar(err), true); }
  });
  $("importar").addEventListener("change", async ev => {
    const f = ev.target.files && ev.target.files[0];
    ev.target.value = "";
    if (!f) return;
    avisar("Cargando la copia…");
    try {
      const r = await desempacar(JSON.parse(await f.text()), almacen);
      avisar(`Listo: ${r.nuevos} usuarios nuevos, ${r.actualizados} actualizados y ${r.carrerasN} carreras.`);
      await cargarPerfiles();
    } catch (err) { avisar("No pude cargar la copia: " + explicar(err), true); }
    medirUso();
  });
  $("subir-local").addEventListener("click", async () => {
    if (almacen.modo !== "sharepoint") return;
    avisar("Subiendo lo de este navegador a la carpeta…");
    try {
      const r = await desempacar(await empacar(new AlmacenLocal()), almacen);
      avisar(`Listo: subí ${r.nuevos} usuarios nuevos, ${r.actualizados} actualizados y ${r.carrerasN} carreras. Lo de este navegador sigue aquí también.`);
      await cargarPerfiles();
    } catch (err) { avisar("No pude subirlo: " + explicar(err), true); }
    medirUso();
  });

  // ---------------------------------------------------------------- arranque
  async function cargarMsal() {
    if (!CFG.clienteId || window.msal) return;
    await new Promise(ok => { const s = document.createElement("script"); s.src = "vendor/msal-browser.min.js"; s.onload = ok; s.onerror = ok; document.head.appendChild(s); });
  }
  async function arrancar() {
    await cargarMsal();
    try { await sesion.iniciar(); } catch (err) { avisar("No pude iniciar la sesión de Microsoft: " + (err.errorMessage || err.message), true); }
    mostrar(hashPista() || "canon");      // después de la sesión: el regreso de Microsoft también usa la dirección
    $("tope-gb").textContent = String(CFG.limiteGB).replace(".", ",");
    if (sesion.cuenta) {
      const sp = new AlmacenSharePoint(sesion);
      try { await sp.abrir(); almacen = sp; }
      catch (err) {
        if (err.code === "sin-carpeta") pedirCarpeta(sp, err.message + " Pega el enlace de la carpeta o créala en tu OneDrive.");
        else avisar("No pude abrir la carpeta (" + explicar(err) + "). Mientras tanto se guarda en este navegador.", true);
      }
    } else if (PC.soportado) {
      const h = await PC.guardada();
      if (h) {
        pcGuardado = new AlmacenPC(h);
        let p = "prompt";
        try { p = await pcGuardado.permiso(false); } catch (err) { /* sin permiso todavía */ }
        // con «Permitir en cada visita» ya viene con permiso; si no, queda el botón «Conectar la carpeta del PC»
        if (p === "granted" && await conectarPC(pcGuardado, false)) return;
      }
    }
    pintarSesion();
    await cargarPerfiles();
    medirUso();
  }
  arrancar();
})();
