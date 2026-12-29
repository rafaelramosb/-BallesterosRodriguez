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
    url: "",                         // ← URL de la app en producción (ej. https://naisa-stylist.vercel.app)
    name: "Naisa Style"
  },

  // --- Analítica (opcional) -------------------------------------------------
  analytics: { ga4: "", metaPixel: "" },

  // --- Base de datos en la nube (opcional pero NECESARIA para producción) --
  // Sin esto, los datos viven solo en el navegador de quien edita.
  // Pasos en README.md → "Conectar Supabase".
  supabase: { url: "https://coqhhszmjrxxvzkdzsuw.supabase.co", anonKey: "sb_publishable_WHBPw7zSc9uhQdY983Jjmw_tSktT6ka" }
};
