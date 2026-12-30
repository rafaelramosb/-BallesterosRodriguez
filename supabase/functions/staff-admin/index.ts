// Gestión de usuarios del panel. Solo el rol "administrador" puede invocarla.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const ROLES = ["administrador", "tienda", "redes", "sitio", "personalizado"];
const MODS = ["tienda", "redes", "sitio"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: u, error: ue } = await admin.auth.getUser(token);
  if (ue || !u?.user?.email) return json({ error: "Sesión no válida" }, 401);
  const myEmail = u.user.email.toLowerCase();
  const { data: me } = await admin.from("staff").select("role,active").eq("email", myEmail).maybeSingle();
  if (!me || !me.active || me.role !== "administrador") return json({ error: "Solo un administrador puede gestionar usuarios" }, 403);

  let b: any; try { b = await req.json(); } catch { return json({ error: "Solicitud inválida" }, 400); }
  const email = String(b.email ?? "").trim().toLowerCase();
  const findUser = async (em: string) => {
    for (let page = 1; page < 20; page++) {
      const { data } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      const f = data?.users?.find((x) => x.email?.toLowerCase() === em);
      if (f) return f;
      if (!data?.users?.length || data.users.length < 200) break;
    }
    return null;
  };
  const cleanMods = (m: unknown) => (Array.isArray(m) ? m.filter((x) => MODS.includes(x)) : []);

  try {
    switch (b.action) {
      case "list": {
        const { data: rows } = await admin.from("staff").select("*").order("created_at");
        const out = [];
        for (const r of rows ?? []) { const au = await findUser(r.email); out.push({ ...r, last_sign_in_at: au?.last_sign_in_at ?? null, has_account: !!au }); }
        return json({ staff: out });
      }
      case "create": {
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Correo no válido" }, 400);
        if (String(b.password ?? "").length < 8) return json({ error: "La contraseña debe tener mínimo 8 caracteres" }, 400);
        if (!ROLES.includes(b.role)) return json({ error: "Rol no válido" }, 400);
        let au = await findUser(email);
        if (!au) {
          const { data, error } = await admin.auth.admin.createUser({ email, password: b.password, email_confirm: true });
          if (error) return json({ error: error.message }, 400);
          au = data.user;
        } else {
          await admin.auth.admin.updateUserById(au.id, { password: b.password, email_confirm: true });
        }
        const { error } = await admin.from("staff").upsert({ email, name: String(b.name ?? "").trim(), role: b.role, modules: b.role === "administrador" ? [] : cleanMods(b.modules), active: true });
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }
      case "update": {
        if (!ROLES.includes(b.role)) return json({ error: "Rol no válido" }, 400);
        const active = b.active !== false;
        if (email === myEmail && (!active || b.role !== "administrador")) return json({ error: "No puedes quitarte tu propio acceso de administrador" }, 400);
        const { error } = await admin.from("staff").update({ name: String(b.name ?? "").trim(), role: b.role, modules: b.role === "administrador" ? [] : cleanMods(b.modules), active }).eq("email", email);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }
      case "password": {
        if (String(b.password ?? "").length < 8) return json({ error: "La contraseña debe tener mínimo 8 caracteres" }, 400);
        const au = await findUser(email);
        if (!au) return json({ error: "El usuario no tiene cuenta de acceso" }, 404);
        const { error } = await admin.auth.admin.updateUserById(au.id, { password: b.password });
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }
      case "delete": {
        if (email === myEmail) return json({ error: "No puedes eliminar tu propio usuario" }, 400);
        const { error } = await admin.from("staff").delete().eq("email", email);
        if (error) return json({ error: error.message }, 400);
        const au = await findUser(email);
        if (au) await admin.auth.admin.deleteUser(au.id);
        return json({ ok: true });
      }
      default: return json({ error: "Acción desconocida" }, 400);
    }
  } catch (e) { return json({ error: String((e as Error).message ?? e) }, 500); }
});
