import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/space-grotesk";
import "./global.css";
import { base, url } from "@/content/brand";
const title = "4D Tech - Sistemas sob medida para sua empresa";
const description =
  "Experimente sistemas de gestão, cobrança, atendimento, vistorias e lojas. Fale com os desenvolvedores em Ananindeua, Pará. Atendimento online em todo o Brasil.";
export const metadata: Metadata = {
  title: { default: title, template: "%s | 4D Tech - Sistemas" },
  description,
  metadataBase: new URL(url),
  icons: { icon: base + "/favicon.svg", apple: base + "/icon-180.png" },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    title,
    description,
    siteName: "4D Tech - Sistemas",
    images: [
      {
        url: url + "/compartilhar.png",
        width: 1200,
        height: 630,
        alt: "4D Tech - Sistemas sob medida",
      },
    ],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
