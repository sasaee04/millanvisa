import { randomUUID } from "node:crypto";
import { sql } from "./db";
import { addActivity, getCaseByLead, getLead, nextCaseCode } from "./queries";

export async function openCaseForLead(leadId: string, actor = "سامانه") {
  const existing = await getCaseByLead(leadId);
  if (existing) return existing;
  const lead = await getLead(leadId);
  if (!lead) return null;
  const caseId = randomUUID();
  const code = await nextCaseCode();
  await sql(
    `insert into cases (id, code, lead_id, title, service, country, stage, owner_name, last_action_at, companions, is_sample)
     values ($1,$2,$3,$4,$5,$6,$7,$8,now(),$9,false)`,
    [caseId, code, leadId, `${lead.full_name} — پرونده`, lead.service, lead.country, lead.stage || "new", lead.owner_name, lead.family_notes],
  );
  await addActivity({
    leadId,
    caseId,
    actor,
    kind: "case",
    summary: `پرونده ${code} برای پیگیری متقاضی باز شد`,
  });
  return getCaseByLead(leadId);
}
