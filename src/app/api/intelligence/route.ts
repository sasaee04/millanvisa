import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { listLeads } from "@/lib/queries";
import { buildMilanOverview, intelligenceForLead, kanbanTotals } from "@/lib/crm_adapt";
import { pendingAgentCount } from "@/lib/agent_queue";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/access_check";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm")) return json({ error: "دسترسی هوش فروش را ندارید" }, 403);
    const url = new URL(request.url);
    const leadId = url.searchParams.get("leadId");
    const leads = await listLeads();
    const activities = await sql<{ id: string; lead_id: string | null; case_id: string | null; actor: string | null; kind: string; summary: string; channel: string | null; direction: string | null; created_at: string }>(
      "select * from activities order by created_at desc limit 400",
    );
    const requestRows = await sql<{ lead_id: string | null; process_key: string; process_name: string; tracking_code: string; status: string }>(
      "select lead_id, process_key, process_name, tracking_code, status from service_requests",
    );
    if (leadId) {
      const lead = leads.find((item) => item.id === leadId);
      if (!lead) return json({ error: "سرنخ پیدا نشد" }, 404);
      const requests = requestRows
        .filter((item) => item.lead_id === leadId)
        .map((item, index) => ({
          id: index + 1,
          customer_id: 1,
          process_key: item.process_key,
          process_name: item.process_name,
          business_key: item.tracking_code,
          status: item.status,
        }));
      return json({ intelligence: intelligenceForLead(lead, activities.filter((item) => item.lead_id === leadId), requests) });
    }
    const idByLead = new Map(leads.map((lead, index) => [lead.id, index + 1]));
    const requests = requestRows
      .filter((item) => item.lead_id && idByLead.has(item.lead_id))
      .map((item, index) => ({
        id: index + 1,
        customer_id: idByLead.get(item.lead_id!)!,
        process_key: item.process_key,
        process_name: item.process_name,
        business_key: item.tracking_code,
        status: item.status,
      }));
    const built = buildMilanOverview(leads, activities, requests, await pendingAgentCount());
    return json({
      stalled: built.stalled,
      at_risk: built.at_risk,
      pending_agent_actions: built.overview.pending_agent_actions,
      weighted_pipeline_eur: built.overview.weighted_pipeline_m_toman,
      kanban: kanbanTotals(leads),
    });
  });
}
