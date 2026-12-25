import { ArrowLeft, ArrowUpRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { base } from "@/content/brand";
import ui from "./readout.module.css";

export type QrPageProps = { params: Promise<{ codigo: string }> };

export function Readout({
  title,
  eyebrow,
  icon: Icon,
  children,
  path,
  action,
  details,
}: {
  title: string;
  eyebrow: string;
  icon: LucideIcon;
  children: ReactNode;
  path: string;
  action: string;
  details?: [string, string][];
}) {
  return (
    <main className={ui.root}>
      <div className={ui.container}>
        <a href={base} className={ui.mark}>
          <img
            src={base + "/marca.svg"}
            width="175"
            height="56"
            alt="4D Tech - Sistemas"
          />
        </a>
        <section className={ui.sheet}>
          <span className={ui.pill}>
            <Icon size={24} aria-hidden />
            {eyebrow}
          </span>
          <h1>{title}</h1>
          {details && (
            <dl>
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {children}
          <a className={ui.action} href={base + path}>
            {action}
            <ArrowUpRight size={20} aria-hidden />
          </a>
        </section>
        <a className={ui.back} href={base}>
          <ArrowLeft size={17} aria-hidden /> Voltar ao portfólio
        </a>
      </div>
    </main>
  );
}
