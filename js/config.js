/* ============================================================
   CONFIGURACIÓN DEL PORTAL — Boutique Ballesteros Rodríguez
   Edita este archivo antes de publicar. Todo lo demás
   (productos, precios, reels, pedidos) se gestiona desde /admin.html
   ============================================================ */
window.NB_CONFIG = {
  // --- Datos de la marca ---------------------------------------------------
  brand: {
    name: "Boutique Ballesteros Rodríguez",
    legal: "Boutique Ballesteros Rodríguez S.A.S.",
    nit: "",                         // ← PENDIENTE: NIT de la empresa (exigido por la SIC en tiendas online)
    author: "Naisa Cristina",
    tagline: "Alta costura con alma",
    city: "Cartagena de Indias, Colombia",
    address: "",                     // ← PENDIENTE: dirección del atelier / tienda física
    hours: "Lunes a sábado · 10:00 a.m. – 6:00 p.m.",
    email: "",                       // ← PENDIENTE: correo de contacto
    whatsapp: "",                    // ← IMPORTANTE: solo dígitos con indicativo, ej. 573001234567
    instagram: "",                   // ← usuario sin @, ej. boutique.ballesteros
    facebook: "",
    tiktok: ""
  },

  // --- Tienda ---------------------------------------------------------------
  shop: {
    currency: "COP",
    freeShippingFrom: 400000,        // envío gratis desde este valor
    shippingFlat: 18000,             // tarifa plana nacional
    shippingCartagena: 8000,         // tarifa local Cartagena
    lowStock: 3,                     // alerta de stock bajo
    coupons: { "BIENVENIDA10": 10 }, // código → % de descuento (editable en admin)
    paymentLink: "",                 // enlace de pago Wompi / Mercado Pago / ePayco (opcional)
    paymentLabel: "Pagar en línea (tarjeta, PSE, Nequi)"
  },

  // --- Naisa Style (app de asesoría de imagen) -----------------------------
  naisaStyle: {
    url: "https://naisa-stylist.vercel.app", // app de asesoría de imagen
    name: "Naisa Style"
  },

  // --- Apariencia del sitio (valores por defecto; se editan desde Admin → Apariencia) ---
  site: {
    theme: { preset: "clasico", fonts: "clasica", colors: { primary: "#1b2a47", accent: "#b48a3c", secondary: "#d58a72", bg: "#fbf6ea", text: "#231f1c" } },
    logo: "assets/logo-br.jpg", logoBlend: true, logoTitle: "Ballesteros Rodríguez", logoSub: "Cartagena · Alta costura",
    announce: "", footerText: "Alta costura de autor, moda circular y cápsula resort. Hecho a mano en el Caribe.",
    hero: { eyebrow: "", title: "Alta costura *con alma*, hecha a mano en el Caribe", text: "Prendas de autor, moda circular y cápsulas resort creadas en nuestro atelier de Cartagena. Cada pieza tiene historia, trazabilidad y un empaque que cuida el planeta.", cta1: "Comprar ahora", cta2: "Agenda tu cita en el atelier", image: "assets/campana-vestido-cola.jpg" },
    menu: [
      { id: "m1", label: "Tienda", href: "#/tienda", header: true, footer: false },
      { id: "m2", label: "A medida", href: "#/tienda?linea=medida", header: true, footer: false },
      { id: "m3", label: "Reels & Film", href: "#/reels", header: true, footer: false },
      { id: "m4", label: "Atelier", href: "#/atelier", header: true, footer: false },
      { id: "m5", label: "Naisa Style", href: "#/naisa-style", header: true, footer: false },
      { id: "m6", label: "Agenda tu cita", href: "#/citas", header: true, footer: false }
    ]
  },

  // --- Analítica (opcional) -------------------------------------------------
  analytics: { ga4: "", metaPixel: "" },

  // --- Base de datos en la nube (opcional pero NECESARIA para producción) --
  // Sin esto, los datos viven solo en el navegador de quien edita.
  // Pasos en README.md → "Conectar Supabase".
  supabase: { url: "https://coqhhszmjrxxvzkdzsuw.supabase.co", anonKey: "sb_publishable_WHBPw7zSc9uhQdY983Jjmw_tSktT6ka" }
};
