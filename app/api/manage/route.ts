import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { properties, settings } from "@/db/schema";
import { catalog } from "@/db/catalog";
import { listingSchema, profileSchema } from "@/app/model";

export const dynamic = "force-dynamic";
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
const prefix = "/api/images/";
export async function POST(request: Request) {
  if (
    request.headers.get("x-realtor") !== "manage" ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("Доступ закрыт", 403);
  const { admin, listings } = await catalog();
  if (!admin) return fail("Войдите в аккаунт владельца сайта", 403);
  if (Number(request.headers.get("content-length")) > 23000000)
    return fail("Уменьшите размер фотографий");
  const form = await request.formData();
  const action = form.get("action");
  const db = getDb();
  let input;
  try {
    input = JSON.parse(String(form.get("data")));
  } catch {
    return fail("Не удалось прочитать данные");
  }
  if (action === "hide-examples") {
    const updates = listings
      .filter((x) => x.visible && x.id.startsWith("demo-"))
      .map((x) => {
        const data = JSON.stringify({ ...x, visible: false });
        return db
          .insert(properties)
          .values({ id: x.id, created: x.created, data })
          .onConflictDoUpdate({ target: properties.id, set: { data } });
      });
    const [first, ...rest] = updates;
    if (first) await db.batch([first, ...rest]);
  } else if (action === "profile") {
    const result = profileSchema.safeParse(input);
    if (!result.success)
      return fail(
        "Проверьте имена и телефоны. Укажите хотя бы один телефон или имя пользователя Telegram.",
      );
    const data = JSON.stringify(result.data);
    await db
      .insert(settings)
      .values({ id: "profile", data })
      .onConflictDoUpdate({ target: settings.id, set: { data } });
  } else {
    const original = listings.find((x) => x.id === input?.id);
    if (input?.id && !original) return fail("Объявление уже удалено", 404);
    const id = original?.id || crypto.randomUUID();
    const created = original?.created || Date.now();
    const oldPhotos = original?.photos || [];
    let keep: string[] = [];
    if (action === "delete" && original) {
      if (id.startsWith("demo-")) {
        await db
          .insert(properties)
          .values({ id, created, data: null })
          .onConflictDoUpdate({ target: properties.id, set: { data: null } });
      } else await db.delete(properties).where(eq(properties.id, id));
    } else if (action === "save") {
      const result = listingSchema.safeParse(input);
      if (!result.success)
        return fail("Проверьте характеристики и добавьте хотя бы одно фото");
      const uploads = new Map<string, File>();
      for (const src of result.data.photos) {
        if (oldPhotos.includes(src)) {
          keep.push(src);
          continue;
        }
        const file = form.get(src);
        if (
          !/^new-\d+$/.test(src) ||
          !(file instanceof File) ||
          file.type !== "image/jpeg" ||
          file.size > 2100000
        )
          return fail("Неподдерживаемая фотография");
        const bytes = new Uint8Array(await file.slice(0, 3).arrayBuffer());
        if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255)
          return fail("Повреждённая фотография");
        const key = crypto.randomUUID() + ".jpg";
        uploads.set(key, file);
        keep.push(prefix + key);
      }
      try {
        for (const [key, file] of uploads)
          await env.BUCKET!.put(key, file.stream(), {
            httpMetadata: { contentType: "image/jpeg" },
          });
        const data = JSON.stringify({ ...result.data, photos: keep });
        await db
          .insert(properties)
          .values({ id, created, data })
          .onConflictDoUpdate({ target: properties.id, set: { data } });
      } catch {
        if (uploads.size) await env.BUCKET!.delete([...uploads.keys()]);
        return fail("Не удалось сохранить объект. Попробуйте ещё раз.", 500);
      }
    } else return fail("Неизвестная операция");
    const removed = oldPhotos
      .filter((x) => x.startsWith(prefix) && !keep.includes(x))
      .map((x) => x.slice(prefix.length));
    if (removed.length) await env.BUCKET!.delete(removed);
  }
  return Response.json(await catalog(), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
