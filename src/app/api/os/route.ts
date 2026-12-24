import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { currentRole, financeSummary, listCompanies, listContacts, listStaff, listTasks, searchAll, staleLeads, campaignRoi } from "@/lib/os";
import { integrationStatuses } from "@/lib/integrations";
import { runAutomations } from "@/lib/automation";
import { can, canAny } from "@/lib/access_check";

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const url = new URL(request.url);
    const view = url.searchParams.get("view") ?? "today";
    const role = await currentRole(staff);
    const deny = (areas: string[]) => (!canAny(role, areas) ? json({ error: "دسترسی این بخش را ندارید" }, 403) : null);
    if (view === "today") {
      const [tasks, stale, outbox] = await Promise.all([
        canAny(role, ["crm", "tasks"]) ? listTasks({ today: true }) : Promise.resolve([]),
        can(role, "crm") ? staleLeads(3) : Promise.resolve([]),
        canAny(role, ["crm", "marketing"])
          ? sql("select * from outbox where status = 'draft' order by created_at desc limit 20")
          : Promise.resolve([]),
      ]);
      return json({ role, tasks, stale, outbox });
    }
    if (view === "crm") {
      const blocked = deny(["crm", "tasks"]);
      if (blocked) return blocked;
      const [contacts, companies, staffList, tasks, filters] = await Promise.all([
        listContacts(),
        listCompanies(),
        listStaff(),
        listTasks(),
        sql("select * from saved_filters order by name"),
      ]);
      return json({ role, contacts, companies, staff: staffList, tasks, filters });
    }
    if (view === "finance") {
      const blocked = deny(["finance", "finance_read"]);
      if (blocked) return blocked;
      return json({ role, ...(await financeSummary()) });
    }
    if (view === "automation") {
      const blocked = deny(["automation"]);
      if (blocked) return blocked;
      const [rules, logs] = await Promise.all([
        sql("select * from automation_rules order by name"),
        sql("select * from automation_logs order by created_at desc limit 40"),
      ]);
      return json({ role, rules, logs });
    }
    if (view === "marketing") {
      const blocked = deny(["marketing"]);
      if (blocked) return blocked;
      const [campaigns, posts, roi, outbox] = await Promise.all([
        sql("select * from campaigns order by created_at desc"),
        sql("select * from content_posts order by scheduled_at nulls last"),
        campaignRoi(),
        sql("select * from outbox order by created_at desc limit 30"),
      ]);
      return json({ role, campaigns, posts, roi, outbox, integrations: integrationStatuses() });
    }
    if (view === "search") {
      const blocked = deny(["crm", "finance", "finance_read"]);
      if (blocked) return blocked;
      return json(await searchAll(url.searchParams.get("q") ?? ""));
    }
    if (view === "integrations") {
      if (role === "viewer") return json({ error: "دسترسی تنظیمات را ندارید" }, 403);
      return json({ integrations: integrationStatuses(), role });
    }
    if (view === "intake") {
      const blocked = deny(["intake"]);
      if (blocked) return blocked;
      const logs = await sql("select * from intake_log order by created_at desc limit 30");
      return json({ logs, integrations: integrationStatuses() });
    }
    return json({ error: "نما نامعتبر" }, 400);
  });
}

export async function POST(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "automation")) return json({ error: "دسترسی اتوماسیون ندارید" }, 403);
    const body = (await request.json().catch(() => null)) as { action?: string } | null;
    if (body?.action === "run_automations") {
      const results = await runAutomations();
      return json({ results });
    }
    return json({ error: "اقدام نامعتبر" }, 400);
  });
}
