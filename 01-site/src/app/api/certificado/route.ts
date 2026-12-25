import { database } from "@/server/db";
import { issueRequest } from "./issuer";

export async function POST(request: Request) {
  return issueRequest(request, database);
}
