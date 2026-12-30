# Boutique Ballesteros Rodríguez · Portal web + tienda virtual

Sitio estático (HTML/CSS/JS, sin build). Tienda: `index.html`. Administración: `admin.html`.

## 1. Probar en local
```
python3 -m http.server 8080   # y abrir http://localhost:8080
```
Al abrir `admin.html` por primera vez se crea un PIN. Verás productos de ejemplo (Ajustes → o desde Productos → «borrarlos»).

## 2. Configurar (obligatorio antes de publicar)
Edita `js/config.js`: **WhatsApp** (ej. 573001234567), NIT, dirección, correo, Instagram, enlace de pago, URL de Naisa Style. También se puede cambiar desde Admin → Ajustes.

## 3. Conectar Supabase (necesario para producción)
Sin Supabase los datos viven solo en el navegador de quien edita: los pedidos de clientes NO llegan al panel.
1. Crear proyecto en supabase.com → SQL Editor → pegar y ejecutar `supabase/schema.sql`.
2. Authentication → Providers → Email: **desactivar «Allow new users to sign up»**. Crear manualmente los usuarios administradores (Authentication → Users → Add user).
3. Settings → API: copiar *Project URL* y la clave *anon/publishable* a `supabase.url` y `supabase.anonKey` en `js/config.js`.
4. Abrir `admin.html`, ingresar con correo y contraseña, Ajustes → «Cargar datos de ejemplo» (opcional).
Nota: esta integración usa la API REST estándar; pruébala con tu proyecto antes de lanzar.

## 4. Publicar
Vercel: `vercel --prod` en esta carpeta (o arrastrar la carpeta a vercel.com/new). Netlify: arrastrar la carpeta. Luego conectar el dominio.

## 5. Operación diaria
- **Productos/stock**: Admin → Productos (fotos desde el computador o URL, tallas, stock, a medida, destacados).
- **Pedidos**: llegan al panel y, si el cliente pulsa el botón, por WhatsApp. Al pasar a «pagado» se descuenta el stock.
- **Reels de Instagram**: Admin → Reels y videos → pegar el enlace del reel (público) + portada. También YouTube, Vimeo o MP4.
- **Videos de marca**: `assets/video/` contiene un film y un reel generados con las fotos de campaña; reemplázalos por videos reales del atelier desde el admin.
- **Pagos en línea**: crea un enlace de pago (Wompi / Mercado Pago / ePayco) y pégalo en Ajustes. No se procesan tarjetas en este sitio.
- **Respaldo**: Ajustes → Descargar respaldo JSON.

## 6. Pendientes recomendados
- Revisar con un abogado las políticas (envíos, retracto Ley 1480, datos Ley 1581) y completar NIT/dirección.
- Sustituir productos y fotos de ejemplo por prendas reales.
- Las rutas usan `#` (suficiente para lanzar); para SEO fuerte migrar a páginas por producto.
- Seguridad: el PIN del modo local no es seguridad real; en producción use Supabase.

---

## Roles, usuarios y módulos del panel (v2)

El panel (`/admin.html`) está dividido en módulos y cada persona entra con **su propio correo y contraseña**:

| Rol | Módulos |
|---|---|
| Administrador | Todo + Usuarios y roles + Datos y respaldo |
| Gestor de tienda | Productos e inventario, Pedidos, Citas, Contactos, Negocio y envíos |
| Redes sociales | Reels y videos, Publicaciones (planificador), Canales y contacto |
| Editor del sitio | Apariencia (colores, tipografía, logo), Portada y textos, Menú y páginas |
| Personalizado | El administrador elige los módulos |

Los permisos se aplican en la base de datos (políticas RLS con `has_module()`), no solo en la pantalla.

### Primer administrador (una sola vez)
1. Supabase → Authentication → Users → **Add user** (marca *Auto confirm*), con el correo del administrador.
2. Supabase → SQL Editor:
   ```sql
   insert into public.staff (email, name, role) values ('correo@dominio.com', 'Nombre', 'administrador');
   ```
3. Entra a `/admin.html`. Desde **Usuarios y roles** el administrador crea al resto del equipo; la función `staff-admin` (carpeta `supabase/functions`) crea las cuentas de forma segura.

### Migraciones
`supabase/schema.sql` (base) → `supabase/migrations/002_roles_sitio.sql` (roles, páginas, publicaciones). Ambas ya están aplicadas en el proyecto `boutique-ballesteros`.
