import { isUuid, withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { getDocumentBytes } from "@/lib/queries";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return withStaff(request, async () => {
    if (!isUuid(id)) return json({ error: "شناسه نامعتبر" }, 400);
    const doc = await getDocumentBytes(id);
    if (!doc) return json({ error: "مدرک پیدا نشد" }, 404);
    const bytes = Buffer.from(doc.bytes);
    return new Response(bytes, {
      headers: {
        "content-type": doc.mime,
        "content-disposition": `inline; filename="${encodeURIComponent(doc.filename)}"`,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  });
}
