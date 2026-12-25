import { json } from "@/lib/auth";
import { requireApplicant } from "@/lib/applicant";
import { getCaseByLead, getLead, listChecklist } from "@/lib/queries";
import { sql } from "@/lib/db";
import { openCaseForLead } from "@/lib/case_open";

export async function GET(request: Request) {
  const account = await requireApplicant(request);
  if (account instanceof Response) return account;
  const lead = await getLead(account.lead_id!);
  const requestRow = await sql("select tracking_code, process_name, status, stage_label, created_at from service_requests where lead_id = $1 order by created_at desc", [account.lead_id]);
  if (requestRow.length && !(await getCaseByLead(account.lead_id!))) await openCaseForLead(account.lead_id!, "پذیرش متقاضی");
  const item = await getCaseByLead(account.lead_id!);
  const checklist = item ? await listChecklist(item.id) : [];
  return json({ lead, case: item, requests: requestRow, checklist });
}
