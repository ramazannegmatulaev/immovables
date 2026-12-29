import { catalog, getProfile } from "@/db/catalog";
import { chatGPTSignInPath } from "./chatgpt-auth";
import Home from "./home";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const p = await getProfile();
  return {
    title: p.brand + " — недвижимость " + p.location,
    description:
      "Квартиры и номера для покупки и аренды " +
      p.location +
      ". Фотографии, цены и условия.",
  };
}
export default async function Page() {
  return (
    <Home initial={await catalog()} signIn={chatGPTSignInPath("/?manage=1")} />
  );
}
