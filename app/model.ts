import { z } from "zod";

export const deals = ["Посуточно", "На длительный срок", "Продажа"] as const;
export const kinds = [
  "Квартира",
  "Номер",
  "Загородный дом",
  "Коммерческое помещение",
] as const;
export const saleTypes = [
  "Вторичное жильё",
  "Новостройка",
  "Переуступка",
] as const;
const required = (max = 100) => z.string().trim().min(1).max(max);
const phoneNumber = z
  .string()
  .trim()
  .max(24)
  .refine(
    (v) =>
      !v ||
      (/^\+?[\d() -]+$/.test(v) && /^\d{10,15}$/.test(v.replace(/\D/g, ""))),
  );
export const profileSchema = z
  .object({
    brand: required(24),
    city: required(60),
    location: required(70),
    name: required(60),
    bio: required(1200),
    phone: phoneNumber,
    secondName: z.string().trim().max(60).default(""),
    secondPhone: phoneNumber.default(""),
    telegram: z
      .string()
      .trim()
      .regex(/^@?[a-zA-Z][a-zA-Z0-9_]{3,31}$|^$/),
    hours: z.string().trim().max(100),
  })
  .refine(
    (v) =>
      (v.phone || v.secondPhone || v.telegram) &&
      (!v.secondPhone || v.secondName),
  );
export const listingSchema = z
  .object({
    title: required(85),
    kind: z.enum(kinds),
    deal: z.enum(deals),
    saleType: z.enum(saleTypes).optional(),
    district: required(60),
    address: required(150),
    price: z.coerce.number().int().positive().max(99999999999),
    area: z.coerce.number().positive().max(10000),
    floor: required(25),
    guests: z.coerce.number().int().min(0).max(100),
    description: required(3500),
    features: z.string().trim().max(500),
    terms: z.string().trim().max(1200),
    deposit: z.string().trim().max(100),
    commission: z.string().trim().max(100),
    photos: z.array(required(160)).min(1).max(10),
    visible: z.boolean(),
  })
  .refine((v) => !v.saleType || v.deal === "Продажа");
export type Profile = z.infer<typeof profileSchema>;
export type Listing = z.infer<typeof listingSchema> & {
  id: string;
  created: number;
};
export type Catalog = {
  profile: Profile;
  listings: Listing[];
  admin: boolean;
  signedIn: boolean;
};
export function amount(n: number) {
  return new Intl.NumberFormat("ru-RU", {
    useGrouping: true,
    maximumFractionDigits: 2,
  }).format(n);
}
export function period(deal: string) {
  return deal === deals[0] ? " / сутки" : deal === deals[1] ? " / месяц" : "";
}
