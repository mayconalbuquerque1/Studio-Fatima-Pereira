import { db } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { exportClientData } from "@/lib/domain/clients";
import { isUuid } from "@/lib/ids";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser())) return Response.json({ error: "Não autorizado" }, { status: 401 });
  const { id } = await params;
  if (!isUuid(id)) return Response.json({ error: "Não encontrado" }, { status: 404 });
  const data = await exportClientData(db, id);
  if (!data) return Response.json({ error: "Não encontrado" }, { status: 404 });
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="dados-cliente-${id.slice(0, 8)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
