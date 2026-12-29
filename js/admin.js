(function () {
"use strict";
const { esc, money } = NB; const SEED = NB_SEED;
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
let ST, P = [], O = [], AP = [], MD = [], LD = [], tab = "resumen", q = "";
const toast = (m) => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); setTimeout(() => t.classList.remove("on"), 2800); };
const modal = (h) => { $("#mbox").innerHTML = `<button class="xb" onclick="document.getElementById('modal').classList.remove('open')" aria-label="Cerrar">×</button>` + h; $("#modal").classList.add("open"); };
const closeM = () => $("#modal").classList.remove("open");
const fdate = (d) => d ? new Date(d).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" }) : "";
const STAT = ["nuevo", "pagado", "en confección", "enviado", "entregado", "cancelado"];
const pill = (s) => `<span class="pill ${{ nuevo: "", pagado: "ok", "en confección": "bl", enviado: "bl", entregado: "ok", cancelado: "gr", pendiente: "", confirmada: "ok", realizada: "ok" }[s] || ""}">${esc(s)}</span>`;
const total = (p) => p.madeToMeasure ? 99 : Object.values(p.stock || {}).reduce((a, b) => a + (+b || 0), 0);
const dl = (name, text, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type || "text/plain" })); a.download = name; a.click(); };
const csv = (rows) => "\ufeff" + rows.map(r => r.map(c => '"' + String(c == null ? "" : c).replace(/"/g, '""') + '"').join(",")).join("\n");

async function loadAll() { await NB.ensureSeed(); ST = await NB.getSettings(); [P, O, AP, MD, LD] = await Promise.all(["products", "orders", "appointments", "media", "leads"].map(c => NB.list(c))); }

/* ---------- login ---------- */
function login() {
  const remote = NB.remote, first = !remote && !NB.hasPin();
  $("#root").innerHTML = `<div class="login"><div class="mbox" style="display:block"><img src="assets/logo-br.jpg" alt="" style="height:70px;margin:0 auto 10px;mix-blend-mode:multiply"><h2 style="font-size:1.8rem">Administración</h2><p style="color:var(--mute);margin:6px 0 18px">${remote ? "Ingresa con tu cuenta de administrador." : first ? "Primera vez: crea un PIN (mínimo 6 caracteres) para proteger el panel." : "Ingresa tu PIN."}</p>
<form id="lf" class="fg" style="grid-template-columns:1fr">${remote ? `<input class="in" name="a" type="email" placeholder="Correo" required autocomplete="username">` : ""}<input class="in" name="b" type="password" placeholder="${remote ? "Contraseña" : "PIN"}" required minlength="${first ? 6 : 1}" autocomplete="${first ? "new-password" : "current-password"}">${first ? `<input class="in" name="c" type="password" placeholder="Repite el PIN" required>` : ""}<button class="btn block">${first ? "Crear PIN y entrar" : "Entrar"}</button></form>
${!remote ? `<p class="banner" style="margin-top:16px;text-align:left"><b>Modo local.</b> El PIN solo protege este navegador; no es seguridad real. Para producción conecta Supabase (ver README).</p>` : ""}<p style="margin-top:12px"><a href="index.html" style="text-decoration:underline;font-size:.9rem">← Volver a la tienda</a></p></div></div>`;
  $("#lf").onsubmit = async (e) => { e.preventDefault(); const f = e.target; try { if (first) { if (f.b.value !== f.c.value) throw new Error("Los PIN no coinciden"); await NB.setPin(f.b.value); } else await NB.login(remote ? f.a.value : f.b.value, f.b.value); start(); } catch (err) { toast(err.message); } };
}

/* ---------- shell ---------- */
async function start() { await loadAll(); shell(); }
function shell() {
  const pend = O.filter(o => o.status === "nuevo").length, pc = AP.filter(a => a.status === "pendiente").length;
  const T = [["resumen", "Resumen"], ["productos", "Productos e inventario"], ["pedidos", "Pedidos", pend], ["citas", "Citas", pc], ["medios", "Reels y videos"], ["clientes", "Suscriptores y contactos"], ["ajustes", "Ajustes"]];
  $("#root").innerHTML = `<div class="ad"><aside class="side"><a class="logo" href="index.html"><img src="assets/logo-br.jpg" alt=""><span><b>Admin</b><small>Ballesteros Rodríguez</small></span></a>${T.map(([k, l, n]) => `<button class="t ${tab === k ? "on" : ""}" data-t="${k}">${l}${n ? `<span class="n">${n}</span>` : ""}</button>`).join("")}<button class="t" onclick="window.open('index.html','_blank')">Ver tienda ↗</button><button class="t" id="lo">Salir</button></aside><main class="mn" id="mn"></main></div>`;
  $$("[data-t]").forEach(b => b.onclick = () => { tab = b.dataset.t; q = ""; shell(); }); $("#lo").onclick = () => { NB.logout(); login(); };
  $("#mn").innerHTML = (!NB.remote ? `<div class="banner"><b>Modo local:</b> lo que cambies aquí solo se ve en este navegador y los pedidos de clientes en otros dispositivos <b>no llegan</b> a este panel. Para publicar en producción conecta Supabase (README, paso 2). Mientras tanto los pedidos llegan por WhatsApp.</div>` : "") + (!ST.brand.whatsapp ? `<div class="banner">Falta configurar el <b>WhatsApp</b> del negocio. Ve a <a href="#" data-go="ajustes" style="text-decoration:underline">Ajustes</a>.</div>` : "");
  $$("[data-go]").forEach(a => a.onclick = (e) => { e.preventDefault(); tab = a.dataset.go; shell(); });
  views[tab]();
}
const mn = (h) => $("#mn").insertAdjacentHTML("beforeend", h);
const views = {};

/* ---------- resumen ---------- */
views.resumen = () => {
  const now = Date.now(), v = O.filter(o => o.status !== "cancelado"), m30 = v.filter(o => now - new Date(o.createdAt) < 30 * 864e5), rev = m30.reduce((a, o) => a + o.total, 0);
  const low = P.filter(p => !p.madeToMeasure && total(p) <= (ST.shop.lowStock || 3));
  const days = [...Array(7)].map((_, i) => { const d = new Date(now - (6 - i) * 864e5), k = d.toDateString(); return { l: d.toLocaleDateString("es-CO", { weekday: "short" }), v: v.filter(o => new Date(o.createdAt).toDateString() === k).reduce((a, o) => a + o.total, 0) }; }), mx = Math.max(1, ...days.map(d => d.v));
  mn(`<h1>Resumen</h1><p style="color:var(--mute)">Últimos 30 días</p><div class="cards"><div class="kpi"><small>Ventas</small><b>${money(rev)}</b></div><div class="kpi"><small>Pedidos</small><b>${m30.length}</b></div><div class="kpi"><small>Ticket promedio</small><b>${money(m30.length ? rev / m30.length : 0)}</b></div><div class="kpi"><small>Productos publicados</small><b>${P.filter(p => p.published !== false).length}</b></div><div class="kpi"><small>Citas pendientes</small><b>${AP.filter(a => a.status === "pendiente").length}</b></div></div>
<h2>Ventas por día</h2><div class="box"><div class="bars">${days.map(d => `<div><i style="height:${Math.round(d.v / mx * 110)}px" title="${money(d.v)}"></i>${d.l}</div>`).join("")}</div></div>
<h2>Stock bajo</h2><div class="box">${low.length ? `<table class="tb"><tr><th>Producto</th><th>Stock</th></tr>${low.map(p => `<tr><td>${esc(p.name)}</td><td>${total(p)}</td></tr>`).join("")}</table>` : "Todo en orden."}</div>
<h2>Últimos pedidos</h2><div class="box">${ordersTable(O.slice(0, 5))}</div>`); bindOrders();
};

/* ---------- productos ---------- */
views.productos = () => {
  const arr = P.filter(p => !q || (p.name + p.sku + p.category).toLowerCase().includes(q.toLowerCase()));
  mn(`<h1>Productos e inventario</h1>${P.some(p => p.demo) ? `<div class="banner bl">Hay <b>productos de ejemplo</b> (ilustraciones y fotos de campaña). Edítalos con tus prendas reales o <a href="#" id="delDemo" style="text-decoration:underline">bórralos</a>.</div>` : ""}
<div class="tools"><input class="in" id="sq" placeholder="Buscar nombre, SKU o categoría" value="${esc(q)}"><button class="btn" id="np">+ Nuevo producto</button><button class="btn ghost" id="ex">Exportar CSV</button></div>
<div class="box"><table class="tb"><tr><th></th><th>Producto</th><th>Línea</th><th>Precio</th><th>Stock</th><th>Estado</th><th></th></tr>${arr.map(p => `<tr><td><img src="${esc((p.images || [])[0] || "assets/logo-br.jpg")}" alt=""></td><td><b>${esc(p.name)}</b><br><small>${esc(p.sku || "")} · ${esc(p.category || "")}</small></td><td>${esc((SEED.lines[p.line] || {}).name || p.line)}</td><td>${money(p.price)}</td><td>${p.madeToMeasure ? "A medida" : Object.entries(p.stock || {}).map(([s, n]) => `<small>${esc(s)}: <input type="number" min="0" value="${+n || 0}" data-st="${esc(p.id)}" data-sz="${esc(s)}" style="width:54px;border:1px solid var(--line);border-radius:6px;padding:2px 4px"></small>`).join("<br>")}</td><td>${p.published === false ? pill("oculto") : '<span class="pill ok">publicado</span>'}</td><td style="white-space:nowrap"><button class="btn ghost sm" data-ed="${esc(p.id)}">Editar</button> <button class="btn ghost sm" data-dup="${esc(p.id)}">Duplicar</button> <button class="btn ghost sm" data-del="${esc(p.id)}">×</button></td></tr>`).join("") || '<tr><td colspan="7">Sin productos.</td></tr>'}</table></div>`);
  $("#sq").oninput = (e) => { q = e.target.value; views.__re(); setTimeout(() => { const i = $("#sq"); i.focus(); i.setSelectionRange(q.length, q.length); }); };
  $("#np").onclick = () => prodForm(); $("#ex").onclick = () => dl("productos.csv", csv([["SKU", "Nombre", "Línea", "Categoría", "Precio", "Precio anterior", "Stock", "Publicado"]].concat(P.map(p => [p.sku, p.name, p.line, p.category, p.price, p.compare, p.madeToMeasure ? "a medida" : total(p), p.published !== false ? "sí" : "no"]))), "text/csv");
  $$("[data-ed]").forEach(b => b.onclick = () => prodForm(P.find(p => p.id === b.dataset.ed)));
  $$("[data-dup]").forEach(b => b.onclick = async () => { const c = JSON.parse(JSON.stringify(P.find(p => p.id === b.dataset.dup))); c.id = NB.uid("pro"); c.name += " (copia)"; c.sku += "-C"; c.demo = false; c.published = false; await NB.save("products", c); await refresh(); toast("Duplicado (oculto)"); });
  $$("[data-del]").forEach(b => b.onclick = async () => { if (confirm("¿Eliminar este producto?")) { await NB.remove("products", b.dataset.del); await refresh(); } });
  $$("[data-st]").forEach(i => i.onchange = async () => { const p = P.find(x => x.id === i.dataset.st); p.stock[i.dataset.sz] = Math.max(0, +i.value || 0); await NB.save("products", p); toast("Stock actualizado"); });
  const dd = $("#delDemo"); if (dd) dd.onclick = async (e) => { e.preventDefault(); if (!confirm("¿Borrar todos los productos de ejemplo?")) return; for (const p of P.filter(x => x.demo)) await NB.remove("products", p.id); await refresh(); };
};
views.__re = () => { $("#mn").innerHTML = ""; shell(); };
async function refresh() { await loadAll(); shell(); }

function prodForm(p) {
  const n = !p; p = p ? JSON.parse(JSON.stringify(p)) : { id: NB.uid("pro"), line: "reinventada", sizes: ["S", "M", "L"], stock: {}, images: [], colors: [], tags: [], published: true, price: 0 };
  const imgs = () => `<div class="imgs">${p.images.map((u, i) => `<div><img src="${esc(u)}" alt=""><button type="button" data-ri="${i}" aria-label="Quitar">×</button></div>`).join("")}</div>`;
  modal(`<h2 style="font-size:1.8rem;margin-bottom:14px">${n ? "Nuevo producto" : "Editar producto"}</h2><form id="pf" class="fg">
<div class="fl"><label>Nombre</label><input class="in" name="name" required value="${esc(p.name)}"></div><div class="fl"><label>SKU</label><input class="in" name="sku" value="${esc(p.sku)}"></div>
<div class="fl"><label>Línea</label><select class="in" name="line">${Object.entries(SEED.lines).map(([k, l]) => `<option value="${k}" ${p.line === k ? "selected" : ""}>${esc(l.name)}</option>`).join("")}</select></div><div class="fl"><label>Categoría</label><input class="in" name="category" value="${esc(p.category)}" placeholder="Vestidos, Chaquetas…"></div>
<div class="fl"><label>Precio (COP)</label><input class="in" type="number" min="0" name="price" required value="${p.price}"></div><div class="fl"><label>Precio anterior (opcional)</label><input class="in" type="number" min="0" name="compare" value="${p.compare || ""}"></div>
<div class="fl"><label>Tallas (separadas por coma)</label><input class="in" name="sizes" value="${esc((p.sizes || []).join(", "))}"></div><div class="fl"><label>Colores (coma)</label><input class="in" name="colors" value="${esc((p.colors || []).join(", "))}"></div>
<div class="fl full"><label>Stock por talla</label><div id="stk" style="display:flex;gap:10px;flex-wrap:wrap"></div></div>
<div class="fl full"><label>Etiquetas (para el estilista: dia, oficina, resort, playa, boda, gala, casual, upcycling…)</label><input class="in" name="tags" value="${esc((p.tags || []).join(", "))}"></div>
<div class="fl full"><label>Imágenes</label><div id="im">${imgs()}</div><div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><input type="file" id="fi" accept="image/*" multiple><input class="in" id="iu" placeholder="o pega una URL de imagen" style="flex:1;min-width:200px"><button type="button" class="btn ghost sm" id="ia">Añadir URL</button></div></div>
<div class="fl full"><label>Descripción</label><textarea class="in" name="desc" rows="3">${esc(p.desc)}</textarea></div><div class="fl"><label>Materiales</label><textarea class="in" name="materials" rows="2">${esc(p.materials)}</textarea></div><div class="fl"><label>Cuidados</label><textarea class="in" name="care" rows="2">${esc(p.care)}</textarea></div>
<div class="fl full"><label>Impacto / trazabilidad</label><input class="in" name="impact" value="${esc(p.impact)}"></div>
<div class="fl full chk"><label><input type="checkbox" name="published" ${p.published !== false ? "checked" : ""}> Publicado</label><label><input type="checkbox" name="featured" ${p.featured ? "checked" : ""}> Destacado</label><label><input type="checkbox" name="isNew" ${p.isNew ? "checked" : ""}> Nuevo</label><label><input type="checkbox" name="unique" ${p.unique ? "checked" : ""}> Pieza única</label><label><input type="checkbox" name="madeToMeasure" ${p.madeToMeasure ? "checked" : ""}> Se confecciona a medida</label></div>
<div class="full"><button class="btn">Guardar</button></div></form>`);
  const f = $("#pf"), stk = () => { const sz = f.sizes.value.split(",").map(s => s.trim()).filter(Boolean); $("#stk").innerHTML = sz.map(s => `<label style="text-transform:none;letter-spacing:0">${esc(s)} <input class="in" type="number" min="0" data-s="${esc(s)}" value="${+(p.stock || {})[s] || 0}" style="width:80px;display:inline-block"></label>`).join(""); };
  stk(); f.sizes.oninput = () => { $$("[data-s]").forEach(i => p.stock[i.dataset.s] = +i.value || 0); stk(); };
  const redraw = () => { $("#im").innerHTML = imgs(); $$("[data-ri]").forEach(b => b.onclick = () => { p.images.splice(+b.dataset.ri, 1); redraw(); }); }; redraw();
  $("#ia").onclick = () => { const u = $("#iu").value.trim(); if (u) { p.images.push(u); $("#iu").value = ""; redraw(); } };
  $("#fi").onchange = async (e) => { for (const file of e.target.files) { try { p.images.push(await uploadImage(file)); redraw(); } catch (err) { toast(err.message); } } };
  f.onsubmit = async (e) => { e.preventDefault(); const g = (k) => f[k].value.trim(), list = (k) => g(k).split(",").map(s => s.trim()).filter(Boolean);
    const stock = {}; $$("[data-s]").forEach(i => stock[i.dataset.s] = Math.max(0, +i.value || 0));
    Object.assign(p, { name: g("name"), sku: g("sku"), line: f.line.value, category: g("category"), price: +f.price.value || 0, compare: +f.compare.value || 0, sizes: list("sizes"), colors: list("colors"), tags: list("tags").map(s => s.toLowerCase()), stock, desc: g("desc"), materials: g("materials"), care: g("care"), impact: g("impact"), published: f.published.checked, featured: f.featured.checked, isNew: f.isNew.checked, unique: f.unique.checked, madeToMeasure: f.madeToMeasure.checked, demo: false });
    if (!p.images.length) return toast("Añade al menos una imagen");
    try { await NB.save("products", p); closeM(); await refresh(); toast("Producto guardado"); } catch (err) { toast(err.message); } };
}
async function uploadImage(file) {
  if (NB.remote) { try { return await storageUpload(file, true); } catch (e) { console.warn(e); } }
  return NB.fileToDataURL(file, 1000, .82);
}
async function storageUpload(file, isImg) {
  const S = NB_CONFIG.supabase, tok = sessionStorage.getItem("nb_tok"), name = Date.now() + "-" + file.name.replace(/[^\w.-]/g, "_");
  const body = isImg ? await (await fetch(await NB.fileToDataURL(file, 1400, .85))).blob() : file;
  const r = await fetch(S.url + "/storage/v1/object/media/" + name, { method: "POST", headers: { apikey: S.anonKey, Authorization: "Bearer " + tok, "Content-Type": isImg ? "image/jpeg" : file.type }, body });
  if (!r.ok) throw new Error("No se pudo subir el archivo (¿creaste el bucket 'media'? ver README)"); return S.url + "/storage/v1/object/public/media/" + name;
}

/* ---------- pedidos ---------- */
function ordersTable(arr) {
  return arr.length ? `<table class="tb"><tr><th>Pedido</th><th>Cliente</th><th>Total</th><th>Pago</th><th>Estado</th><th>Fecha</th></tr>${arr.map(o => `<tr style="cursor:pointer" data-o="${esc(o.id)}"><td><b>${esc(o.number)}</b></td><td>${esc(o.customer.name)}<br><small>${esc(o.customer.phone)}</small></td><td>${money(o.total)}</td><td>${esc(o.payMethod)}</td><td>${pill(o.status)}</td><td>${fdate(o.createdAt)}</td></tr>`).join("")}</table>` : "Aún no hay pedidos.";
}
function bindOrders() { $$("[data-o]").forEach(r => r.onclick = () => orderView(O.find(o => o.id === r.dataset.o))); }
views.pedidos = () => { mn(`<h1>Pedidos</h1><div class="tools"><button class="btn ghost" id="exo">Exportar CSV</button></div><div class="box">${ordersTable(O)}</div>`); bindOrders();
  $("#exo").onclick = () => dl("pedidos.csv", csv([["Pedido", "Fecha", "Cliente", "Teléfono", "Correo", "Total", "Estado", "Pago", "Items"]].concat(O.map(o => [o.number, o.createdAt, o.customer.name, o.customer.phone, o.customer.email, o.total, o.status, o.payMethod, o.items.map(i => i.qty + "x " + i.name + " " + i.size).join(" | ")]))), "text/csv"); };
function orderView(o) {
  const ph = (o.customer.phone || "").replace(/\D/g, ""), wl = ph ? "https://wa.me/" + (ph.length === 10 ? "57" + ph : ph) + "?text=" + encodeURIComponent("Hola " + o.customer.name.split(" ")[0] + ", te escribimos de Boutique Ballesteros Rodríguez por tu pedido " + o.number + ".") : "";
  modal(`<h2 style="font-size:1.8rem">Pedido ${esc(o.number)}</h2><p style="color:var(--mute)">${fdate(o.createdAt)}</p>
<div class="fg" style="margin:16px 0"><div><b>Cliente</b><br>${esc(o.customer.name)}<br>${esc(o.customer.phone)}<br>${esc(o.customer.email)}</div><div><b>Entrega</b><br>${o.delivery.type === "recoger" ? "Recoge en atelier" : esc(o.delivery.address) + "<br>" + esc(o.delivery.city) + ", " + esc(o.delivery.dept)}</div></div>
<table class="tb"><tr><th>Producto</th><th>Talla</th><th>Cant.</th><th>Subtotal</th></tr>${o.items.map(i => `<tr><td>${esc(i.name)}<br><small>${esc(i.sku || "")} ${esc(i.note || "")}</small></td><td>${esc(i.size)}</td><td>${i.qty}</td><td>${money(i.price * i.qty)}</td></tr>`).join("")}</table>
<div style="text-align:right;margin:12px 0">Subtotal ${money(o.subtotal)}${o.discount ? " · Descuento −" + money(o.discount) + " (" + esc(o.coupon) + ")" : ""} · Envío ${money(o.shipping || 0)}<br><b style="font-size:1.3rem;font-family:var(--serif)">Total ${money(o.total)}</b></div>
${o.notes ? `<p class="note">Notas: ${esc(o.notes)}</p>` : ""}<div class="tools"><select class="in" id="os" style="max-width:200px">${STAT.map(s => `<option ${o.status === s ? "selected" : ""}>${s}</option>`).join("")}</select><button class="btn" id="osv">Guardar estado</button>${wl ? `<a class="btn wa" target="_blank" rel="noopener" href="${wl}">WhatsApp cliente</a>` : ""}<button class="btn ghost" onclick="window.print()">Imprimir</button></div>
<p style="font-size:.82rem;color:var(--mute)">${o.stockApplied ? "Stock ya descontado." : "Al pasar a «pagado» o posterior se descuenta el stock automáticamente."}</p>`);
  $("#osv").onclick = async () => { const ns = $("#os").value; o.status = ns;
    if (!o.stockApplied && ["pagado", "en confección", "enviado", "entregado"].includes(ns)) { for (const it of o.items) { const p = P.find(x => x.id === it.pid); if (p && !p.madeToMeasure && p.stock && it.size in p.stock) { p.stock[it.size] = Math.max(0, (+p.stock[it.size] || 0) - it.qty); await NB.save("products", p); } } o.stockApplied = true; }
    if (o.stockApplied && ns === "cancelado") { for (const it of o.items) { const p = P.find(x => x.id === it.pid); if (p && !p.madeToMeasure && p.stock && it.size in p.stock) { p.stock[it.size] = (+p.stock[it.size] || 0) + it.qty; await NB.save("products", p); } } o.stockApplied = false; }
    await NB.save("orders", o); closeM(); await refresh(); toast("Pedido actualizado"); };
}

/* ---------- citas / clientes ---------- */
views.citas = () => { mn(`<h1>Citas</h1><div class="box"><table class="tb"><tr><th>Cliente</th><th>Tipo</th><th>Fecha</th><th>Notas</th><th>Estado</th></tr>${AP.map(a => `<tr><td>${esc(a.name)}<br><small>${esc(a.phone)} ${esc(a.email || "")}</small></td><td>${esc(a.type)}</td><td>${esc(a.date)}<br><small>${esc(a.slot)}</small></td><td>${esc(a.notes || "")}</td><td><select class="in" data-ap="${esc(a.id)}" style="padding:4px 8px">${["pendiente", "confirmada", "realizada", "cancelada"].map(s => `<option ${a.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></td></tr>`).join("") || '<tr><td colspan="5">Sin citas.</td></tr>'}</table></div>`);
  $$("[data-ap]").forEach(s => s.onchange = async () => { const a = AP.find(x => x.id === s.dataset.ap); a.status = s.value; await NB.save("appointments", a); toast("Cita actualizada"); }); };
views.clientes = () => { mn(`<h1>Suscriptores y contactos</h1><div class="tools"><button class="btn ghost" id="exl">Exportar CSV</button></div><div class="box"><table class="tb"><tr><th>Tipo</th><th>Contacto</th><th>Mensaje</th><th>Fecha</th></tr>${LD.map(l => `<tr><td>${esc(l.type)}</td><td>${esc(l.email || l.contact || "")} ${esc(l.name || "")}</td><td>${esc(l.msg || "")}</td><td>${fdate(l.createdAt)}</td></tr>`).join("") || '<tr><td colspan="4">Aún no hay registros.</td></tr>'}</table></div>`);
  $("#exl").onclick = () => dl("contactos.csv", csv([["Tipo", "Contacto", "Nombre", "Mensaje", "Fecha"]].concat(LD.map(l => [l.type, l.email || l.contact, l.name, l.msg, l.createdAt]))), "text/csv"); };

/* ---------- reels y videos ---------- */
const kindOf = (u) => /instagram\.com/.test(u) ? "instagram" : /youtu\.?be/.test(u) ? "youtube" : /vimeo\.com/.test(u) ? "vimeo" : "video";
views.medios = () => { mn(`<h1>Reels y videos</h1><p style="color:var(--mute);max-width:70ch">Pega el enlace de un <b>reel de Instagram</b> (público), un video de <b>YouTube/Vimeo</b> o un <b>MP4</b>. Los reels aparecen en la portada y en «Reels &amp; Film»; el video con ubicación «Film» es el principal del atelier.</p>
<div class="tools"><button class="btn" id="nm">+ Añadir reel / video</button></div><div class="box"><table class="tb"><tr><th></th><th>Título</th><th>Tipo</th><th>Ubicación</th><th>Orden</th><th></th></tr>${MD.sort((a, b) => (a.order || 99) - (b.order || 99)).map(m => `<tr><td>${m.poster ? `<img src="${esc(m.poster)}" alt="">` : ""}</td><td><b>${esc(m.title)}</b><br><small>${esc(m.src)}</small></td><td>${esc(m.kind)}</td><td>${esc(m.placement || "reel")}</td><td>${m.order || ""}</td><td style="white-space:nowrap"><button class="btn ghost sm" data-me="${esc(m.id)}">Editar</button> <button class="btn ghost sm" data-md="${esc(m.id)}">×</button></td></tr>`).join("") || '<tr><td colspan="6">Sin contenido.</td></tr>'}</table></div>`);
  $("#nm").onclick = () => mediaForm(); $$("[data-me]").forEach(b => b.onclick = () => mediaForm(MD.find(m => m.id === b.dataset.me))); $$("[data-md]").forEach(b => b.onclick = async () => { if (confirm("¿Eliminar?")) { await NB.remove("media", b.dataset.md); await refresh(); } }); };
function mediaForm(m) {
  m = m ? Object.assign({}, m) : { id: NB.uid("med"), published: true, placement: "reel", order: MD.length + 1, products: [] };
  modal(`<h2 style="font-size:1.8rem;margin-bottom:14px">${m.title ? "Editar" : "Añadir"} reel / video</h2><form id="mf" class="fg"><div class="fl full"><label>Enlace (Instagram, YouTube, Vimeo o MP4)</label><input class="in" name="src" required value="${esc(m.src)}" placeholder="https://www.instagram.com/reel/XXXXXXXX/">${NB.remote ? `<input type="file" id="vf" accept="video/mp4,video/webm" style="margin-top:8px"><small>o sube un MP4 (máx. 50 MB)</small>` : ""}</div>
<div class="fl full"><label>Título</label><input class="in" name="title" required value="${esc(m.title)}"></div><div class="fl full"><label>Descripción</label><textarea class="in" name="caption" rows="2">${esc(m.caption)}</textarea></div>
<div class="fl"><label>Ubicación</label><select class="in" name="placement"><option value="reel" ${m.placement === "reel" ? "selected" : ""}>Reels</option><option value="film" ${m.placement === "film" ? "selected" : ""}>Film principal</option></select></div><div class="fl"><label>Orden</label><input class="in" type="number" name="order" value="${m.order || 1}"></div>
<div class="fl full"><label>Portada (recomendado para Instagram)</label><div class="imgs">${m.poster ? `<div><img src="${esc(m.poster)}" alt=""></div>` : ""}</div><input type="file" id="pf" accept="image/*"><input class="in" name="poster" value="${/^data:/.test(m.poster || "") ? "" : esc(m.poster)}" placeholder="o URL de la portada" style="margin-top:6px"></div>
<div class="fl full"><label>Productos que aparecen (SKU separados por coma)</label><input class="in" name="skus" value="${esc((m.products || []).map(id => (P.find(p => p.id === id) || {}).sku).filter(Boolean).join(", "))}"></div>
<div class="fl full chk"><label><input type="checkbox" name="published" ${m.published !== false ? "checked" : ""}> Publicado</label></div><div class="full"><button class="btn">Guardar</button></div></form>`);
  const f = $("#mf"); let posterData = null;
  $("#pf").onchange = async (e) => { if (e.target.files[0]) { posterData = await uploadImage(e.target.files[0]); toast("Portada lista"); } };
  const vf = $("#vf"); if (vf) vf.onchange = async (e) => { try { toast("Subiendo…"); f.src.value = await storageUpload(e.target.files[0], false); toast("Video subido"); } catch (err) { toast(err.message); } };
  f.onsubmit = async (e) => { e.preventDefault(); const skus = f.skus.value.split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
    Object.assign(m, { src: f.src.value.trim(), kind: kindOf(f.src.value), title: f.title.value.trim(), caption: f.caption.value.trim(), placement: f.placement.value, order: +f.order.value || 1, poster: posterData || f.poster.value.trim() || m.poster || "", products: P.filter(p => skus.includes((p.sku || "").toLowerCase())).map(p => p.id), published: f.published.checked, demo: false });
    try { await NB.save("media", m); closeM(); await refresh(); toast("Guardado"); } catch (err) { toast(err.message); } };
}

/* ---------- ajustes ---------- */
views.ajustes = () => {
  const b = ST.brand, s = ST.shop, c = Object.entries(s.coupons || {}).map(([k, v]) => k + "=" + v).join("\n");
  const I = (id, l, v, ph) => `<div class="fl"><label for="${id}">${l}</label><input class="in" id="${id}" value="${esc(v)}" placeholder="${esc(ph || "")}"></div>`;
  mn(`<h1>Ajustes</h1><form id="sf"><h2>Negocio</h2><div class="fg">${I("s_name", "Nombre comercial", b.name)}${I("s_legal", "Razón social", b.legal)}${I("s_nit", "NIT", b.nit, "Obligatorio en tiendas online")}${I("s_addr", "Dirección del atelier", b.address)}${I("s_hours", "Horario", b.hours)}${I("s_email", "Correo", b.email)}${I("s_wa", "WhatsApp (solo dígitos, con 57)", b.whatsapp, "573001234567")}${I("s_ig", "Instagram (sin @)", b.instagram)}${I("s_fb", "Facebook (URL)", b.facebook)}${I("s_tt", "TikTok (sin @)", b.tiktok)}<div class="fl full"><label for="s_bio">Biografía de la fundadora (se muestra en la portada)</label><textarea class="in" id="s_bio" rows="3">${esc(ST.founderBio || "")}</textarea></div></div>
<h2>Tienda y envíos</h2><div class="fg">${I("s_free", "Envío gratis desde (COP)", s.freeShippingFrom)}${I("s_flat", "Envío nacional (COP)", s.shippingFlat)}${I("s_ctg", "Envío Cartagena (COP)", s.shippingCartagena)}${I("s_low", "Alerta de stock bajo", s.lowStock)}<div class="fl full"><label for="s_cp">Cupones (uno por línea: CODIGO=porcentaje)</label><textarea class="in" id="s_cp" rows="3">${esc(c)}</textarea></div>${I("s_pl", "Enlace de pago en línea (Wompi, Mercado Pago, ePayco)", s.paymentLink, "https://checkout.wompi.co/l/XXXX")}${I("s_pll", "Texto del botón de pago", s.paymentLabel)}</div>
<h2>Naisa Style</h2><div class="fg">${I("s_nsu", "URL de la app", ST.naisaStyle.url, "https://tu-app.vercel.app")}${I("s_nsn", "Nombre", ST.naisaStyle.name)}</div>
<h2>Analítica</h2><div class="fg">${I("s_ga", "Google Analytics 4 (G-XXXX)", ST.analytics.ga4)}${I("s_px", "Meta Pixel ID", ST.analytics.metaPixel)}</div><p style="margin-top:20px"><button class="btn">Guardar ajustes</button></p></form>
<h2>Datos y respaldo</h2><div class="tools"><button class="btn ghost" id="bk">Descargar respaldo (JSON)</button><label class="btn ghost" style="cursor:pointer">Restaurar respaldo<input type="file" id="rs" accept="application/json" hidden></label>${NB.remote ? `<button class="btn ghost" id="ld">Cargar datos de ejemplo</button>` : `<button class="btn ghost" id="rst">Restablecer datos locales</button>`}</div>
${!NB.remote ? `<h2>Cambiar PIN</h2><form id="pn" class="tools"><input class="in" type="password" id="np1" placeholder="Nuevo PIN (mín. 6)" minlength="6" required><button class="btn ghost">Cambiar</button></form>` : ""}`);
  $("#sf").onsubmit = async (e) => { e.preventDefault(); const v = (id) => $("#" + id).value.trim(), cp = {}; v("s_cp").split("\n").forEach(l => { const [k, n] = l.split("="); if (k && +n) cp[k.trim().toUpperCase()] = +n; });
    const n = { founderBio: $("#s_bio").value.trim(), brand: { name: v("s_name"), legal: v("s_legal"), nit: v("s_nit"), address: v("s_addr"), hours: v("s_hours"), email: v("s_email"), whatsapp: v("s_wa").replace(/\D/g, ""), instagram: v("s_ig").replace("@", ""), facebook: v("s_fb"), tiktok: v("s_tt").replace("@", "") }, shop: { freeShippingFrom: +v("s_free") || 0, shippingFlat: +v("s_flat") || 0, shippingCartagena: +v("s_ctg") || 0, lowStock: +v("s_low") || 3, coupons: cp, paymentLink: v("s_pl"), paymentLabel: v("s_pll") }, naisaStyle: { url: v("s_nsu"), name: v("s_nsn") || "Naisa Style" }, analytics: { ga4: v("s_ga"), metaPixel: v("s_px") } };
    try { await NB.saveSettings(n); ST = await NB.getSettings(); toast("Ajustes guardados"); } catch (err) { toast(err.message); } };
  $("#bk").onclick = async () => dl("respaldo-boutique-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(await NB.exportAll(), null, 1), "application/json");
  $("#rs").onchange = async (e) => { try { await NB.importAll(JSON.parse(await e.target.files[0].text())); await refresh(); toast("Respaldo restaurado"); } catch (err) { toast("Archivo inválido"); } };
  const ld = $("#ld"); if (ld) ld.onclick = async () => { for (const p of NB_SEED.products) await NB.save("products", Object.assign({}, p)); for (const m of NB_SEED.media) await NB.save("media", Object.assign({}, m)); await refresh(); toast("Datos de ejemplo cargados"); };
  const rst = $("#rst"); if (rst) rst.onclick = () => { if (confirm("Se borrarán productos, pedidos y ajustes de ESTE navegador. ¿Continuar?")) { NB.wipeLocal(); location.reload(); } };
  const pn = $("#pn"); if (pn) pn.onsubmit = async (e) => { e.preventDefault(); await NB.setPin($("#np1").value); toast("PIN actualizado"); e.target.reset(); };
};

/* arranque */
if (NB.isAdmin()) start(); else login();
})();
