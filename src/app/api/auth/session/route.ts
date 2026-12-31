import { NextRequest, NextResponse } from "next/server";
import { accountFor, auth } from "@/lib/server/auth";

export async function GET(request: NextRequest) {
  const { client, finish } = auth(request);
  const account = client ? accountFor((await client.auth.getUser()).data.user) : null;
  return finish(NextResponse.json({ authenticated: !!account, account }));
}
