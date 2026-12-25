import { database, purge, transaction } from "@/server/db";
import { json, safe } from "@/server/http";

export const dynamic = "force-dynamic";
export function GET() {
  return safe(() => {
    const { db } = database();
    transaction(db, () => purge(db, Date.now()));
    return json({ ok: true });
  });
}
