/* Dónde se guardan los usuarios, sus carritos, fotos y carreras.
   - AlmacenLocal: en este navegador (datos en localStorage, fotos en IndexedDB). Sirve sin cuenta.
   - AlmacenPC: en una carpeta del disco del PC (por ejemplo D:\simulador_HW_MT_LL), con la File System Access API
     de Chrome y Edge. La carpeta se elige una vez; el permiso se vuelve a pedir con un clic al volver a abrir.
   - AlmacenSharePoint: en una carpeta de OneDrive o SharePoint, con Microsoft Graph, en nombre del adulto que
     inició sesión con su cuenta Microsoft (Sesion). Solo si config.js tiene los ids de Microsoft.
   Los tres tienen las mismas funciones, así la página no necesita saber cuál está usando.

   En la carpeta queda así:
     usuarios.json                    la lista de usuarios (id, apodo, grupo, fechas)
     usuarios/HW-XXXXX.json           cada usuario con sus carritos y medidas
     fotos/HW-XXXXX/<carrito>-*.jpg   la foto de cada carrito (480 px)
     carreras/HW-XXXXX/AAAA-MM.json   las carreras de ese usuario en ese mes */
"use strict";
(function () {
  const CFG = Object.assign({ carpeta: "simulador_HW_MT_LL", limiteGB: 2, maxCarritos: 40, maxCarrerasPorMes: 2000 }, window.HWMT_CONFIG || {});
  const LETRAS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";      // sin 0, O, 1 ni I, que se confunden
  const ahora = () => new Date().toISOString();
  const mesDe = iso => String(iso).slice(0, 7);
  const porNombre = (a, b) => String(a.nombre).localeCompare(String(b.nombre), "es");
  const resumen = p => ({ id: p.id, nombre: p.nombre, grupo: p.grupo || "", creado: p.creado, actualizado: p.actualizado, carritos: (p.carritos || []).length });
  const idValido = id => typeof id === "string" && /^HW-[A-Z0-9]{5}$/.test(id);

  function nuevoId(usados) {
    for (;;) {
      const a = new Uint32Array(5);
      crypto.getRandomValues(a);
      const id = "HW-" + Array.from(a, x => LETRAS[x % LETRAS.length]).join("");
      if (!usados.has(id)) return id;
    }
  }
  function tope(mensaje) { const e = new Error(mensaje); e.code = "tope"; return e; }
  function revisarPerfil(p) {
    if (!idValido(p.id)) throw new Error("Ese usuario no tiene un id válido.");
    if ((p.carritos || []).length > CFG.maxCarritos) throw tope("Cada usuario puede tener hasta " + CFG.maxCarritos + " carritos.");
  }

  // ------------------------------------------------------------------ IndexedDB: fotos (modo local) y ajustes (la carpeta del PC)
  const idb = (() => {
    let base = null;
    const abrir = () => base || (base = new Promise((ok, mal) => {
      const r = indexedDB.open("hwmt", 2);
      r.onupgradeneeded = () => {
        for (const n of ["fotos", "ajustes"]) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n);
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => mal(r.error);
    }));
    const hacer = (almacen, modo, f) => abrir().then(db => new Promise((ok, mal) => {
      const t = db.transaction(almacen, modo), pedido = f(t.objectStore(almacen));
      t.oncomplete = () => ok(pedido ? pedido.result : undefined);
      t.onerror = () => mal(t.error);
      t.onabort = () => mal(t.error);
    }));
    return {
      poner: (k, v, a = "fotos") => hacer(a, "readwrite", s => s.put(v, k)),
      traer: (k, a = "fotos") => hacer(a, "readonly", s => s.get(k)),
      quitar: (k, a = "fotos") => hacer(a, "readwrite", s => s.delete(k)),
    };
  })();

  // ------------------------------------------------------------------ en este navegador
  class AlmacenLocal {
    constructor() { this.modo = "local"; this.donde = "este navegador"; }
    leer(k, d) { try { const v = localStorage.getItem("hwmt-" + k); return v ? JSON.parse(v) : d; } catch (err) { return d; } }
    escribir(k, v) {
      try { localStorage.setItem("hwmt-" + k, JSON.stringify(v)); }
      catch (err) { throw tope("Este navegador ya no tiene espacio. Haz una copia y borra carreras viejas, o conecta la carpeta del PC."); }
    }
    async abrir() { return this; }
    async listarPerfiles() { return this.leer("usuarios", []); }
    async leerPerfil(id) { return this.leer("usuario-" + id, null); }
    async crearPerfil(datos) {
      const usados = new Set((await this.listarPerfiles()).map(p => p.id));
      const p = { version: 1, id: nuevoId(usados), nombre: datos.nombre, grupo: datos.grupo || "", notas: datos.notas || "", creado: ahora(), actualizado: ahora(), carritos: datos.carritos || [] };
      return this.guardarPerfil(p);
    }
    async guardarPerfil(p, conservarFecha) {
      revisarPerfil(p);
      if (!conservarFecha) p.actualizado = ahora();
      this.escribir("usuario-" + p.id, p);
      const lista = (await this.listarPerfiles()).filter(x => x.id !== p.id);
      lista.push(resumen(p));
      this.escribir("usuarios", lista.sort(porNombre));
      return p;
    }
    async borrarPerfil(id) {
      const p = await this.leerPerfil(id);
      for (const c of (p && p.carritos) || []) if (c.foto) await this.borrarFoto(c.foto);
      for (const m of await this.meses(id)) localStorage.removeItem("hwmt-carreras-" + id + "-" + m);
      localStorage.removeItem("hwmt-usuario-" + id);
      this.escribir("usuarios", (await this.listarPerfiles()).filter(x => x.id !== id));
    }
    async subirFoto(id, carritoId, blob, ruta) {
      ruta = ruta || "fotos/" + id + "/" + carritoId + "-" + Date.now().toString(36) + ".jpg";
      await idb.poner(ruta, blob);
      return ruta;
    }
    async blobFoto(ruta) { try { return (await idb.traer(ruta)) || null; } catch (err) { return null; } }
    async borrarFoto(ruta) { try { await idb.quitar(ruta); } catch (err) { /* ya no estaba */ } }
    async agregarCarrera(id, r) {
      const k = "carreras-" + id + "-" + mesDe(r.fecha), lista = this.leer(k, []);
      if (lista.length >= CFG.maxCarrerasPorMes) throw tope("Este usuario ya tiene " + CFG.maxCarrerasPorMes + " carreras guardadas este mes.");
      lista.push(r);
      this.escribir(k, lista);
    }
    async leerCarreras(id, mes) { return this.leer("carreras-" + id + "-" + mes, []); }
    async ponerCarreras(id, mes, lista) { this.escribir("carreras-" + id + "-" + mes, lista); }
    async meses(id) {
      const pre = "hwmt-carreras-" + id + "-", s = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(pre)) s.push(k.slice(pre.length)); }
      return s.sort();
    }
    async uso() {
      let bytes = 0;
      try { const e = await navigator.storage.estimate(); bytes = e.usage || 0; } catch (err) { /* sin estimación */ }
      return { bytes, limite: CFG.limiteGB * 1e9, donde: this.donde };
    }
  }

  // ------------------------------------------------------------------ en una carpeta del PC (File System Access)
  const PC = {
    soportado: typeof window.showDirectoryPicker === "function",
    // la carpeta elegida queda guardada en este navegador (IndexedDB): así no hay que buscarla cada vez
    async guardada() { try { return (await idb.traer("carpeta-pc", "ajustes")) || null; } catch (err) { return null; } },
    recordar: h => idb.poner("carpeta-pc", h, "ajustes"),
    olvidar: () => idb.quitar("carpeta-pc", "ajustes"),
  };
  const noEsta = err => !!err && (err.name === "NotFoundError" || err.name === "TypeMismatchError");
  // dos pestañas del mismo PC no cambian el mismo archivo a la vez
  const conCandado = f => (navigator.locks && navigator.locks.request) ? navigator.locks.request("hwmt-carpeta-pc", f) : f();
  const texto = d => JSON.stringify(d, null, 2);

  class AlmacenPC {
    constructor(h) {
      this.modo = "pc";
      this.h = h;
      this.donde = "la carpeta " + h.name + " de este PC";
      this.limite = CFG.limiteGB * 1e9;
      this.bytes = 0;
      this.tam = new Map();          // lo que pesa cada archivo, para llevar la cuenta del tope
      this.medicion = Promise.resolve(0);
    }
    // el adulto elige la carpeta: si eligió el disco o una carpeta de afuera, se usa (o se crea) simulador_HW_MT_LL adentro
    static async elegir() {
      let h = await window.showDirectoryPicker({ id: "hwmt-carpeta", mode: "readwrite" });
      let tieneDatos = h.name === CFG.carpeta;
      if (!tieneDatos) { try { await h.getFileHandle("usuarios.json"); tieneDatos = true; } catch (err) { /* no es una carpeta del simulador */ } }
      if (!tieneDatos) h = await h.getDirectoryHandle(CFG.carpeta, { create: true });
      await PC.recordar(h);
      return new AlmacenPC(h);
    }
    async permiso(pedir) {
      if (typeof this.h.queryPermission !== "function") return "granted";
      const op = { mode: "readwrite" };
      let p = await this.h.queryPermission(op);
      if (p !== "granted" && pedir) p = await this.h.requestPermission(op);
      return p;
    }
    async abrir() {
      try { await this.h.keys().next(); }
      catch (err) {
        if (noEsta(err)) { const e = new Error("No encuentro la carpeta " + this.h.name + ": puede que la hayan movido o borrado. Elígela otra vez."); e.code = "sin-carpeta"; throw e; }
        throw err;
      }
      this.medicion = this.medir();
      return this;
    }
    async medir() {
      let total = 0;
      const recorrer = async (d, pre) => {
        for await (const [nombre, h] of d.entries()) {
          if (h.kind === "directory") await recorrer(h, pre + nombre + "/");
          else if (!nombre.endsWith(".crswap")) {
            try { const f = await h.getFile(); total += f.size; this.tam.set(pre + nombre, f.size); } catch (err) { /* lo están cambiando */ }
          }
        }
      };
      await recorrer(this.h, "");
      this.bytes = total;
      return total;
    }
    async carpeta(rel, crear) {
      let d = this.h;
      for (const s of rel.split("/").filter(Boolean)) d = await d.getDirectoryHandle(s, { create: !!crear });
      return d;
    }
    async archivo(rel, crear) {
      const partes = rel.split("/"), nombre = partes.pop();
      return (await this.carpeta(partes.join("/"), crear)).getFileHandle(nombre, { create: !!crear });
    }
    async leerArchivo(rel) {
      try { return await (await this.archivo(rel)).getFile(); }
      catch (err) { if (noEsta(err)) return null; throw err; }
    }
    async leerJSON(rel) {
      const f = await this.leerArchivo(rel);
      if (!f) return null;
      try { return JSON.parse(await f.text()); }
      catch (err) { throw new Error("el archivo " + rel + " de la carpeta está dañado (no lo cambié)"); }
    }
    async escribir(rel, cuerpo) {
      const n = cuerpo.size !== undefined ? cuerpo.size : new Blob([cuerpo]).size;
      await this.medicion;
      const antes = this.tam.get(rel) || 0;
      if (this.bytes + n - antes > this.limite) throw tope("La carpeta llegó a su tope de " + CFG.limiteGB + " GB. Borra fotos o carreras viejas, o sube el tope en config.js.");
      const w = await (await this.archivo(rel, true)).createWritable();
      try { await w.write(cuerpo); await w.close(); }      // se escribe aparte y se cambia al cerrar: no queda a medias
      catch (err) { try { await w.abort(); } catch (e) { /* ya estaba cerrado */ } throw err; }
      this.bytes += n - antes;
      this.tam.set(rel, n);
    }
    async quitar(rel) {
      const partes = rel.split("/"), nombre = partes.pop();
      try { await (await this.carpeta(partes.join("/"))).removeEntry(nombre, { recursive: true }); }
      catch (err) { if (!noEsta(err)) throw err; }
      for (const [k, v] of [...this.tam]) if (k === rel || k.startsWith(rel + "/")) { this.bytes -= v; this.tam.delete(k); }
      this.bytes = Math.max(0, this.bytes);
    }
    // la lista de usuarios: usuarios.json, o, si falta o se dañó, la que sale de los archivos de usuarios/
    async indice() {
      const f = await this.leerArchivo("usuarios.json");
      if (f) { try { const d = JSON.parse(await f.text()); if (Array.isArray(d.usuarios)) return d.usuarios.filter(u => idValido(u.id)); } catch (err) { /* se rehace abajo */ } }
      const lista = [];
      let d = null;
      try { d = await this.carpeta("usuarios"); } catch (err) { if (!noEsta(err)) throw err; }
      if (d) for await (const [nombre, h] of d.entries()) {
        if (h.kind !== "file" || !/^HW-[A-Z0-9]{5}\.json$/.test(nombre)) continue;
        try { const p = JSON.parse(await (await h.getFile()).text()); if (idValido(p.id)) lista.push(resumen(p)); } catch (err) { /* uno dañado no tumba la lista */ }
      }
      return lista.sort(porNombre);
    }
    async listarPerfiles() { return this.indice(); }
    async leerPerfil(id) { return idValido(id) ? this.leerJSON("usuarios/" + id + ".json") : null; }
    async crearPerfil(datos) {
      const usados = new Set((await this.listarPerfiles()).map(p => p.id));
      const p = { version: 1, id: nuevoId(usados), nombre: datos.nombre, grupo: datos.grupo || "", notas: datos.notas || "", creado: ahora(), actualizado: ahora(), carritos: datos.carritos || [] };
      return this.guardarPerfil(p);
    }
    async guardarPerfil(p, conservarFecha) {
      revisarPerfil(p);
      if (!conservarFecha) p.actualizado = ahora();
      await this.escribir("usuarios/" + p.id + ".json", texto(p));
      await conCandado(async () => {
        const lista = (await this.indice()).filter(x => x.id !== p.id);
        lista.push(resumen(p));
        await this.escribir("usuarios.json", texto({ version: 1, actualizado: ahora(), usuarios: lista.sort(porNombre) }));
      });
      return p;
    }
    async borrarPerfil(id) {
      if (!idValido(id)) return;
      for (const rel of ["usuarios/" + id + ".json", "fotos/" + id, "carreras/" + id]) await this.quitar(rel);
      await conCandado(async () => this.escribir("usuarios.json", texto({ version: 1, actualizado: ahora(), usuarios: (await this.indice()).filter(x => x.id !== id) })));
    }
    async subirFoto(id, carritoId, blob, ruta) {
      ruta = ruta || "fotos/" + id + "/" + carritoId + "-" + Date.now().toString(36) + ".jpg";
      await this.escribir(ruta, blob);
      return ruta;
    }
    async blobFoto(ruta) {
      const f = await this.leerArchivo(ruta);
      return f ? new Blob([await f.arrayBuffer()], { type: f.type || "image/jpeg" }) : null;
    }
    async borrarFoto(ruta) { await this.quitar(ruta); }
    async agregarCarrera(id, r) {
      const rel = "carreras/" + id + "/" + mesDe(r.fecha) + ".json";
      await conCandado(async () => {
        const d = await this.leerJSON(rel);
        const lista = d && Array.isArray(d.carreras) ? d.carreras : [];
        if (lista.length >= CFG.maxCarrerasPorMes) throw tope("Este usuario ya tiene " + CFG.maxCarrerasPorMes + " carreras guardadas este mes.");
        lista.push(r);
        await this.escribir(rel, texto({ version: 1, usuario: id, mes: mesDe(r.fecha), carreras: lista }));
      });
    }
    async leerCarreras(id, mes) {
      const d = await this.leerJSON("carreras/" + id + "/" + mes + ".json");
      return d && Array.isArray(d.carreras) ? d.carreras : [];
    }
    async ponerCarreras(id, mes, lista) {
      await conCandado(() => this.escribir("carreras/" + id + "/" + mes + ".json", texto({ version: 1, usuario: id, mes, carreras: lista })));
    }
    async meses(id) {
      let d;
      try { d = await this.carpeta("carreras/" + id); } catch (err) { if (noEsta(err)) return []; throw err; }
      const s = [];
      for await (const nombre of d.keys()) if (/^\d{4}-\d{2}\.json$/.test(nombre)) s.push(nombre.slice(0, 7));
      return s.sort();
    }
    async uso() { await this.medicion; return { bytes: this.bytes, limite: this.limite, donde: this.donde }; }
  }

  // ------------------------------------------------------------------ la sesión de Microsoft (MSAL)
  class Sesion {
    constructor() {
      this.alcances = ["User.Read", "Files.ReadWrite.All"];
      this.pca = null;
      this.cuenta = null;
    }
    get disponible() { return !!(CFG.clienteId && window.msal && window.msal.PublicClientApplication); }
    get regreso() { return location.origin + location.pathname.replace(/index\.html$/, ""); }
    async iniciar() {
      if (!this.disponible) return null;
      this.pca = new msal.PublicClientApplication({
        auth: { clientId: CFG.clienteId, authority: "https://login.microsoftonline.com/" + (CFG.inquilinoId || "organizations"), redirectUri: this.regreso, postLogoutRedirectUri: this.regreso },
        cache: { cacheLocation: "localStorage" },
      });
      await this.pca.initialize();
      const r = await this.pca.handleRedirectPromise();
      this.cuenta = (r && r.account) || this.pca.getActiveAccount() || this.pca.getAllAccounts()[0] || null;
      if (this.cuenta) this.pca.setActiveAccount(this.cuenta);
      return this.cuenta;
    }
    entrar() { return this.pca.loginRedirect({ scopes: this.alcances, prompt: "select_account" }); }
    salir() { return this.pca.logoutRedirect({ account: this.cuenta }); }
    get nombre() { return this.cuenta ? (this.cuenta.name || this.cuenta.username || "") : ""; }
    async token(nuevo) {
      try {
        const r = await this.pca.acquireTokenSilent({ scopes: this.alcances, account: this.cuenta, forceRefresh: !!nuevo });
        return r.accessToken;
      } catch (err) {
        const interaccion = (window.msal.InteractionRequiredAuthError && err instanceof window.msal.InteractionRequiredAuthError)
          || /interaction_required|login_required|consent_required|no_tokens_found/.test(String(err && (err.errorCode || err.message)));
        if (interaccion) { await this.pca.acquireTokenRedirect({ scopes: this.alcances, account: this.cuenta }); }
        throw err;
      }
    }
  }

  // ------------------------------------------------------------------ en la carpeta de OneDrive o SharePoint
  const GRAPH = "https://graph.microsoft.com/v1.0";
  // un enlace para compartir se convierte en el id que entiende /shares: u! + base64url sin relleno
  function codificarEnlace(url) {
    const b = btoa(unescape(encodeURIComponent(url.trim())));
    return "u!" + b.replace(/=+$/, "").replace(/\//g, "_").replace(/\+/g, "-");
  }
  const esperar = ms => new Promise(ok => setTimeout(ok, ms));

  class AlmacenSharePoint {
    constructor(sesion) {
      this.modo = "sharepoint";
      this.sesion = sesion;
      this.raiz = null;        // {drive, id, nombre}
      this.bytes = 0;          // lo que ocupa la carpeta
      this.limite = CFG.limiteGB * 1e9;
      this.carpetas = new Set();
      this.tam = new Map();    // lo que pesa cada archivo que ya se vio, para llevar la cuenta del espacio
      this.donde = "la carpeta " + CFG.carpeta;
    }
    async pedir(metodo, ruta, op = {}) {
      for (let intento = 0; intento < 3; intento++) {
        const token = await this.sesion.token(intento > 0 && op.ultimo401);
        const h = Object.assign({ Authorization: "Bearer " + token }, op.tipo ? { "Content-Type": op.tipo } : {}, op.encabezados || {});
        const r = await fetch(ruta.startsWith("http") ? ruta : GRAPH + ruta, { method: metodo, headers: h, body: op.cuerpo });
        if (r.status === 401 && intento === 0) { op.ultimo401 = true; continue; }
        if ((r.status === 429 || r.status === 503) && intento < 2) { await esperar(1000 * (Number(r.headers.get("Retry-After")) || 2)); continue; }
        if (!r.ok) {
          const err = new Error("Microsoft respondió " + r.status);
          err.status = r.status;
          try { const j = await r.json(); err.codigo = j && j.error && j.error.code; err.message = (j && j.error && j.error.message) || err.message; } catch (e) { /* sin detalle */ }
          throw err;
        }
        if (r.status === 204) return null;
        return op.crudo ? r : r.json();
      }
      throw new Error("Microsoft no respondió.");
    }
    // la dirección de algo dentro de la carpeta: /drives/{drive}/items/{carpeta}:/a/b.json
    ruta(rel) { return "/drives/" + this.raiz.drive + "/items/" + this.raiz.id + ":/" + rel.split("/").map(encodeURIComponent).join("/"); }
    // la carpeta: la del enlace que pegaron en este navegador, o la que se llama así en el OneDrive de quien entró
    async abrir() {
      const enlace = localStorage.getItem("hwmt-enlace-carpeta");
      let it = null;
      if (enlace) {
        // redeemSharingLink: el permiso del enlace queda para esta cuenta, y así se puede escribir en la carpeta después
        it = await this.pedir("GET", "/shares/" + codificarEnlace(enlace) + "/driveItem", { encabezados: { Prefer: "redeemSharingLink" } });
      } else {
        try { it = await this.pedir("GET", "/me/drive/root:/" + encodeURIComponent(CFG.carpeta)); }
        catch (err) { if (err.status !== 404) throw err; }
        if (!it) {
          const q = CFG.carpeta.replace(/'/g, "''");
          const r = await this.pedir("GET", "/me/drive/root/search(q='" + encodeURIComponent(q) + "')?$top=50");
          it = (r.value || []).find(x => x.folder && x.name === CFG.carpeta) || null;
          if (it && !it.parentReference.driveId) it = await this.pedir("GET", "/me/drive/items/" + it.id);
        }
        if (!it) { const e = new Error("No encontré la carpeta " + CFG.carpeta + " en tu OneDrive."); e.code = "sin-carpeta"; throw e; }
      }
      return this.usar(it);
    }
    async crearCarpeta() {
      const it = await this.pedir("POST", "/me/drive/root/children", { tipo: "application/json",
        cuerpo: JSON.stringify({ name: CFG.carpeta, folder: {}, "@microsoft.graph.conflictBehavior": "fail" }) });
      return this.usar(it);
    }
    usar(it) {
      if (!it.folder) throw new Error("Ese enlace no es de una carpeta.");
      this.raiz = { drive: it.parentReference.driveId, id: it.id, nombre: it.name };
      this.donde = "la carpeta " + it.name;
      this.bytes = it.size || 0;
      this.carpetas = new Set([""]);
      return this;
    }
    async uso() {
      try { const it = await this.pedir("GET", "/drives/" + this.raiz.drive + "/items/" + this.raiz.id + "?$select=size"); this.bytes = it.size || 0; } catch (err) { /* se queda la cuenta anterior */ }
      let libre = null;
      try { const d = await this.pedir("GET", "/drives/" + this.raiz.drive + "?$select=quota"); libre = d.quota && d.quota.remaining; } catch (err) { /* no siempre se puede ver */ }
      return { bytes: this.bytes, limite: this.limite, libre, donde: this.donde };
    }
    hayEspacio(n) {
      if (this.bytes + n > this.limite) {
        throw tope("La carpeta llegó a su tope de " + CFG.limiteGB + " GB. Borra fotos o carreras viejas, o sube el tope en config.js.");
      }
    }
    async asegurarCarpeta(rel) {
      if (this.carpetas.has(rel)) return;
      const partes = rel.split("/");
      for (let i = 1; i <= partes.length; i++) {
        const sub = partes.slice(0, i).join("/");
        if (this.carpetas.has(sub)) continue;
        const padre = partes.slice(0, i - 1).join("/");
        const donde = padre ? this.ruta(padre) + ":/children" : "/drives/" + this.raiz.drive + "/items/" + this.raiz.id + "/children";
        try {
          await this.pedir("POST", donde, { tipo: "application/json", cuerpo: JSON.stringify({ name: partes[i - 1], folder: {}, "@microsoft.graph.conflictBehavior": "fail" }) });
        } catch (err) { if (err.status !== 409) throw err; }      // ya existía
        this.carpetas.add(sub);
      }
    }
    async meta(rel) {
      try { const m = await this.pedir("GET", this.ruta(rel)); this.tam.set(rel, m.size || 0); return m; }
      catch (err) { if (err.status === 404) { this.tam.set(rel, 0); return null; } throw err; }
    }
    async bajar(meta) {
      const url = meta["@microsoft.graph.downloadUrl"];
      if (url) { const r = await fetch(url); if (!r.ok) throw new Error("No se pudo bajar " + meta.name); return r; }
      return this.pedir("GET", "/drives/" + this.raiz.drive + "/items/" + meta.id + "/content", { crudo: true });
    }
    async leerJSON(rel) {
      const m = await this.meta(rel);
      if (!m) return null;
      return { datos: await (await this.bajar(m)).json(), etag: m.eTag };
    }
    async ponerArchivo(rel, cuerpo, tipo, etag, nuevo) {
      const n = cuerpo.size !== undefined ? cuerpo.size : new Blob([cuerpo]).size, antes = this.tam.get(rel) || 0;
      this.hayEspacio(n - antes);                 // al reescribir un archivo solo cuenta lo que crece
      const carpeta = rel.split("/").slice(0, -1).join("/");
      if (carpeta) await this.asegurarCarpeta(carpeta);
      const enc = etag ? { "If-Match": etag } : {};
      const it = await this.pedir("PUT", this.ruta(rel) + ":/content" + (nuevo ? "?@microsoft.graph.conflictBehavior=fail" : ""), { tipo, cuerpo, encabezados: enc });
      const ahora = (it && it.size) || n;
      this.bytes += ahora - antes;
      this.tam.set(rel, ahora);
      return it;
    }
    // leer, cambiar y escribir sin pisar lo que otro equipo guardó en el medio (eTag)
    async cambiarJSON(rel, cambiar, vacio) {
      for (let intento = 0; intento < 5; intento++) {
        const actual = await this.leerJSON(rel);
        const datos = cambiar(actual ? actual.datos : vacio());
        try {
          return await this.ponerArchivo(rel, JSON.stringify(datos), "application/json", actual && actual.etag, !actual);
        } catch (err) {
          if (err.status === 412 || err.status === 409) { await esperar(200 + 300 * intento); continue; }
          throw err;
        }
      }
      throw new Error("No pude guardar " + rel + ": otro equipo la estaba cambiando. Inténtalo otra vez.");
    }
    async listarPerfiles() {
      const r = await this.leerJSON("usuarios.json");
      return r && Array.isArray(r.datos.usuarios) ? r.datos.usuarios.filter(u => idValido(u.id)) : [];
    }
    async leerPerfil(id) {
      if (!idValido(id)) return null;
      const r = await this.leerJSON("usuarios/" + id + ".json");
      return r ? r.datos : null;
    }
    async crearPerfil(datos) {
      const usados = new Set((await this.listarPerfiles()).map(p => p.id));
      const p = { version: 1, id: nuevoId(usados), nombre: datos.nombre, grupo: datos.grupo || "", notas: datos.notas || "", creado: ahora(), actualizado: ahora(), carritos: datos.carritos || [] };
      return this.guardarPerfil(p);
    }
    async guardarPerfil(p, conservarFecha) {
      revisarPerfil(p);
      if (!conservarFecha) p.actualizado = ahora();
      await this.ponerArchivo("usuarios/" + p.id + ".json", JSON.stringify(p), "application/json");
      await this.cambiarJSON("usuarios.json", d => {
        const lista = (d.usuarios || []).filter(x => x.id !== p.id);
        lista.push(resumen(p));
        return { version: 1, actualizado: ahora(), usuarios: lista.sort(porNombre) };
      }, () => ({ version: 1, usuarios: [] }));
      return p;
    }
    async borrarPerfil(id) {
      if (!idValido(id)) return;
      for (const rel of ["usuarios/" + id + ".json", "fotos/" + id, "carreras/" + id]) {
        try { await this.pedir("DELETE", this.ruta(rel)); } catch (err) { if (err.status !== 404) throw err; }
      }
      await this.cambiarJSON("usuarios.json", d => ({ version: 1, actualizado: ahora(), usuarios: (d.usuarios || []).filter(x => x.id !== id) }), () => ({ version: 1, usuarios: [] }));
      this.uso().catch(() => {});
    }
    async subirFoto(id, carritoId, blob, ruta) {
      ruta = ruta || "fotos/" + id + "/" + carritoId + "-" + Date.now().toString(36) + ".jpg";
      await this.ponerArchivo(ruta, blob, blob.type || "image/jpeg");
      return ruta;
    }
    async blobFoto(ruta) {
      const m = await this.meta(ruta);
      return m ? (await this.bajar(m)).blob() : null;
    }
    async borrarFoto(ruta) {
      try { await this.pedir("DELETE", this.ruta(ruta)); } catch (err) { if (err.status !== 404) throw err; }
      this.bytes = Math.max(0, this.bytes - (this.tam.get(ruta) || 0));
      this.tam.delete(ruta);
    }
    async agregarCarrera(id, r) {
      const rel = "carreras/" + id + "/" + mesDe(r.fecha) + ".json";
      await this.cambiarJSON(rel, d => {
        const lista = d.carreras || [];
        if (lista.length >= CFG.maxCarrerasPorMes) throw tope("Este usuario ya tiene " + CFG.maxCarrerasPorMes + " carreras guardadas este mes.");
        lista.push(r);
        return { version: 1, usuario: id, mes: mesDe(r.fecha), carreras: lista };
      }, () => ({ carreras: [] }));
    }
    async leerCarreras(id, mes) {
      const r = await this.leerJSON("carreras/" + id + "/" + mes + ".json");
      return r && Array.isArray(r.datos.carreras) ? r.datos.carreras : [];
    }
    async ponerCarreras(id, mes, lista) {
      await this.cambiarJSON("carreras/" + id + "/" + mes + ".json", () => ({ version: 1, usuario: id, mes, carreras: lista }), () => ({ carreras: [] }));
    }
    async meses(id) {
      try {
        const r = await this.pedir("GET", this.ruta("carreras/" + id) + ":/children?$select=name");
        return (r.value || []).map(x => x.name).filter(n => /^\d{4}-\d{2}\.json$/.test(n)).map(n => n.slice(0, 7)).sort();
      } catch (err) { if (err.status === 404) return []; throw err; }
    }
  }

  window.HWMT = { CFG, AlmacenLocal, AlmacenPC, PC, AlmacenSharePoint, Sesion, codificarEnlace, idValido, mesDe };
})();
