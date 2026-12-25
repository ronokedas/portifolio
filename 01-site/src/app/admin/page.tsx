import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { enabled, session } from "@/server/auth";
import { database } from "@/server/db";
import { list } from "@/server/panel";
import { whatsapp } from "@/server/whatsappService";
import { Login, Dashboard } from "./workspace";

export const metadata = {
  title: "Painel de contatos",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const requestHeaders = await headers();
  if (!enabled(requestHeaders)) notFound();
  const store = database();
  const auth = session(store, requestHeaders);
  if (!auth) return <Login />;
  return (
    <Dashboard
      initial={list(store, {})}
      csrf={auth.csrf}
      expires={auth.expires}
      active={whatsapp.active()}
    />
  );
}
