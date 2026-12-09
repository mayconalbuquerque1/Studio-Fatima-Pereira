import type { Metadata, Viewport } from "next";
import "./globals.css";

// Se o banco travar (ex.: pooler do Supabase sem responder), a Vercel encerra
// a requisição em 20s e mostra erro, em vez de a página carregar para sempre.
export const maxDuration = 20;

export const metadata: Metadata = {
  title: { default: "Studio Fatima Pereira", template: "%s · Studio Fatima Pereira" },
  description: "Gestão do Studio Fatima Pereira",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f9e8ec",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
