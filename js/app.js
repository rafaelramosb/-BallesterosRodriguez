/* Tienda — Boutique Ballesteros Rodríguez · SPA con rutas por hash */
(function () {
"use strict";
const { esc, money } = NB;
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const jget = (k, d) => { try { return JSON.parse(localStorage.getItem("nbs_" + k)) || d; } catch (e) { return d; } };
const jset = (k, v) => { try { localStorage.setItem("nbs_" + k, JSON.stringify(v)); } catch (e) {} };
let ST = {}, P = [], M = [], PG = [], cart = jget("cart", []), favs = jget("favs", []), coupon = jget("coupon", null);
const SEED = window.NB_SEED;
const IC = { truck: '<svg viewBox="0 0 24 24"><path d="M2 6h12v10H2zM14 10h4l4 3v3h-8"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>', leaf: '<svg viewBox="0 0 24 24"><path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15"/><path d="M5 19c3-5 6-8 10-10"/></svg>', hand: '<svg viewBox="0 0 24 24"><path d="M6 12V6a1.5 1.5 0 0 1 3 0v5m0-6a1.5 1.5 0 0 1 3 0v6m0-5a1.5 1.5 0 0 1 3 0v6m0-3a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-7 7c-3 0-4-1-6-4l-2-3a1.5 1.5 0 0 1 2-2l2 2"/></svg>', ruler: '<svg viewBox="0 0 24 24"><path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2m1-5 2 2m1-5 2 2"/></svg>', play: '<svg viewBox="0 0 24 24"><path d="M6 4v16l14-8z"/></svg>', heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>' };

/* ---------- utilidades ---------- */
const wa = (t) => ST.brand.whatsapp ? "https://wa.me/" + ST.brand.whatsapp.replace(/\D/g, "") + "?text=" + encodeURIComponent(t) : "";
const total = (p) => p.madeToMeasure ? 99 : Object.values(p.stock || {}).reduce((a, b) => a + (+b || 0), 0);
const pimg = (p, i) => (p.images && p.images[i || 0]) || "assets/logo-br.jpg";
const skc = (u) => /boceto|logo/.test(u) ? " sk" : "";
const byId = (id) => P.find(p => p.id === id);
const lineName = (k) => (SEED.lines[k] || { name: k }).name;
let tt; const toast = (m) => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2800); };
const track = (ev, d) => { try { window.gtag && gtag("event", ev, d); window.fbq && fbq("track", ev === "purchase" ? "Purchase" : ev === "add_to_cart" ? "AddToCart" : "ViewContent", d && d.value ? { value: d.value, currency: "COP" } : {}); } catch (e) {} };
const isCtg = (c) => /cartagena/i.test((c || "").normalize("NFD").replace(/[\u0300-\u036f]/g, ""));

/* ---------- apariencia editable (Admin → Apariencia / Menú) ---------- */
const md = (s) => String(s || "").split(/\n{2,}/).map(b => { b = b.trim(); if (!b) return ""; if (/^# /.test(b)) return "<h2>" + esc(b.slice(2)) + "</h2>"; if (/^## /.test(b)) return "<h3>" + esc(b.slice(3)) + "</h3>"; if (/^- /m.test(b)) return "<ul>" + b.split("\n").filter(l => /^- /.test(l)).map(l => "<li>" + esc(l.slice(2)) + "</li>").join("") + "</ul>"; return "<p>" + esc(b).replace(/\n/g, "<br>").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>") + "</p>"; }).join("");
const em = (s) => esc(s).replace(/\*(.+?)\*/g, "<em>$1</em>");
const routeOf = (h) => { const x = String(h).replace(/^#\/?/, ""); return /linea=medida/.test(x) ? "medida" : x.split(/[/?]/)[0]; };
const safeHref = (h) => /^(#|https?:\/\/|mailto:|tel:)/i.test(h) ? h : "#/";
function applySite() {
  const S = ST.site || {}; NB.applyTheme(S);
  const logo = S.logo || "assets/logo-br.jpg";
  $$(".logo img").forEach(i => { i.src = logo; i.style.mixBlendMode = S.logoBlend === false ? "normal" : ""; });
  const lb = $(".nav .logo b"); if (lb) lb.textContent = S.logoTitle || ST.brand.name; const ls = $(".nav .logo small"); if (ls) ls.textContent = S.logoSub || "";
  const fav = $('link[rel="icon"]'); if (fav) fav.href = logo;
  const items = (S.menu || []).filter(m => m.header !== false);
  $("#menu").innerHTML = items.map(m => `<a href="${esc(safeHref(m.href))}" data-r="${esc(routeOf(m.href))}"${/^https?:/i.test(m.href) || m.newTab ? ' target="_blank" rel="noopener"' : ""}>${esc(m.label)}</a>`).join("");
  $("#announce").textContent = S.announce || ("Envío gratis desde " + money(ST.shop.freeShippingFrom) + " · Hecho a mano en Cartagena · Empaque zero-waste");
}

/* ---------- carga ---------- */
async function load() {
  ST = await NB.getSettings();
  await NB.ensureSeed();
  PG = (await NB.list("pages")).filter(p => p.published !== false);
  P = (await NB.list("products")).filter(p => p.published !== false);
  M = (await NB.list("media")).filter(m => m.published !== false).sort((a, b) => (a.order || 99) - (b.order || 99));
}

/* ---------- componentes ---------- */
function pc(p) {
  const t = total(p), f = favs.includes(p.id), disc = p.compare > p.price ? Math.round((1 - p.price / p.compare) * 100) : 0;
  const bd = [p.isNew && '<span class="bg g">Nuevo</span>', p.unique && '<span class="bg t">Pieza única</span>', p.madeToMeasure && '<span class="bg d">A medida</span>', disc && '<span class="bg t">−' + disc + '%</span>', t <= 0 && '<span class="bg">Agotado</span>'].filter(Boolean).join("");
  const i2 = p.images && p.images[1];
  return `<article class="pc"><div class="im"><a href="#/producto/${esc(p.id)}" aria-label="${esc(p.name)}" style="display:block;height:100%"><img class="${skc(pimg(p))}" src="${esc(pimg(p))}" alt="${esc(p.name)}" loading="lazy">${i2 ? `<img class="${skc(i2)}" src="${esc(i2)}" alt="" loading="lazy">` : ""}</a>
  <div class="bd">${bd}</div><button class="fav ${f ? "on" : ""}" data-act="fav" data-id="${esc(p.id)}" aria-label="Favorito" aria-pressed="${f}">${IC.heart}</button>
  ${t > 0 && !p.madeToMeasure && p.sizes.length ? `<a class="btn sm block quick" href="#/producto/${esc(p.id)}">Elegir talla</a>` : ""}</div>
  <div class="info"><span class="cat">${esc(lineName(p.line))}</span><h3><a href="#/producto/${esc(p.id)}">${esc(p.name)}</a></h3><div class="pr">${money(p.price)}${p.compare > p.price ? `<s>${money(p.compare)}</s>` : ""}</div></div></article>`;
}
const grid = (arr) => arr.length ? `<div class="grid">${arr.map(pc).join("")}</div>` : `<div class="empty"><h3>Aún no hay productos aquí</h3><p>Pronto publicaremos nuevas piezas. <a href="#/citas" style="text-decoration:underline">Agenda tu cita</a> y diseñamos la tuya.</p></div>`;
const head = (eb, h, sub, link) => `<div class="head"><div><span class="eyebrow">${eb}</span><h2>${h}</h2>${sub ? `<p class="lead" style="margin-top:10px">${sub}</p>` : ""}</div>${link || ""}</div>`;

function mediaCard(m) {
  const ig = m.kind === "instagram";
  const cover = m.poster ? `<img src="${esc(m.poster)}" alt="${esc(m.title)}" loading="lazy">` : (m.kind === "video" && m.src ? `<video src="${esc(m.src)}#t=0.5" muted playsinline preload="metadata"></video>` : `<div style="height:100%;background:linear-gradient(135deg,var(--navy),var(--terra))"></div>`);
  return `<div class="reel" tabindex="0" role="button" data-act="play" data-id="${esc(m.id)}" aria-label="Ver ${esc(m.title)}">${cover}${ig ? '<span class="ig">INSTAGRAM</span>' : ""}<span class="pl">${IC.play}</span><div class="rc"><b>${esc(m.title)}</b>${m.caption ? "<br>" + esc(m.caption).slice(0, 80) : ""}</div></div>`;
}
function embed(m, auto) {
  const s = m.src || "";
  if (m.kind === "instagram") { const id = (s.match(/instagram\.com\/(?:[\w.]+\/)?(?:reels?|p|tv)\/([\w-]+)/) || [])[1]; return id ? `<iframe class="igframe" src="https://www.instagram.com/reel/${id}/embed" allowfullscreen loading="lazy" title="${esc(m.title)}"></iframe><p style="text-align:center;margin-top:12px"><a class="btn ghost sm" target="_blank" rel="noopener" href="${esc(s)}">Ver en Instagram</a></p>` : `<p>Enlace de Instagram no válido.</p>`; }
  if (m.kind === "youtube") { const id = (s.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/) || [])[1]; return `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=${auto ? 1 : 0}&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="${esc(m.title)}" style="aspect-ratio:${m.placement === "reel" ? "9/16" : "16/9"};width:100%;border:0;border-radius:14px"></iframe>`; }
  if (m.kind === "vimeo") { const id = (s.match(/vimeo\.com\/(?:video\/)?(\d+)/) || [])[1]; return `<iframe src="https://player.vimeo.com/video/${id}?autoplay=${auto ? 1 : 0}" allow="autoplay; fullscreen" allowfullscreen title="${esc(m.title)}" style="aspect-ratio:16/9;width:100%;border:0;border-radius:14px"></iframe>`; }
  return `<video src="${esc(s)}" ${m.poster ? `poster="${esc(m.poster)}"` : ""} controls ${auto ? "autoplay" : ""} playsinline style="width:100%;max-height:80vh;border-radius:14px;background:#000"></video>`;
}
function film() {
  const m = M.find(x => x.placement === "film") || M.find(x => x.kind !== "instagram");
  if (!m) return "";
  return `<div class="film" id="filmBox">${m.kind === "video" ? `<video src="${esc(m.src)}" poster="${esc(m.poster || "")}" muted loop playsinline preload="metadata"></video>` : (m.poster ? `<img src="${esc(m.poster)}" alt="" style="width:100%;height:100%;object-fit:cover">` : "")}
  <div class="playov" data-act="play" data-id="${esc(m.id)}" tabindex="0" role="button" aria-label="Reproducir ${esc(m.title)}"><span>${IC.play}</span></div><div class="filmcap"><h3>${esc(m.title)}</h3><p>${esc(m.caption || "")}</p></div></div>`;
}

/* ---------- páginas ---------- */
const pages = {};
pages.home = () => {
  const feat = P.filter(p => p.featured).slice(0, 8), news = P.filter(p => p.isNew).slice(0, 4);
  const reels = M.filter(m => m.placement === "reel" || m.kind === "instagram");
  const L = SEED.lines, HR = Object.assign({}, (window.NB_CONFIG.site || {}).hero, (ST.site || {}).hero);
  return `
<section class="hero"><div class="wrap"><div class="reveal"><span class="eyebrow">${esc(HR.eyebrow || "Colección " + ST.brand.author + " · Cartagena de Indias")}</span>
<h1>${em(HR.title)}</h1><p>${esc(HR.text)}</p>
<div class="ctas"><a class="btn" href="#/tienda">${esc(HR.cta1)}</a><a class="btn ghost" href="#/citas">${esc(HR.cta2)}</a></div></div>
<div class="herowrap reveal"><div class="arch"><img src="${esc(HR.image)}" alt="Colección ${esc(ST.brand.author)}" fetchpriority="high"></div><div class="stamp">Hecho a mano<br>en el Caribe</div>
<div class="tagc"><img src="assets/label-nc.jpg" alt=""><div><b>${esc(ST.brand.author)}</b><span>Alta costura de autor</span></div></div></div></div>
<div class="wrap"><div class="trust"><div>${IC.hand}<p><b>Hecho a mano</b><span>Atelier en Cartagena</span></p></div><div>${IC.leaf}<p><b>Moda circular</b><span>Empaque zero-waste</span></p></div><div>${IC.ruler}<p><b>A tu medida</b><span>Pruebas presenciales</span></p></div><div>${IC.truck}<p><b>Envíos a Colombia</b><span>Gratis desde ${money(ST.shop.freeShippingFrom)}</span></p></div></div></div></section>

<section class="sec"><div class="wrap">${head("Nuestras líneas", "Tres maneras de vestir con propósito")}
<div class="lines reveal">${Object.entries(L).map(([k, l]) => `<a class="lcard ${/boceto/.test(l.img) ? "sketch" : ""}" href="#/tienda?linea=${k}"><img src="${l.img}" alt="${esc(l.name)}" loading="lazy"><div class="lov"><small>${esc(l.sub)}</small><h3>${esc(l.name)}</h3><p>${esc(l.desc)}</p><span class="go">Ver colección</span></div></a>`).join("")}</div></div></section>

<section class="sec alt"><div class="wrap">${head("Selección del atelier", "Piezas destacadas", "", '<a class="btn ghost sm" href="#/tienda">Ver toda la tienda</a>')}<div class="reveal">${grid(feat.length ? feat : P.slice(0, 8))}</div></div></section>

${M.length ? `<section class="sec"><div class="wrap">${head("Detrás de cada prenda", "El atelier en movimiento", "Del patronaje al último bordado: así nace cada pieza de la colección.")}<div class="reveal">${film()}</div></div></section>` : ""}

<section class="sec alt"><div class="wrap two"><div class="photo reveal" style="aspect-ratio:4/5"><img src="assets/fundadora-retrato.jpg" alt="${esc(ST.brand.author)}, fundadora" loading="lazy"></div>
<div class="reveal"><span class="eyebrow">La fundadora</span><h2>${esc(ST.brand.author)}</h2><p class="lead" style="margin:16px 0">${esc(ST.founderBio || "Innovación en confección, tradición familiar y sostenibilidad. Naisa Cristina diseña alta costura de autor con alma caribeña: patronaje exclusivo, tejidos nobles y el saber hacer familiar al servicio de una moda más consciente.")}</p>
<div class="sig">${esc(ST.brand.author)}</div><div class="mat"><span>Lino puro</span><span>Sedas naturales</span><span>Encajes</span><span>Bordado a mano</span><span>Botones recuperados</span><span>Deadstock</span></div><p style="margin-top:26px"><a class="btn" href="#/atelier">Conoce el atelier</a></p></div></div></section>

${reels.length ? `<section class="sec"><div class="wrap">${head("Reels", "Lo último en nuestras tiendas", "Novedades, llegadas y detalles de la boutique física.", `<a class="btn ghost sm" href="#/reels">Ver todos</a>`)}<div class="reels">${reels.map(mediaCard).join("")}</div>${ST.brand.instagram ? `<p style="margin-top:18px"><a class="btn gold sm" target="_blank" rel="noopener" href="https://instagram.com/${esc(ST.brand.instagram)}">Síguenos @${esc(ST.brand.instagram)}</a></p>` : ""}</div></section>` : ""}

<section class="sec navy"><div class="wrap two"><div class="reveal"><span class="eyebrow">${esc(ST.naisaStyle.name)}</span><h2>Tu asesora de imagen, siempre contigo</h2><p class="lead" style="margin:16px 0">${esc(ST.naisaStyle.name)} es nuestra app de asesoría de imagen: te ayuda a descubrir qué te favorece y a armar looks para cada ocasión con las piezas de la boutique.</p>
<div class="feat"><div><i>1</i><span>Recomendaciones según tu estilo, ocasión y presupuesto.</span></div><div><i>2</i><span>Looks conectados con el catálogo real de la tienda.</span></div><div><i>3</i><span>Asesoría presencial por cita en el atelier de Cartagena.</span></div></div>
<a class="btn gold" href="#/naisa-style">Descubrir ${esc(ST.naisaStyle.name)}</a></div>${quiz(true)}</div></section>

${news.length ? `<section class="sec"><div class="wrap">${head("Recién llegado", "Novedades")}<div class="reveal">${grid(news)}</div></div></section>` : ""}

<section class="sec alt"><div class="wrap">${head("Experiencia boutique", "Más que comprar: vivir la marca")}<div class="steps reveal"><div class="step"><h3>Asesoría por cita</h3><p>Estilismo personalizado en el atelier antes de decidir tu prenda.</p></div><div class="step"><h3>Diseño y patronaje</h3><p>Patronaje exclusivo sobre maniquí, a tus medidas.</p></div><div class="step"><h3>Pruebas presenciales</h3><p>Ajustes hasta lograr el calce perfecto.</p></div><div class="step"><h3>Empaque consciente</h3><p>Tela reutilizable y papel semilla. Cero desperdicio.</p></div></div></div></section>

<section class="sec"><div class="wrap two"><div class="reveal"><span class="eyebrow">Boletín</span><h2>Entra al círculo ${esc(ST.brand.author)}</h2><p class="lead" style="margin:14px 0 22px">Lanzamientos, colecciones limitadas y 10% de bienvenida con el código <b>BIENVENIDA10</b>.</p>
<form class="news" data-form="news"><input class="in" type="email" required placeholder="tu@correo.com" aria-label="Correo"><button class="btn">Suscribirme</button></form></div>
<div class="faq reveal">${faq()}</div></div></section>`;
};
function faq() {
  return `<details><summary>¿Cuánto tarda una pieza a medida?</summary><p>Entre 3 y 4 semanas según el diseño: toma de medidas, patronaje, primera prueba, ajustes y entrega.</p></details>
<details><summary>¿Hacen envíos a todo el país?</summary><p>Sí. Envío gratis desde ${money(ST.shop.freeShippingFrom)}. En Cartagena también puedes recoger en el atelier.</p></details>
<details><summary>¿Puedo cambiar una prenda?</summary><p>Sí, en prendas de colección con etiquetas. Las prendas a medida no tienen cambio por ser personalizadas. <a href="#/politicas/cambios" style="text-decoration:underline">Ver política</a>.</p></details>
<details><summary>¿Cómo pago?</summary><p>Coordinamos el pago por WhatsApp${ST.shop.paymentLink ? " o puedes pagar en línea con tarjeta, PSE o Nequi" : ""}. También puedes pagar en el atelier.</p></details>`;
}

pages.tienda = (q) => {
  const f = { linea: q.get("linea") || "", cat: q.get("cat") || "", talla: q.get("talla") || "", precio: q.get("precio") || "", q: (q.get("q") || "").toLowerCase(), disp: q.get("disp") === "1", sort: q.get("sort") || "rel" };
  let arr = P.filter(p => (!f.linea || p.line === f.linea) && (!f.cat || p.category === f.cat) && (!f.talla || (p.sizes || []).includes(f.talla)) && (!f.disp || total(p) > 0) &&
    (!f.q || (p.name + " " + p.category + " " + (p.tags || []).join(" ") + " " + p.desc).toLowerCase().includes(f.q)) &&
    (!f.precio || (f.precio === "1" ? p.price < 200000 : f.precio === "2" ? p.price >= 200000 && p.price < 450000 : p.price >= 450000)));
  const s = { new: (a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0), asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price };
  if (s[f.sort]) arr.sort(s[f.sort]);
  const cats = [...new Set(P.map(p => p.category))].filter(Boolean), sizes = [...new Set(P.flatMap(p => p.sizes || []))];
  const url = (o) => { const n = Object.assign({}, f, o), u = new URLSearchParams(); for (const k in n) if (n[k] && n[k] !== "rel") u.set(k, n[k] === true ? "1" : n[k]); const s = u.toString(); return "#/tienda" + (s ? "?" + s : ""); };
  const chip = (lab, key, val) => `<a class="chip ${f[key] === val ? "on" : ""}" href="${url({ [key]: f[key] === val ? "" : val })}">${esc(lab)}</a>`;
  return `<div class="wrap"><div class="crumbs"><a href="#/">Inicio</a> / Tienda${f.linea ? " / " + esc(lineName(f.linea)) : ""}</div>
<div style="padding-top:18px"><h1 style="font-size:clamp(2.2rem,5vw,3.6rem)">${f.linea ? esc(lineName(f.linea)) : "Tienda"}</h1>${f.linea ? `<p class="lead" style="margin-top:8px">${esc(SEED.lines[f.linea].desc)}</p>` : ""}</div>
<div class="shop"><aside class="filters" id="filters"><h4>Línea</h4><div class="chips">${Object.entries(SEED.lines).map(([k, l]) => chip(l.name, "linea", k)).join("")}</div>
<h4>Categoría</h4><div class="chips">${cats.map(c => chip(c, "cat", c)).join("")}</div><h4>Talla</h4><div class="chips">${sizes.map(c => chip(c, "talla", c)).join("")}</div>
<h4>Precio</h4><div class="chips">${chip("Hasta $200.000", "precio", "1")}${chip("$200.000 – $450.000", "precio", "2")}${chip("Más de $450.000", "precio", "3")}</div>
<h4>Disponibilidad</h4><div class="chips">${chip("Solo disponibles", "disp", "1")}</div><p style="margin-top:20px"><a href="#/tienda" style="text-decoration:underline;font-size:.88rem">Limpiar filtros</a></p></aside>
<div><div class="bar"><span>${arr.length} producto${arr.length !== 1 ? "s" : ""}</span><div style="display:flex;gap:10px"><button class="btn ghost sm fbtn" data-act="filters">Filtros</button><select id="sortSel" aria-label="Ordenar">${[["rel", "Destacados"], ["new", "Novedades"], ["asc", "Precio: menor a mayor"], ["desc", "Precio: mayor a menor"]].map(([v, l]) => `<option value="${v}" ${f.sort === v ? "selected" : ""}>${l}</option>`).join("")}</select></div></div>
${f.q ? `<p style="margin-bottom:16px">Resultados para “<b>${esc(f.q)}</b>”</p>` : ""}${grid(arr)}</div></div></div>`;
};

pages.producto = (id) => {
  const p = byId(id); if (!p) return `<div class="wrap empty"><h3>Producto no encontrado</h3><a class="btn" href="#/tienda">Volver a la tienda</a></div>`;
  document.title = p.name + " · " + ST.brand.name;
  ldProduct(p); track("view_item", { items: [{ item_id: p.sku, item_name: p.name, price: p.price }] });
  const t = total(p), mtm = p.madeToMeasure, rel = P.filter(x => x.id !== p.id && (x.line === p.line || (x.tags || []).some(g => (p.tags || []).includes(g)))).slice(0, 4);
  const sizes = (p.sizes || []).map(s => { const st = mtm ? 99 : (+(p.stock || {})[s] || 0); return `<button class="sz ${st <= 0 ? "out" : ""}" data-act="size" data-s="${esc(s)}" ${st <= 0 ? "disabled" : ""}>${esc(s)}</button>`; }).join("");
  const low = !mtm && t > 0 && t <= (ST.shop.lowStock || 3);
  return `<div class="wrap"><div class="crumbs"><a href="#/">Inicio</a> / <a href="#/tienda?linea=${esc(p.line)}">${esc(lineName(p.line))}</a> / ${esc(p.name)}</div>
<div class="pdp"><div class="gal"><div class="thumbs">${(p.images || []).map((u, i) => `<button class="${i ? "" : "on"}" data-act="thumb" data-i="${i}" aria-label="Imagen ${i + 1}"><img class="${skc(u)}" src="${esc(u)}" alt=""></button>`).join("")}</div><div class="mainim" data-act="zoom"><img id="mainImg" class="${skc(pimg(p))}" src="${esc(pimg(p))}" alt="${esc(p.name)}"></div></div>
<div><span class="eyebrow">${esc(lineName(p.line))} · ${esc(p.category)}</span><h1 style="font-size:clamp(2rem,4vw,3rem)">${esc(p.name)}</h1>
<div class="price">${money(p.price)}${p.compare > p.price ? `<s>${money(p.compare)}</s>` : ""}</div><small style="color:var(--mute)">SKU ${esc(p.sku || "—")} · IVA incluido</small>
<p style="margin:18px 0;color:var(--mute)">${esc(p.desc)}</p>
${mtm ? `<div class="note"><b>Diseño a medida.</b> Se confecciona para ti en ${esc(String(p.leadDays || 21))} días aprox. Tras tu pedido agendamos la toma de medidas en el atelier de Cartagena. <a href="#/citas" style="text-decoration:underline">Agendar cita</a>.</div>` : ""}
${(p.colors || []).length ? `<div class="opt"><b>Color</b><div class="sizes">${p.colors.map((c, i) => `<button class="sz ${i ? "" : "on"}" data-act="color" data-s="${esc(c)}">${esc(c)}</button>`).join("")}</div></div>` : ""}
<div class="opt"><b>${mtm ? "Talla base" : "Talla"} <a data-act="sizeguide">Guía de tallas</a></b><div class="sizes" id="sizes">${sizes}</div>${low ? `<p class="stock-low" style="margin-top:8px">¡Últimas ${t} unidades!</p>` : ""}${p.unique ? `<p class="stock-low" style="margin-top:8px">Pieza única hecha con materiales recuperados.</p>` : ""}</div>
${mtm ? `<div class="opt"><b>Ocasión y fecha del evento</b><input class="in" id="pnote" placeholder="Ej.: boda el 14 de marzo" style="margin-top:8px"></div>` : ""}
<div class="opt" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div class="qty"><button data-act="qminus" aria-label="Menos">−</button><span id="pq">1</span><button data-act="qplus" aria-label="Más">+</button></div>
<button class="btn" style="flex:1;min-width:200px" data-act="add" data-id="${esc(p.id)}" ${t <= 0 ? "disabled" : ""}>${t <= 0 ? "Agotado" : mtm ? "Encargar a medida" : "Añadir al carrito"}</button>
<button class="fav ${favs.includes(p.id) ? "on" : ""}" style="position:static;border:1px solid var(--line)" data-act="fav" data-id="${esc(p.id)}" aria-label="Favorito">${IC.heart}</button></div>
${wa("Hola, me interesa: " + p.name + " (" + (p.sku || "") + "). ¿Me asesoran?") ? `<a class="btn ghost block" target="_blank" rel="noopener" href="${wa("Hola, me interesa: " + p.name + " (" + (p.sku || "") + "). ¿Me asesoran?")}">Consultar por WhatsApp</a>` : ""}
<div class="acc"><details open><summary>Materiales y detalles</summary><p>${esc(p.materials || "")}</p></details><details><summary>Cuidados</summary><p>${esc(p.care || "")}</p></details><details><summary>Impacto y trazabilidad</summary><p>${esc(p.impact || "Hecho a mano en Cartagena con empaque zero-waste.")}</p></details><details><summary>Envíos y cambios</summary><p>Envío gratis desde ${money(ST.shop.freeShippingFrom)}. ${mtm ? "Las prendas a medida no tienen cambio por ser confeccionadas según tus especificaciones." : "Cambios dentro de los 5 días hábiles siguientes a la entrega, con etiquetas."} <a href="#/politicas/cambios" style="text-decoration:underline">Ver política</a></p></details></div></div></div>
${rel.length ? `<section style="padding-bottom:80px">${head("Combina con", "También te puede gustar")}${grid(rel)}</section>` : ""}</div>`;
};
function ldProduct(p) {
  const o = { "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku, description: p.desc, brand: { "@type": "Brand", name: ST.brand.name }, offers: { "@type": "Offer", priceCurrency: "COP", price: p.price, availability: total(p) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" } };
  if (!/^data:/.test(pimg(p))) o.image = new URL(pimg(p), location.href).href;
  $("#ld").textContent = JSON.stringify(o).replace(/</g, "\\u003c");
}

pages.p = (slug) => { const g = PG.find(x => x.slug === slug); if (!g) return `<div class="wrap" style="padding:80px 24px;text-align:center"><h1>Página no encontrada</h1><p class="lead" style="margin:14px auto 24px">Esta página no existe o ya no está disponible.</p><a class="btn" href="#/">Volver al inicio</a></div>`;
  return `<article class="wrap" style="padding:48px 24px 90px;max-width:820px"><h1 style="font-size:clamp(2.2rem,5vw,3.4rem);margin-bottom:22px">${esc(g.title)}</h1>${g.image ? `<img src="${esc(g.image)}" alt="" style="border-radius:var(--r);margin-bottom:26px;width:100%;max-height:460px;object-fit:cover">` : ""}<div class="rich">${md(g.body)}</div></article>`; };
pages.reels = () => `<div class="wrap" style="padding-top:40px"><span class="eyebrow">Reels &amp; Film</span><h1 style="font-size:clamp(2.2rem,5vw,3.6rem)">El atelier y la boutique, en movimiento</h1><p class="lead" style="margin:12px 0 34px">Novedades de la tienda física, procesos de confección y detalles hechos a mano.</p>
${M.some(m => m.placement === "film") ? film() : ""}<div style="margin-top:44px">${M.length ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">${M.map(m => `<div style="display:grid">${mediaCard(m).replace('class="reel"', 'class="reel" style="flex:none"')}</div>`).join("")}</div>` : `<div class="empty"><h3>Próximamente</h3><p>Muy pronto publicaremos nuestros reels.</p></div>`}</div>
${ST.brand.instagram ? `<p style="margin:34px 0 80px;text-align:center"><a class="btn gold" target="_blank" rel="noopener" href="https://instagram.com/${esc(ST.brand.instagram)}">Seguir @${esc(ST.brand.instagram)} en Instagram</a></p>` : `<div style="height:80px"></div>`}</div>`;

pages.atelier = () => `<div class="wrap" style="padding-top:40px"><div class="two"><div><span class="eyebrow">El atelier · Cartagena de Indias</span><h1 style="font-size:clamp(2.4rem,5vw,4rem)">Alta costura de autor, con alma caribeña</h1><p class="lead" style="margin:18px 0">${esc(ST.brand.legal)} reúne innovación en confección, tradición familiar y sostenibilidad. Cada colección ${esc(ST.brand.author)} nace en Cartagena, se confecciona a mano y se entrega con trazabilidad.</p><a class="btn" href="#/citas">Agenda tu cita</a></div><div class="photo" style="aspect-ratio:4/3"><img src="assets/fundadora.jpg" alt="${esc(ST.brand.author)} en Cartagena"></div></div></div>
<section class="sec"><div class="wrap">${head("Cuatro líneas, una promesa", "Alta costura con propósito", "Adaptabilidad caribeña y circularidad consciente para el consumidor moderno en Cartagena.")}<div class="steps">
<div class="step"><h3>Prenda Reinventada</h3><p>Moda circular y upcycling: ropa nueva y usada transformada en piezas únicas de patchwork zero-waste.</p></div><div class="step"><h3>Alta Costura a Medida</h3><p>Diseño de autor, patronaje exclusivo sobre maniquí y pruebas presenciales en el atelier.</p></div><div class="step"><h3>Cápsula Resort</h3><p>Prendas combinables y multifuncionales en lino y algodón fresco para clima cálido.</p></div><div class="step"><h3>Experiencia e impacto local</h3><p>Asesoría por cita, empaques zero-waste de tela y papel semilla, empleo local digno y apoyo a artesanas.</p></div></div></div></section>
<section class="sec alt"><div class="wrap two"><div class="photo" style="aspect-ratio:4/5"><img src="assets/etiqueta-lino.jpg" alt="Etiqueta bordada Naisa Cristina sobre lino" loading="lazy"></div><div><span class="eyebrow">Sostenibilidad</span><h2>Cada prenda cuenta su historia</h2><p class="lead" style="margin:16px 0">Trabajamos con lino puro, sedas naturales, encajes, bordado a mano, botones recuperados, patchwork zero-waste y deadstock. Producimos bajo pedido para evitar excedentes y preservamos el saber hacer familiar con comercio justo.</p><div class="mat"><span>Lino puro</span><span>Deadstock</span><span>Botones recuperados</span><span>Papel semilla</span><span>Empleo local</span></div><p style="margin-top:26px"><a class="btn ghost" href="#/tienda?linea=reinventada">Ver Prenda Reinventada</a></p></div></div></section>
<section class="sec"><div class="wrap">${head("Visítanos", "Boutique y atelier")}<div class="two"><div><p class="lead">${esc(ST.brand.address || "Cartagena de Indias, Colombia")}</p><p style="margin:10px 0;color:var(--mute)">${esc(ST.brand.hours)}</p><p style="margin-top:18px"><a class="btn" href="#/citas">Reservar cita</a> ${ST.brand.address ? `<a class="btn ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ST.brand.address + " " + ST.brand.city)}">Cómo llegar</a>` : ""}</p></div><div class="photo" style="aspect-ratio:16/10"><img src="assets/campana-vestido-alma.jpg" alt="" loading="lazy"></div></div></div></section>`;

function quiz(mini) {
  return `<div class="quiz" id="quiz"><h3>Estilista express</h3><p style="color:var(--mute);font-size:.92rem">Responde 3 preguntas y te sugerimos piezas de la boutique.</p>
<div class="q"><b>¿Para qué ocasión?</b><div class="chips" data-q="oc">${[["dia", "Día a día"], ["oficina", "Oficina"], ["resort", "Viaje / playa"], ["boda", "Boda / gala"]].map(([v, l]) => `<button type="button" class="chip" data-act="qz" data-k="oc" data-v="${v}">${l}</button>`).join("")}</div></div>
<div class="q"><b>¿Qué estilo te representa?</b><div class="chips">${[["casual", "Relajado y natural"], ["upcycling", "Consciente / circular"], ["gala", "Elegante y de impacto"]].map(([v, l]) => `<button type="button" class="chip" data-act="qz" data-k="es" data-v="${v}">${l}</button>`).join("")}</div></div>
<div class="q"><b>Presupuesto</b><div class="chips">${[["1", "Hasta $200.000"], ["2", "Hasta $450.000"], ["3", "Sin límite"]].map(([v, l]) => `<button type="button" class="chip" data-act="qz" data-k="pr" data-v="${v}">${l}</button>`).join("")}</div></div>
<button class="btn block" data-act="qzgo">Ver mis recomendaciones</button><div id="qres" style="margin-top:18px"></div></div>`;
}
pages["naisa-style"] = () => { const url = ST.naisaStyle.url, nm = esc(ST.naisaStyle.name);
  return `<div class="wrap" style="padding-top:40px"><div class="two"><div><span class="eyebrow">${nm} · Asesoría de imagen</span><h1 style="font-size:clamp(2.4rem,5vw,4rem)">Descubre tu estilo, viste tu mejor versión</h1><p class="lead" style="margin:18px 0 26px">${nm} es la app de asesoría de imagen de ${esc(ST.brand.author)}. Recibe recomendaciones personalizadas y combínalas con las piezas reales de la boutique.</p>
${url ? `<a class="btn gold" target="_blank" rel="noopener" href="${esc(url)}${url.includes("?") ? "&" : "?"}ref=boutique">Abrir ${nm}</a>` : `<div class="note">La app se abrirá muy pronto. Déjanos tu correo y te avisamos primero.</div><form class="news" data-form="waitlist" style="margin-top:14px"><input class="in" type="email" required placeholder="tu@correo.com" aria-label="Correo"><button class="btn">Avisarme</button></form>`}
<p style="margin-top:18px"><a class="btn ghost" href="#/citas">Prefiero asesoría presencial</a></p></div><div>${quiz()}</div></div></div>
<section class="sec"><div class="wrap">${head("Cómo funciona", "Tecnología al servicio de tu imagen")}<div class="steps"><div class="step"><h3>Cuéntanos de ti</h3><p>Ocasión, estilo y presupuesto.</p></div><div class="step"><h3>Recibe ideas</h3><p>Looks sugeridos para tu perfil.</p></div><div class="step"><h3>Compra la pieza</h3><p>Enlazado con el catálogo de la tienda.</p></div><div class="step"><h3>Ajusta a medida</h3><p>Completa tu look en el atelier.</p></div></div></div></section>`; };

pages.citas = () => `<div class="wrap" style="padding:40px 24px 90px;max-width:900px"><span class="eyebrow">Atelier · Cartagena</span><h1 style="font-size:clamp(2.2rem,5vw,3.6rem)">Agenda tu cita</h1><p class="lead" style="margin:12px 0 30px">Asesoría de estilismo, toma de medidas o prueba de tu prenda. Te confirmamos por WhatsApp o correo.</p>
<form data-form="cita" class="fg" id="citaForm"><div class="fl"><label for="c1">Nombre</label><input class="in" id="c1" name="name" required></div><div class="fl"><label for="c2">Celular / WhatsApp</label><input class="in" id="c2" name="phone" required inputmode="tel"></div>
<div class="fl"><label for="c3">Correo</label><input class="in" id="c3" name="email" type="email"></div><div class="fl"><label for="c4">Tipo de cita</label><select class="in" id="c4" name="type"><option>Asesoría de estilismo</option><option>Toma de medidas / diseño a medida</option><option>Prueba de prenda</option><option>Visita al atelier</option></select></div>
<div class="fl"><label for="c5">Fecha preferida</label><input class="in" id="c5" name="date" type="date" required min="${new Date().toISOString().slice(0, 10)}"></div><div class="fl"><label for="c6">Franja</label><select class="in" id="c6" name="slot"><option>Mañana (10–12)</option><option>Tarde (2–6)</option></select></div>
<div class="fl full"><label for="c7">Cuéntanos qué buscas</label><textarea class="in" id="c7" name="notes" rows="3"></textarea></div><label class="full" style="font-size:.85rem"><input type="checkbox" required> Acepto el tratamiento de mis datos según la <a href="#/politicas/privacidad" style="text-decoration:underline">política de privacidad</a>.</label><div class="full"><button class="btn">Solicitar cita</button></div></form></div>`;

pages.contacto = () => `<div class="wrap" style="padding:40px 24px 90px;max-width:900px"><span class="eyebrow">Contacto</span><h1 style="font-size:clamp(2.2rem,5vw,3.6rem)">Hablemos</h1><div class="two" style="margin-top:30px;align-items:start"><div><p><b>${esc(ST.brand.legal)}</b></p>${ST.brand.nit ? `<p>NIT ${esc(ST.brand.nit)}</p>` : ""}<p>${esc(ST.brand.address || ST.brand.city)}</p><p>${esc(ST.brand.hours)}</p>${ST.brand.email ? `<p><a href="mailto:${esc(ST.brand.email)}" style="text-decoration:underline">${esc(ST.brand.email)}</a></p>` : ""}${wa("Hola") ? `<p style="margin-top:16px"><a class="btn wa" target="_blank" rel="noopener" href="${wa("Hola, quiero más información de la boutique.")}">WhatsApp</a></p>` : ""}</div>
<form data-form="contact" class="fg"><div class="fl full"><label>Nombre</label><input class="in" name="name" required></div><div class="fl full"><label>Correo o celular</label><input class="in" name="contact" required></div><div class="fl full"><label>Mensaje</label><textarea class="in" name="msg" rows="4" required></textarea></div><div class="full"><button class="btn">Enviar</button></div></form></div></div>`;

pages.favoritos = () => `<div class="wrap" style="padding:40px 24px 90px"><h1 style="font-size:3rem;margin-bottom:26px">Tus favoritos</h1>${favs.length ? grid(P.filter(p => favs.includes(p.id))) : `<div class="empty"><h3>Aún no tienes favoritos</h3><p>Toca el corazón en las piezas que te enamoren.</p><a class="btn" href="#/tienda">Explorar tienda</a></div>`}</div>`;

pages.politicas = (k) => {
  const co = esc(ST.brand.legal), nit = ST.brand.nit ? " (NIT " + esc(ST.brand.nit) + ")" : "";
  const T = {
    envios: ["Envíos", `<h3>Cobertura y tiempos</h3><p>Enviamos a toda Colombia. Las prendas de colección salen en 1 a 3 días hábiles; las prendas a medida, al terminar su confección y prueba final.</p><h3>Costos</h3><ul><li>Cartagena: ${money(ST.shop.shippingCartagena)}.</li><li>Resto del país: ${money(ST.shop.shippingFlat)}.</li><li>Envío gratis en compras desde ${money(ST.shop.freeShippingFrom)}.</li><li>Recogida gratuita en el atelier.</li></ul>`],
    cambios: ["Cambios, devoluciones y retracto", `<h3>Prendas de colección</h3><p>Puedes solicitar cambio o devolución dentro de los 5 días hábiles siguientes a la entrega (derecho de retracto, Ley 1480 de 2011), con la prenda sin uso y con sus etiquetas.</p><h3>Prendas a medida</h3><p>Las prendas confeccionadas según tus medidas y especificaciones no tienen derecho de retracto por ser personalizadas. Si presentan defectos de confección, aplica la garantía legal.</p><h3>Piezas únicas (Prenda Reinventada)</h3><p>Al ser piezas únicas con materiales recuperados, pueden presentar variaciones propias del origen; no se consideran defectos.</p><h3>Cómo solicitarlo</h3><p>Escríbenos por WhatsApp${ST.brand.email ? " o a " + esc(ST.brand.email) : ""} indicando tu número de pedido.</p>`],
    privacidad: ["Política de privacidad", `<p>${co}${nit} es responsable del tratamiento de tus datos personales, conforme a la Ley 1581 de 2012.</p><h3>Finalidad</h3><p>Gestionar pedidos, citas y entregas; contactarte sobre tu compra; y, si lo autorizas, enviarte novedades.</p><h3>Tus derechos</h3><p>Puedes conocer, actualizar, rectificar y suprimir tus datos, y revocar tu autorización escribiéndonos${ST.brand.email ? " a " + esc(ST.brand.email) : ""}.</p><h3>Datos que recolectamos</h3><p>Nombre, contacto, dirección de entrega y medidas necesarias para tu pedido. No almacenamos datos de tarjetas: los pagos en línea los procesa la pasarela de pago.</p>`],
    terminos: ["Términos y condiciones", `<p>Este sitio es operado por ${co}${nit}, con domicilio en ${esc(ST.brand.city)}. Los precios están en pesos colombianos (COP) e incluyen IVA cuando aplica. Los pedidos se confirman una vez validado el pago y la disponibilidad. Las prendas a medida requieren toma de medidas y el plazo se acuerda al confirmar el pedido.</p><p>Las imágenes son ilustrativas; en piezas hechas a mano pueden existir variaciones en tono y detalle.</p>`]
  }[k] || ["Políticas", ""];
  document.title = T[0] + " · " + ST.brand.name;
  return `<div class="pol"><h1>${T[0]}</h1>${T[1]}<p style="margin-top:30px;font-size:.8rem">Última actualización: ${new Date().toLocaleDateString("es-CO")}.</p></div>`;
};

/* ---------- footer ---------- */
const DEF_ROUTES = ["tienda", "medida", "reels", "atelier", "naisa-style", "citas", "contacto"];
function footer() {
  const b = ST.brand, S = ST.site || {};
  $("#ft").innerHTML = `<div class="wrap"><div class="cols"><div><a class="logo" href="#/"><img src="${esc(S.logo || "assets/logo-br.jpg")}" alt="" style="height:56px;border-radius:8px"><span><b>${esc(b.name)}</b><small style="color:var(--gold-l)">Cartagena de Indias</small></span></a><p style="margin-top:16px;max-width:34ch">${esc(S.footerText || "")}</p></div>
<div><h4>Tienda</h4><a href="#/tienda">Toda la colección</a><a href="#/tienda?linea=reinventada">Prenda Reinventada</a><a href="#/tienda?linea=medida">Alta Costura a Medida</a><a href="#/tienda?linea=resort">Cápsula Resort</a></div>
<div><h4>Marca</h4><a href="#/atelier">El atelier</a><a href="#/reels">Reels &amp; Film</a><a href="#/naisa-style">${esc(ST.naisaStyle.name)}</a><a href="#/citas">Agenda tu cita</a><a href="#/contacto">Contacto</a>${(S.menu || []).filter(m => m.footer && !DEF_ROUTES.includes(routeOf(m.href))).map(m => `<a href="${esc(safeHref(m.href))}"${/^https?:/i.test(m.href) ? ' target="_blank" rel="noopener"' : ""}>${esc(m.label)}</a>`).join("")}</div>
<div><h4>Ayuda</h4><a href="#/politicas/envios">Envíos</a><a href="#/politicas/cambios">Cambios y devoluciones</a><a href="#/politicas/privacidad">Privacidad</a><a href="#/politicas/terminos">Términos</a>${b.instagram ? `<a target="_blank" rel="noopener" href="https://instagram.com/${esc(b.instagram)}">Instagram @${esc(b.instagram)}</a>` : ""}${b.facebook ? `<a target="_blank" rel="noopener" href="${esc(b.facebook)}">Facebook</a>` : ""}${b.tiktok ? `<a target="_blank" rel="noopener" href="https://tiktok.com/@${esc(b.tiktok)}">TikTok</a>` : ""}${b.youtube ? `<a target="_blank" rel="noopener" href="${esc(/^https?:/.test(b.youtube) ? b.youtube : "https://youtube.com/@" + b.youtube)}">YouTube</a>` : ""}</div></div>
<div class="leg">© ${new Date().getFullYear()} ${esc(b.legal)}${b.nit ? " · NIT " + esc(b.nit) : ""} · ${esc(b.address || b.city)} · <a href="admin.html" style="display:inline;opacity:.6">Admin</a></div></div>`;
  const w = wa("Hola, quiero información de la boutique."); const f = $("#wafab"); if (w) { f.href = w; f.hidden = false; }
}

/* ---------- carrito ---------- */
const saveCart = () => { jset("cart", cart); jset("coupon", coupon); };
function lines() { return cart.map(c => ({ c, p: byId(c.pid) })).filter(x => x.p); }
function totals(city, pickup) {
  const sub = lines().reduce((a, x) => a + x.p.price * x.c.qty, 0), pct = coupon ? (ST.shop.coupons[coupon] || 0) : 0, disc = Math.round(sub * pct / 100), net = sub - disc;
  const ship = pickup || !sub ? 0 : net >= ST.shop.freeShippingFrom ? 0 : (city ? (isCtg(city) ? ST.shop.shippingCartagena : ST.shop.shippingFlat) : null);
  return { sub, pct, disc, net, ship, total: net + (ship || 0) };
}
function badges() { const n = cart.reduce((a, c) => a + c.qty, 0); const e = $("#cartN"); e.hidden = !n; e.textContent = n; const f = $("#favN"); f.hidden = !favs.length; f.textContent = favs.length; }
function renderCart() {
  badges(); const L = lines(), t = totals();
  $("#cartD").innerHTML = `<header><h3>Tu carrito</h3><button class="xb" data-act="closeAll" aria-label="Cerrar">×</button></header>
<div class="body">${L.length ? L.map(({ c, p }, i) => `<div class="li"><img class="${skc(pimg(p))}" src="${esc(pimg(p))}" alt=""><div><b>${esc(p.name)}</b><small>Talla ${esc(c.size)}${c.color ? " · " + esc(c.color) : ""}</small>${c.note ? `<small>${esc(c.note)}</small>` : ""}<div class="qty" style="margin-top:8px"><button data-act="cq" data-i="${i}" data-d="-1" aria-label="Menos">−</button><span>${c.qty}</span><button data-act="cq" data-i="${i}" data-d="1" aria-label="Más">+</button></div><br><button class="rm" data-act="crm" data-i="${i}">Quitar</button></div><div>${money(p.price * c.qty)}</div></div>`).join("") : `<div class="empty"><h3>Tu carrito está vacío</h3><p>Descubre piezas hechas a mano.</p><a class="btn" href="#/tienda" data-act="closeAll">Ir a la tienda</a></div>`}</div>
${L.length ? `<footer><div style="display:flex;gap:8px;margin-bottom:12px"><input class="in" id="cpn" placeholder="Código de descuento" value="${esc(coupon || "")}"><button class="btn ghost sm" data-act="coupon">Aplicar</button></div>
<div class="row"><span>Subtotal</span><span>${money(t.sub)}</span></div>${t.disc ? `<div class="row" style="color:var(--ok)"><span>Descuento ${t.pct}%</span><span>−${money(t.disc)}</span></div>` : ""}<div class="row"><span>Envío</span><span>${t.net >= ST.shop.freeShippingFrom ? "Gratis" : "Se calcula al pagar"}</span></div>
<div class="row t"><span>Total</span><span>${money(t.net)}</span></div><button class="btn block" style="margin-top:14px" data-act="checkout">Finalizar pedido</button></footer>` : ""}`;
}
function open(id) { $("#ov").classList.add("open"); $(id).classList.add("open"); }
function closeAll() { $("#ov").classList.remove("open"); $("#cartD").classList.remove("open"); $("#modal").classList.remove("open"); $("#mbox").innerHTML = ""; }
function modal(html, wide) { $("#mbox").className = "mbox" + (wide ? " wide" : ""); $("#mbox").innerHTML = `<button class="xb" data-act="closeAll" aria-label="Cerrar">×</button>` + html; $("#modal").classList.add("open"); $("#ov").classList.remove("open"); }

function checkoutForm() {
  const t = totals(), pay = ST.shop.paymentLink;
  modal(`<h2 style="font-size:2rem;margin-bottom:6px">Finalizar pedido</h2><p style="color:var(--mute);margin-bottom:18px">Te confirmamos disponibilidad y coordinamos el pago por tu canal preferido.</p>
<form id="co" class="fg"><div class="fl"><label>Nombre completo</label><input class="in" name="name" required autocomplete="name"></div><div class="fl"><label>Celular / WhatsApp</label><input class="in" name="phone" required inputmode="tel" autocomplete="tel"></div>
<div class="fl full"><label>Correo</label><input class="in" name="email" type="email" required autocomplete="email"></div>
<div class="fl full"><label>Entrega</label><select class="in" name="ship" id="shipSel"><option value="envio">Envío a domicilio</option><option value="recoger">Recoger en el atelier (Cartagena)</option></select></div>
<div class="fl" data-ship><label>Ciudad</label><input class="in" name="city" id="cityIn" value="Cartagena" autocomplete="address-level2"></div><div class="fl" data-ship><label>Departamento</label><input class="in" name="dept" value="Bolívar"></div>
<div class="fl full" data-ship><label>Dirección</label><input class="in" name="address" autocomplete="street-address"></div>
<div class="fl full"><label>Notas (opcional)</label><textarea class="in" name="notes" rows="2" placeholder="Referencias, fecha del evento…"></textarea></div>
<div class="fl full"><label>Pago</label><select class="in" name="pay"><option value="whatsapp">Coordinar pago por WhatsApp (transferencia, Nequi…)</option>${pay ? `<option value="online">${esc(ST.shop.paymentLabel)}</option>` : ""}<option value="atelier">Pagar en el atelier</option></select></div>
<div class="full note" id="coTot"></div><label class="full" style="font-size:.85rem"><input type="checkbox" required> Acepto los <a href="#/politicas/terminos" target="_blank" style="text-decoration:underline">términos</a>, la <a href="#/politicas/privacidad" target="_blank" style="text-decoration:underline">política de privacidad</a> y la <a href="#/politicas/cambios" target="_blank" style="text-decoration:underline">política de cambios</a>.</label>
<div class="full"><button class="btn block" id="coBtn">Confirmar pedido</button></div></form>`);
  const upd = () => { const f = $("#co"), pick = f.ship.value === "recoger"; $$("[data-ship]").forEach(e => e.style.display = pick ? "none" : ""); const x = totals(f.city.value, pick);
    $("#coTot").innerHTML = `Subtotal ${money(x.sub)}${x.disc ? ` · Descuento −${money(x.disc)}` : ""} · Envío ${x.ship === 0 ? "gratis" : money(x.ship)} · <b>Total ${money(x.total)}</b>`; };
  $("#co").addEventListener("input", upd); upd();
}
async function submitOrder(form) {
  const f = form, pick = f.ship.value === "recoger", t = totals(f.city.value, pick), L = lines();
  const o = { id: NB.uid("ord"), number: NB.orderNumber(), status: "nuevo", createdAt: new Date().toISOString(),
    customer: { name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim() }, delivery: pick ? { type: "recoger" } : { type: "envio", city: f.city.value, dept: f.dept.value, address: f.address.value },
    notes: f.notes.value, payMethod: f.pay.value, coupon: coupon || "", items: L.map(({ c, p }) => ({ pid: p.id, sku: p.sku, name: p.name, size: c.size, color: c.color || "", qty: c.qty, price: p.price, note: c.note || "", mtm: !!p.madeToMeasure })),
    subtotal: t.sub, discount: t.disc, shipping: t.ship, total: t.total, stockApplied: false };
  $("#coBtn").disabled = true;
  try { await NB.save("orders", o, true); } catch (e) { toast("No pudimos registrar el pedido: " + e.message); $("#coBtn").disabled = false; return; }
  track("purchase", { transaction_id: o.number, value: o.total, currency: "COP" });
  cart = []; coupon = null; saveCart(); renderCart();
  const msg = "Hola, soy " + o.customer.name + ". Hice el pedido " + o.number + ":\n" + o.items.map(i => "• " + i.qty + "× " + i.name + " (talla " + i.size + ")" + (i.note ? " — " + i.note : "")).join("\n") + "\nTotal: " + money(o.total) + "\nEntrega: " + (pick ? "recojo en atelier" : o.delivery.city + ", " + o.delivery.address) + "\nPago: " + ({ whatsapp: "coordinar por WhatsApp", online: "en línea", atelier: "en el atelier" })[o.payMethod];
  const w = wa(msg);
  modal(`<div class="ok-box"><div class="ck">✓</div><h2 style="font-size:2rem">¡Gracias, ${esc(o.customer.name.split(" ")[0])}!</h2><p style="margin:10px 0 4px">Tu pedido <b>${esc(o.number)}</b> quedó registrado por ${money(o.total)}.</p><p style="color:var(--mute);margin-bottom:22px">${w ? "Envíanos el pedido por WhatsApp para confirmarlo más rápido." : "Te contactaremos pronto para confirmar y coordinar el pago."}</p>
${w ? `<a class="btn wa block" target="_blank" rel="noopener" href="${w}" style="margin-bottom:10px">Enviar pedido por WhatsApp</a>` : ""}${o.payMethod === "online" && ST.shop.paymentLink ? `<a class="btn gold block" target="_blank" rel="noopener" href="${esc(ST.shop.paymentLink)}" style="margin-bottom:10px">Ir a pagar en línea</a>` : ""}
${o.items.some(i => i.mtm) ? `<a class="btn ghost block" href="#/citas" data-act="closeAll" style="margin-bottom:10px">Agendar toma de medidas</a>` : ""}<button class="btn ghost block" data-act="closeAll">Seguir comprando</button></div>`);
}

/* ---------- acciones ---------- */
let sel = { size: "", color: "", qty: 1 }, qz = {};
const A = {
  menu: () => $("#menu").classList.toggle("open"),
  search: () => { $("#sbar").classList.toggle("open"); if ($("#sbar").classList.contains("open")) $("#sq").focus(); },
  cart: () => { renderCart(); open("#cartD"); },
  closeAll,
  filters: () => $("#filters").classList.toggle("open"),
  fav: (t, e) => { e.preventDefault(); const id = t.dataset.id, i = favs.indexOf(id); if (i >= 0) favs.splice(i, 1); else { favs.push(id); toast("Guardado en favoritos"); } jset("favs", favs); badges(); $$('[data-act="fav"][data-id="' + id + '"]').forEach(b => { b.classList.toggle("on", favs.includes(id)); b.setAttribute("aria-pressed", favs.includes(id)); }); if (route().name === "favoritos") render(); },
  size: (t) => { sel.size = t.dataset.s; $$("#sizes .sz").forEach(b => b.classList.toggle("on", b === t)); },
  color: (t) => { sel.color = t.dataset.s; $$('[data-act="color"]').forEach(b => b.classList.toggle("on", b === t)); },
  qminus: () => { sel.qty = Math.max(1, sel.qty - 1); $("#pq").textContent = sel.qty; },
  qplus: () => { sel.qty = Math.min(10, sel.qty + 1); $("#pq").textContent = sel.qty; },
  thumb: (t) => { const p = byId(route().arg), u = p.images[+t.dataset.i]; const im = $("#mainImg"); im.src = u; im.className = skc(u).trim(); $$(".thumbs button").forEach(b => b.classList.toggle("on", b === t)); },
  zoom: () => { const im = $("#mainImg"); modal(`<img src="${esc(im.src)}" alt="" style="width:100%;border-radius:12px">`, true); },
  sizeguide: () => modal(`<h2 style="font-size:2rem;margin-bottom:14px">Guía de tallas (cm)</h2><div style="overflow:auto"><table style="width:100%;border-collapse:collapse;text-align:center"><tr style="background:var(--navy);color:#fff">${["Talla", "Busto", "Cintura", "Cadera"].map(h => `<th style="padding:10px">${h}</th>`).join("")}</tr>${[["XS", "80–84", "62–66", "88–92"], ["S", "85–89", "67–71", "93–97"], ["M", "90–94", "72–76", "98–102"], ["L", "95–99", "77–81", "103–107"], ["XL", "100–105", "82–87", "108–113"]].map(r => `<tr>${r.map(c => `<td style="padding:10px;border-bottom:1px solid var(--line)">${c}</td>`).join("")}</tr>`).join("")}</table></div><p style="margin-top:14px;color:var(--mute);font-size:.9rem">Medidas referenciales. Para prendas a medida tomamos tus medidas exactas en el atelier.</p>`),
  add: (t) => {
    const p = byId(t.dataset.id); if (!p) return;
    if (!sel.size) { if ((p.sizes || []).length === 1) sel.size = p.sizes[0]; else return toast("Elige una talla"); }
    if (!sel.color && (p.colors || []).length) sel.color = p.colors[0];
    const note = $("#pnote") ? $("#pnote").value.trim() : "", st = p.madeToMeasure ? 99 : (+(p.stock || {})[sel.size] || 0);
    const ex = cart.find(c => c.pid === p.id && c.size === sel.size && c.color === sel.color && c.note === note), inCart = ex ? ex.qty : 0;
    if (inCart + sel.qty > st) return toast("Solo quedan " + st + " unidades en esa talla");
    if (ex) ex.qty += sel.qty; else cart.push({ pid: p.id, size: sel.size, color: sel.color, qty: sel.qty, note });
    saveCart(); track("add_to_cart", { value: p.price * sel.qty, currency: "COP", items: [{ item_id: p.sku, item_name: p.name, quantity: sel.qty }] });
    renderCart(); open("#cartD");
  },
  cq: (t) => { const c = cart[+t.dataset.i], p = byId(c.pid); const n = c.qty + +t.dataset.d; if (n < 1) cart.splice(+t.dataset.i, 1); else if (!p.madeToMeasure && n > (+(p.stock || {})[c.size] || 0)) return toast("Sin más stock en esa talla"); else c.qty = n; saveCart(); renderCart(); },
  crm: (t) => { cart.splice(+t.dataset.i, 1); saveCart(); renderCart(); },
  coupon: () => { const c = $("#cpn").value.trim().toUpperCase(); if (!c) { coupon = null; saveCart(); return renderCart(); } if (ST.shop.coupons[c]) { coupon = c; toast("Cupón aplicado: " + ST.shop.coupons[c] + "%"); } else { coupon = null; toast("Cupón no válido"); } saveCart(); renderCart(); },
  checkout: () => { if (!lines().length) return; closeAll(); checkoutForm(); },
  play: (t) => { const m = M.find(x => x.id === t.dataset.id); if (!m) return; const box = t.closest(".film"); if (box && m.kind !== "instagram") { box.innerHTML = embed(m, true); box.style.background = "#000"; return; } modal(`<h3 style="margin-bottom:12px">${esc(m.title)}</h3>${embed(m, true)}<p style="margin-top:12px;color:var(--mute)">${esc(m.caption || "")}</p>${(m.products || []).map(byId).filter(Boolean).length ? `<div style="margin-top:14px"><b style="font-size:.76rem;letter-spacing:.16em;text-transform:uppercase">Piezas en este video</b><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr));margin-top:10px">${m.products.map(byId).filter(Boolean).map(pc).join("")}</div></div>` : ""}`, true); },
  qz: (t) => { qz[t.dataset.k] = t.dataset.v; $$('[data-k="' + t.dataset.k + '"]', t.closest(".quiz")).forEach(b => b.classList.toggle("on", b === t)); },
  qzgo: (t) => {
    const q = t.closest(".quiz"), res = $("#qres", q); if (!qz.oc || !qz.es || !qz.pr) return toast("Responde las 3 preguntas");
    const tagMap = { dia: ["dia", "casual"], oficina: ["oficina"], resort: ["resort", "playa", "viaje"], boda: ["boda", "gala", "noche", "ceremonia"] }, cap = { 1: 200000, 2: 450000, 3: 1e9 }[qz.pr];
    const sc = P.filter(p => total(p) > 0 && p.price <= cap).map(p => ({ p, s: (p.tags || []).filter(g => tagMap[qz.oc].includes(g)).length * 2 + ((p.tags || []).includes(qz.es) ? 2 : 0) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 4).map(x => x.p);
    res.innerHTML = sc.length ? `<b style="font-size:.78rem;letter-spacing:.16em;text-transform:uppercase;color:var(--navy)">Para ti</b><div class="grid" style="grid-template-columns:1fr 1fr;margin-top:10px;gap:12px">${sc.map(pc).join("")}</div><p style="margin-top:14px;font-size:.88rem;color:var(--mute)">¿Quieres una asesoría completa? <a href="#/citas" style="text-decoration:underline">Agenda una cita</a>${ST.naisaStyle.url ? ` o abre <a href="${esc(ST.naisaStyle.url)}" target="_blank" rel="noopener" style="text-decoration:underline">${esc(ST.naisaStyle.name)}</a>` : ""}.</p>` : `<p style="color:var(--mute)">No encontramos piezas exactas con ese filtro. <a href="#/citas" style="text-decoration:underline">Diseñemos la tuya a medida.</a></p>`;
  }
};
document.addEventListener("click", (e) => { const t = e.target.closest("[data-act]"); if (t && A[t.dataset.act]) { if (t.tagName === "A" && !["closeAll"].includes(t.dataset.act)) e.preventDefault(); A[t.dataset.act](t, e); } });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); if ((e.key === "Enter" || e.key === " ") && e.target.matches('[data-act="play"]')) { e.preventDefault(); A.play(e.target); } });
document.addEventListener("change", (e) => { if (e.target.id === "sortSel") { const q = new URLSearchParams((location.hash.split("?")[1] || "")); q.set("sort", e.target.value); location.hash = "#/tienda?" + q.toString(); } });
document.addEventListener("submit", async (e) => {
  const f = e.target; if (f.id === "co") { e.preventDefault(); return submitOrder(f); }
  const k = f.dataset.form; if (!k) return; e.preventDefault(); const d = Object.fromEntries(new FormData(f).entries()); const btn = f.querySelector("button"); btn && (btn.disabled = true);
  try {
    if (k === "news" || k === "waitlist") { await NB.save("leads", { id: NB.uid("led"), type: k === "news" ? "newsletter" : "naisa-style", email: f.querySelector("input").value.trim(), createdAt: new Date().toISOString() }, true); toast(k === "news" ? "¡Bienvenida! Usa BIENVENIDA10 en tu primera compra" : "¡Listo! Te avisaremos"); f.reset(); }
    if (k === "contact") { await NB.save("leads", { id: NB.uid("led"), type: "contacto", name: d.name, contact: d.contact, msg: d.msg, createdAt: new Date().toISOString() }, true); toast("Mensaje enviado. ¡Gracias!"); f.reset(); }
    if (k === "cita") {
      const a = { id: NB.uid("cit"), status: "pendiente", createdAt: new Date().toISOString(), name: d.name, phone: d.phone, email: d.email, type: d.type, date: d.date, slot: d.slot, notes: d.notes }; await NB.save("appointments", a, true);
      const w = wa("Hola, soy " + a.name + ". Solicité una cita: " + a.type + " el " + a.date + " (" + a.slot + ")." + (a.notes ? " " + a.notes : ""));
      modal(`<div class="ok-box"><div class="ck">✓</div><h2 style="font-size:2rem">¡Solicitud recibida!</h2><p style="margin:10px 0 20px;color:var(--mute)">Te confirmaremos la cita pronto.</p>${w ? `<a class="btn wa block" target="_blank" rel="noopener" href="${w}" style="margin-bottom:10px">Confirmar por WhatsApp</a>` : ""}<button class="btn ghost block" data-act="closeAll">Cerrar</button></div>`); f.reset();
    }
  } catch (err) { toast("Error: " + err.message); }
  btn && (btn.disabled = false);
});
let st;
$("#sq").addEventListener("input", (e) => { clearTimeout(st); st = setTimeout(() => { const q = e.target.value.trim().toLowerCase(); $("#sres").innerHTML = q.length < 2 ? "" : (P.filter(p => (p.name + " " + p.category + " " + (p.tags || []).join(" ")).toLowerCase().includes(q)).slice(0, 5).map(p => `<a href="#/producto/${esc(p.id)}"><img src="${esc(pimg(p))}" alt=""><span><b>${esc(p.name)}</b><br><small>${money(p.price)}</small></span></a>`).join("") || "<p style='padding:6px'>Sin resultados</p>") + `<a href="#/tienda?q=${encodeURIComponent(q)}"><b>Ver todos los resultados →</b></a>`; }, 150); });

/* ---------- router ---------- */
function route() { const h = location.hash.replace(/^#\/?/, ""), [path, qs] = h.split("?"), seg = path.split("/"); return { name: seg[0] || "home", arg: decodeURIComponent(seg[1] || ""), q: new URLSearchParams(qs || "") }; }
function render() {
  const r = route(); closeAll(); $("#sbar").classList.remove("open"); $("#menu").classList.remove("open");
  sel = { size: "", color: "", qty: 1 }; qz = {};
  const fn = pages[r.name] || pages.home; const cp = r.name === "p" ? PG.find(x => x.slug === r.arg) : null; document.title = cp ? cp.title + " · " + ST.brand.name : r.name === "home" ? "Boutique Ballesteros Rodríguez · Alta costura de autor Naisa Cristina · Cartagena" : (r.name[0].toUpperCase() + r.name.slice(1)).replace("-", " ") + " · " + ST.brand.name;
  $("#ld").textContent = ""; $("#app").innerHTML = fn(r.name === "tienda" ? r.q : r.arg);
  $$("#menu a").forEach(a => a.classList.toggle("on", a.dataset.r === r.name && !(a.dataset.r === "tienda" && r.q.get("linea") === "medida") || (a.dataset.r === "medida" && r.q.get("linea") === "medida")));
  window.scrollTo(0, 0); badges();
  const io = new IntersectionObserver((es) => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add("vis"); io.unobserve(x.target); } }), { threshold: .08 }); $$(".reveal").forEach(el => io.observe(el));
}
window.addEventListener("hashchange", render);
(async function init() {
  await load(); applySite(); footer(); renderCart();
  if (ST.analytics.ga4) { const s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ST.analytics.ga4); document.head.appendChild(s); window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag("js", new Date()); gtag("config", ST.analytics.ga4); }
  if (ST.analytics.metaPixel) { !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js"); fbq("init", ST.analytics.metaPixel); fbq("track", "PageView"); }
  render();
})();
})();
