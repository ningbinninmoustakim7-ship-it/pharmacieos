import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET(req: Request) {
  return auth.handler({
    req,
    headers: await headers(),
  });
}

export async function POST(req: Request) {
  return auth.handler({
    req,
    headers: await headers(),
  });
}
