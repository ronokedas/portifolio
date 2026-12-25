import { base, whatsapp } from "@/content/brand";
import { ZapIcon } from "./actions";
import "@/app/home.css";
export default function Info({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="portfolio">
      <header className="nav">
        <div className="wrap">
          <a href={base}>
            <img
              alt="4D Tech - Sistemas"
              className="mark"
              src={base + "/marca.svg"}
            />
          </a>
          <a href={base}>← Voltar ao site</a>
        </div>
      </header>
      <main className="info">
        <h1>{title}</h1>
        {children}
        <a className="btn blue" href={base}>
          Voltar ao portfólio
        </a>
      </main>
      <a href={whatsapp()} className="float" aria-label="Falar no WhatsApp">
        <ZapIcon />
      </a>
    </div>
  );
}
