import { db } from "@/db";
import { matches } from "@/db/schema";
import { desc, asc } from "drizzle-orm";
export async function GET() {
  return Response.json(
    await db
      .select()
      .from(matches)
      .orderBy(desc(matches.kills), asc(matches.deaths), desc(matches.id))
      .limit(10),
  );
}
export async function POST(req: Request) {
  const m = await req.json().catch(() => null);
  if (
    typeof m?.name !== "string" ||
    !m.name.trim() ||
    m.name.length > 16 ||
    ![0, 1].includes(m.arena) ||
    ![m.kills, m.deaths].every(
      (x) => Number.isInteger(x) && x >= 0 && x <= 100,
    ) ||
    m.kills > 20
  )
    return new Response(null, { status: 400 });
  await db
    .insert(matches)
    .values({ name: m.name, kills: m.kills, deaths: m.deaths, arena: m.arena });
  return Response.json(true);
}
