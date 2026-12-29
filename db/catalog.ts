import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import type { Listing, Profile, Catalog } from "@/app/model";
import { getDb } from "./index";
import { settings, properties } from "./schema";
import { defaults, examples } from "./demo";

export async function identity() {
  const user = await getChatGPTUser();
  const email = env.REALTOR_EMAIL?.trim().toLowerCase();
  const admin =
    !!user &&
    (email
      ? user.email.trim().toLowerCase() === email
      : process.env.NODE_ENV === "development" &&
        user.userId === "local_seedy");
  return { signedIn: !!user, admin };
}
export async function getProfile(): Promise<Profile> {
  const row = await getDb()
    .select()
    .from(settings)
    .where(eq(settings.id, "profile"))
    .get();
  // A saved profile takes precedence, including deliberately cleared numbers.
  if (row) return { ...defaults, ...JSON.parse(row.data) };
  return {
    ...defaults,
    phone: env.REALTOR_PHONE || "",
    secondPhone: env.SECOND_REALTOR_PHONE || "",
  };
}
export async function catalog(): Promise<Catalog> {
  const [profile, access, rows] = await Promise.all([
    getProfile(),
    identity(),
    getDb().select().from(properties).all(),
  ]);
  const merged = new Map(examples.map((x) => [x.id, x]));
  for (const row of rows) {
    if (row.data)
      merged.set(row.id, {
        ...JSON.parse(row.data),
        id: row.id,
        created: row.created,
      } as Listing);
    else merged.delete(row.id);
  }
  const listings = Array.from(merged.values())
    .filter((x) => access.admin || x.visible)
    .sort((a, b) => b.created - a.created);
  return { profile, listings, ...access };
}
