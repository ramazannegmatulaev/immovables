import { catalog, getProfile } from "@/db/catalog";
import { chatGPTSignInPath } from "./chatgpt-auth";
import Home from "./home";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const p = await getProfile();
  return {
    title: p.brand + " — недвижимость " + p.location,
    description:
      "Покупка, продажа и аренда квартир, номеров, загородных домов и коммерческих помещений " +
      p.location +
      ". Юридическое сопровождение и проверка чистоты сделок.",
  };
}
export default async function Page() {
  return (
    <Home initial={await catalog()} signIn={chatGPTSignInPath("/?manage=1")} />
  );
}
