import { json } from "@/lib/auth";
import { requireApplicant } from "@/lib/applicant";
import { sql } from "@/lib/db";
import { getCaseByLead } from "@/lib/queries";

export async function GET(request: Request) {
  const account = await requireApplicant(request);
  if (account instanceof Response) return account;
  const appointments = await sql(
    "select id, starts_at, ends_at, status, channel, notes from appointments where lead_id = $1 order by starts_at desc",
    [account.lead_id],
  );
  const item = await getCaseByLead(account.lead_id!);
  return json({ appointments, embassy_at: item?.embassy_at ?? null });
}
