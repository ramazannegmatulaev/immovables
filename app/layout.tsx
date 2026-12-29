import "./globals.css";
export const metadata = { icons: { icon: "/favicon.svg" } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
