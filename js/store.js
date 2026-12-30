/* Capa de datos: localStorage por defecto, Supabase (REST) si hay credenciales. */
(function () {
  const C = window.NB_CONFIG, LS = "nb1_";
  const remote = !!(C.supabase && C.supabase.url && C.supabase.anonKey);
  const SB = C.supabase || {};
  const ALLMOD = ["tienda", "redes", "sitio"];
  const COLS = ["products", "media", "orders", "appointments", "leads", "pages", "social_posts"];
  const jr = (k, d) => { try { const v = localStorage.getItem(LS + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const jw = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const ss = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} return null; };
  const uid = (p) => (p || "id") + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let token = ss("nb_tok"), refreshTok = ss("nb_ref"), me = null;
  try { me = JSON.parse(ss("nb_me") || "null"); } catch (e) {}

  /* fetch autenticado con renovación automática de la sesión */
  async function renew() {
    if (!refreshTok) return false;
    try {
      const r = await fetch(SB.url + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: SB.anonKey, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: refreshTok }) });
      const j = await r.json(); if (!r.ok) return false;
      token = j.access_token; refreshTok = j.refresh_token; ss("nb_tok", token); ss("nb_ref", refreshTok); return true;
    } catch (e) { return false; }
  }
  async function afetch(url, opt, noRetry) {
    opt = opt || {};
    const mk = () => Object.assign({}, opt, { headers: Object.assign({ apikey: SB.anonKey, Authorization: "Bearer " + (token || SB.anonKey) }, opt.headers || {}) });
    let r = await fetch(url, mk());
    if (r.status === 401 && token && !noRetry && await renew()) r = await fetch(url, mk());
    return r;
  }
  async function rest(path, opt) {
    opt = Object.assign({}, opt || {}); opt.headers = Object.assign({ "Content-Type": "application/json" }, opt.headers || {});
    const r = await afetch(SB.url + "/rest/v1/" + path, opt);
    if (!r.ok) { let m = await r.text(); try { m = JSON.parse(m).message || m; } catch (e) {} throw new Error(m); }
    return r.status === 204 ? null : r.text().then(t => t ? JSON.parse(t) : null);
  }
  const b64 = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
  const jwtEmail = () => { try { return (JSON.parse(b64(token.split(".")[1])).email || "").toLowerCase(); } catch (e) { return ""; } };

  /* ---- colores / tema ---- */
  const hx = (h) => { h = String(h || "").replace("#", ""); if (h.length === 3) h = h.replace(/(.)/g, "$1$1"); const n = parseInt(h, 16); return isNaN(n) ? [0, 0, 0] : [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgb = (a) => "#" + a.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, t) => { const A = hx(a), B = hx(b); return rgb(A.map((x, i) => x + (B[i] - x) * t)); };
  const lum = (h) => { const c = hx(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const FONTS = {
    clasica: { name: "Clásica · Cormorant + Jost", serif: "Cormorant Garamond", sans: "Jost", q: "Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Jost:wght@300;400;500" },
    moderna: { name: "Moderna · Playfair + Inter", serif: "Playfair Display", sans: "Inter", q: "Playfair+Display:ital,wght@0,400;0,500;0,600;1,400&family=Inter:wght@300;400;500" },
    elegante: { name: "Elegante · Bodoni Moda + Lato", serif: "Bodoni Moda", sans: "Lato", q: "Bodoni+Moda:ital,wght@0,400;0,500;0,600;1,400&family=Lato:wght@300;400;700" },
    suave: { name: "Suave · DM Serif + DM Sans", serif: "DM Serif Display", sans: "DM Sans", q: "DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500" }
  };
  const PRESETS = {
    clasico: { name: "Boutique clásico", c: { primary: "#1b2a47", accent: "#b48a3c", secondary: "#d58a72", bg: "#fbf6ea", text: "#231f1c" } },
    pastel: { name: "Pastel suave", c: { primary: "#5b4a6b", accent: "#c2907a", secondary: "#e6b7bd", bg: "#fdf7f4", text: "#2b2530" } },
    noir: { name: "Noir y dorado", c: { primary: "#14110f", accent: "#c9a24b", secondary: "#8c3b3b", bg: "#f6f1e7", text: "#1a1714" } },
    botanico: { name: "Verde botánico", c: { primary: "#26433a", accent: "#b08b4f", secondary: "#d49a7c", bg: "#f7f4ea", text: "#1f2622" } }
  };
  function applyTheme(site, el) {
    site = site || {}; const th = site.theme || {}, c = Object.assign({}, PRESETS.clasico.c, th.colors || {}), r = (el || document.documentElement).style;
    const set = (k, v) => r.setProperty(k, v);
    set("--navy", c.primary); set("--navy2", mix(c.primary, "#ffffff", .14)); set("--gold", c.accent); set("--gold-l", mix(c.accent, "#ffffff", .6));
    set("--terra", c.secondary); set("--terra-l", mix(c.secondary, "#ffffff", .7)); set("--cream", c.bg); set("--ivory", mix(c.bg, "#ffffff", .6));
    set("--ink", c.text); set("--mute", mix(c.text, c.bg, .42)); set("--line", mix(c.bg, "#000000", .09));
    const f = FONTS[th.fonts] || FONTS.clasica; set("--serif", `"${f.serif}",Georgia,serif`); set("--sans", `"${f.sans}",system-ui,-apple-system,sans-serif`);
    if (th.fonts && th.fonts !== "clasica") { let l = document.getElementById("nb-font"); if (!l) { l = document.createElement("link"); l.id = "nb-font"; l.rel = "stylesheet"; document.head.appendChild(l); } l.href = "https://fonts.googleapis.com/css2?family=" + f.q + "&display=swap"; }
    const m = !el && document.querySelector('meta[name="theme-color"]'); if (m) m.content = c.primary;
  }

  const S = {
    remote, uid, ALLMOD, COLS, FONTS, PRESETS, mix, contrast, applyTheme,
    money: (n) => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n || 0),
    esc: (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),

    async list(col) {
      if (remote) {
        try { const rows = await rest(col + "?select=data&order=updated_at.desc"); return rows.map(r => r.data); }
        catch (e) { console.warn("Supabase list", col, e.message); return []; }
      }
      return jr(col, []);
    },
    async save(col, obj, publicInsert) {
      obj.id = obj.id || uid(col.slice(0, 3));
      obj.updatedAt = new Date().toISOString();
      if (remote) {
        const pub = publicInsert && !token; // clientes anónimos: INSERT simple (sin upsert)
        await rest(pub ? col : col + "?on_conflict=id", { method: "POST", headers: { Prefer: (pub ? "" : "resolution=merge-duplicates,") + "return=minimal" }, body: JSON.stringify({ id: obj.id, data: obj }) });
      } else {
        const all = jr(col, []); const i = all.findIndex(x => x.id === obj.id);
        if (i >= 0) all[i] = obj; else all.unshift(obj);
        if (!jw(col, all)) throw new Error("Almacenamiento local lleno. Usa imágenes más pequeñas o conecta Supabase.");
      }
      return obj;
    },
    async remove(col, id) {
      if (remote) return rest(col + "?id=eq." + encodeURIComponent(id), { method: "DELETE" });
      jw(col, jr(col, []).filter(x => x.id !== id));
    },

    /* ---- ajustes: main (negocio/tienda) + social (canales) + site (apariencia) ---- */
    async getSettings() {
      let rows = {};
      if (remote) { try { (await rest("settings?select=id,data") || []).forEach(r => rows[r.id] = r.data); } catch (e) {} }
      else ["main", "social", "site"].forEach(id => rows[id] = jr(id === "main" ? "settings" : "settings_" + id, null));
      const st = deepMerge(JSON.parse(JSON.stringify({ brand: C.brand, shop: C.shop, naisaStyle: C.naisaStyle, analytics: C.analytics, site: C.site || {} })), rows.main || {});
      const so = rows.social || {};
      ["whatsapp", "instagram", "facebook", "tiktok", "youtube"].forEach(k => { if (so[k] != null && so[k] !== "") st.brand[k] = so[k]; });
      if (so.naisaStyle) st.naisaStyle = deepMerge(st.naisaStyle, so.naisaStyle);
      st.site = deepMerge(st.site, rows.site || {});
      if (rows.site && rows.site.analytics) st.analytics = deepMerge(st.analytics, rows.site.analytics);
      st.social = so;
      return st;
    },
    async saveSettings(data, id) {
      id = id || "main";
      if (remote) await rest("settings?on_conflict=id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ id, data }) });
      else jw(id === "main" ? "settings" : "settings_" + id, data);
    },
    async rawSetting(id) { if (remote) { const r = await rest("settings?id=eq." + id + "&select=data"); return (r && r[0] && r[0].data) || {}; } return jr(id === "main" ? "settings" : "settings_" + id, {}); },

    /* ---- autenticación y roles ---- */
    isLogged() { return remote ? !!token : ss("nb_adm") === "1"; },
    me() { return me; },
    can(m) { return !!me && (me.role === "administrador" || (me.modules || []).includes(m)); },
    isAdmin() { return !!me && me.role === "administrador"; },
    async loadMe() {
      if (!remote) { me = { email: "local", name: "Administrador local", role: "administrador", modules: ALLMOD.slice(), local: true }; return me; }
      const em = jwtEmail(); let row = null;
      try { const r = await rest("staff?email=eq." + encodeURIComponent(em) + "&select=*"); row = r && r[0]; } catch (e) {}
      if (!row || !row.active) { me = null; ss("nb_me", null); throw new Error("Tu cuenta existe pero no tiene permisos en este panel. Pide acceso a un administrador."); }
      me = { email: em, name: row.name || em, role: row.role, modules: row.role === "administrador" ? ALLMOD.slice() : (row.modules || []) };
      ss("nb_me", JSON.stringify(me)); return me;
    },
    async hash(s) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("nb|" + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); },
    hasPin() { return !!jr("pin", null); },
    async setPin(pin) { jw("pin", await S.hash(pin)); ss("nb_adm", "1"); await S.loadMe(); },
    async login(a, b) {
      if (remote) {
        const r = await fetch(SB.url + "/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: SB.anonKey, "Content-Type": "application/json" }, body: JSON.stringify({ email: a, password: b }) });
        const j = await r.json(); if (!r.ok) throw new Error(/invalid/i.test(j.error_description || j.msg || "") ? "Correo o contraseña incorrectos" : (j.error_description || j.msg || "No se pudo iniciar sesión"));
        token = j.access_token; refreshTok = j.refresh_token; ss("nb_tok", token); ss("nb_ref", refreshTok);
        try { await S.loadMe(); } catch (e) { S.logout(); throw e; }
        return true;
      }
      if ((await S.hash(a)) !== jr("pin", null)) throw new Error("PIN incorrecto");
      ss("nb_adm", "1"); await S.loadMe(); return true;
    },
    async recover(email) { const r = await fetch(SB.url + "/auth/v1/recover?redirect_to=" + encodeURIComponent(location.origin + "/admin.html"), { method: "POST", headers: { apikey: SB.anonKey, "Content-Type": "application/json" }, body: JSON.stringify({ email }) }); if (!r.ok) throw new Error("No se pudo enviar el correo de recuperación"); },
    async resetWithToken(tok, pw) { const r = await fetch(SB.url + "/auth/v1/user", { method: "PUT", headers: { apikey: SB.anonKey, Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(/same|different/i.test(j.msg || "") ? "La nueva contraseña debe ser distinta a la anterior" : /expired|invalid|JWT/i.test(j.msg || j.error_description || "") ? "El enlace venció. Solicita uno nuevo desde «Olvidé mi contraseña»." : (j.msg || j.error_description || "No se pudo cambiar la contraseña")); },
    async changePassword(pw) { const r = await afetch(SB.url + "/auth/v1/user", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.msg || j.error_description || "No se pudo cambiar la contraseña"); },
    logout() { token = null; refreshTok = null; me = null; ["nb_tok", "nb_ref", "nb_me", "nb_adm"].forEach(k => ss(k, null)); },
    async restore() { if (!S.isLogged()) return false; if (!remote) { await S.loadMe(); return true; } try { await S.loadMe(); return true; } catch (e) { S.logout(); return false; } },

    /* ---- usuarios (función de servidor, solo administrador) ---- */
    async staff(action, payload) {
      if (!remote) throw new Error("La gestión de usuarios requiere Supabase");
      const r = await afetch(SB.url + "/functions/v1/staff-admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign({ action }, payload || {})) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Error al gestionar usuarios"); return j;
    },

    /* ---- archivos (Supabase Storage) ---- */
    async upload(file, asImage) {
      const name = Date.now() + "-" + file.name.replace(/[^\w.-]/g, "_").replace(/\.(heic|png|webp|gif)$/i, asImage ? ".jpg" : "$&");
      const body = asImage ? await (await fetch(await S.fileToDataURL(file, 1600, .86))).blob() : file;
      const r = await afetch(SB.url + "/storage/v1/object/media/" + name, { method: "POST", headers: { "Content-Type": asImage ? "image/jpeg" : (file.type || "application/octet-stream") }, body });
      if (!r.ok) { let m = ""; try { m = (await r.json()).message; } catch (e) {} throw new Error("No se pudo subir el archivo" + (m ? ": " + m : "") + " (máx. 50 MB)"); }
      return S.url(name);
    },
    url: (name) => SB.url + "/storage/v1/object/public/media/" + name,
    async files() {
      const r = await afetch(SB.url + "/storage/v1/object/list/media", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prefix: "", limit: 300, sortBy: { column: "created_at", order: "desc" } }) });
      if (!r.ok) throw new Error("No se pudo leer la biblioteca"); return (await r.json()).filter(f => f.name && f.id);
    },
    async delFile(name) { const r = await afetch(SB.url + "/storage/v1/object/media/" + encodeURIComponent(name), { method: "DELETE" }); if (!r.ok) throw new Error("No se pudo eliminar el archivo"); },

    async ensureSeed() {
      if (remote || localStorage.getItem(LS + "seeded") || !window.NB_SEED) return;
      for (const p of NB_SEED.products) await S.save("products", Object.assign({}, p));
      for (const m of NB_SEED.media) await S.save("media", Object.assign({}, m));
      localStorage.setItem(LS + "seeded", "1");
    },
    /* ---- Utilidades ---- */
    orderNumber() { const d = new Date(); return "NB-" + String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0") + "-" + Math.random().toString(36).slice(2, 5).toUpperCase(); },
    fileToDataURL(file, maxW, q) {
      return new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onerror = rej;
        fr.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => {
          const w = Math.min(maxW || 1000, im.width), h = Math.round(im.height * w / im.width);
          const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
          res(c.toDataURL("image/jpeg", q || 0.82)); }; im.src = fr.result; };
        fr.readAsDataURL(file);
      });
    },
    exportAll: async () => { const o = { version: 2, exported: new Date().toISOString() }; for (const c of COLS) o[c] = await S.list(c); o.settings = { main: await S.rawSetting("main"), social: await S.rawSetting("social"), site: await S.rawSetting("site") }; return o; },
    async importAll(o) {
      for (const c of COLS) for (const x of (o[c] || [])) await S.save(c, x);
      if (o.settings) { if (o.settings.main || o.settings.social || o.settings.site) { for (const id of ["main", "social", "site"]) if (o.settings[id] && Object.keys(o.settings[id]).length) await S.saveSettings(o.settings[id], id); } else await S.saveSettings(o.settings, "main"); }
    },
    wipeLocal() { Object.keys(localStorage).filter(k => k.startsWith(LS) && k !== LS + "pin").forEach(k => localStorage.removeItem(k)); }
  };
  function deepMerge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k])) a[k] = deepMerge(a[k] || {}, b[k]); else a[k] = b[k]; } return a; }
  window.NB = S;
})();
