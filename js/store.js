/* Capa de datos: localStorage por defecto, Supabase (REST) si hay credenciales. */
(function () {
  const C = window.NB_CONFIG, LS = "nb1_";
  const remote = !!(C.supabase && C.supabase.url && C.supabase.anonKey);
  const SB = C.supabase || {};
  const cache = {};
  const jr = (k, d) => { try { const v = localStorage.getItem(LS + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const jw = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const uid = (p) => (p || "id") + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let token = null; try { token = sessionStorage.getItem("nb_tok"); } catch (e) {}

  async function rest(path, opt) {
    opt = opt || {};
    const r = await fetch(SB.url + "/rest/v1/" + path, Object.assign({}, opt, {
      headers: Object.assign({ apikey: SB.anonKey, Authorization: "Bearer " + (token || SB.anonKey), "Content-Type": "application/json" }, opt.headers || {})
    }));
    if (!r.ok) throw new Error(await r.text());
    return r.status === 204 ? null : r.text().then(t => t ? JSON.parse(t) : null);
  }

  const S = {
    remote, uid,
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
    async getSettings() {
      let st = null;
      if (remote) { try { const r = await rest("settings?id=eq.main&select=data"); st = r && r[0] && r[0].data; } catch (e) {} }
      else st = jr("settings", null);
      return deepMerge(JSON.parse(JSON.stringify({ brand: C.brand, shop: C.shop, naisaStyle: C.naisaStyle, analytics: C.analytics })), st || {});
    },
    async saveSettings(st) {
      if (remote) await rest("settings?on_conflict=id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ id: "main", data: st }) });
      else jw("settings", st);
    },

    /* ---- Autenticación del administrador ---- */
    isAdmin() { return remote ? !!token : sessionStorage.getItem("nb_adm") === "1"; },
    async hash(s) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("nb|" + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); },
    hasPin() { return !!jr("pin", null); },
    async setPin(pin) { jw("pin", await S.hash(pin)); sessionStorage.setItem("nb_adm", "1"); },
    async login(a, b) {
      if (remote) {
        const r = await fetch(SB.url + "/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: SB.anonKey, "Content-Type": "application/json" }, body: JSON.stringify({ email: a, password: b }) });
        const j = await r.json(); if (!r.ok) throw new Error(j.error_description || j.msg || "Credenciales inválidas");
        token = j.access_token; sessionStorage.setItem("nb_tok", token); return true;
      }
      if ((await S.hash(a)) !== jr("pin", null)) throw new Error("PIN incorrecto");
      sessionStorage.setItem("nb_adm", "1"); return true;
    },
    logout() { token = null; sessionStorage.removeItem("nb_tok"); sessionStorage.removeItem("nb_adm"); },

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
          const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(im, 0, 0, w, h);
          res(c.toDataURL("image/jpeg", q || 0.82)); }; im.src = fr.result; };
        fr.readAsDataURL(file);
      });
    },
    exportAll: async () => { const o = { version: 1, exported: new Date().toISOString() }; for (const c of ["products", "media", "orders", "appointments", "leads"]) o[c] = await S.list(c); o.settings = await S.getSettings(); return o; },
    async importAll(o) { for (const c of ["products", "media", "orders", "appointments", "leads"]) for (const x of (o[c] || [])) await S.save(c, x); if (o.settings) await S.saveSettings(o.settings); },
    wipeLocal() { Object.keys(localStorage).filter(k => k.startsWith(LS) && k !== LS + "pin").forEach(k => localStorage.removeItem(k)); }
  };
  function deepMerge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k])) a[k] = deepMerge(a[k] || {}, b[k]); else a[k] = b[k]; } return a; }
  window.NB = S;
})();
