import { withStaff } from "@/lib/api";
import { json } from "@/lib/auth";
import { sql } from "@/lib/db";
import { currentRole } from "@/lib/os";
import { can } from "@/lib/roles";

const FLOW = [
  { id: "lead", label: "سرنخ", hint: "ثبت اولیه", href: "/leads", stages: ["new"] },
  { id: "scoring", label: "امتیازدهی", hint: "داغ / گرم / سرد", href: "/pipeline", stages: ["scored"] },
  { id: "consultation", label: "مشاوره", hint: "جلسه رایگان", href: "/booking", stages: ["consultation"] },
  { id: "assessment", label: "ارزیابی", hint: "پیش‌ارزیابی شرایط", href: "/pipeline", stages: ["qualified"] },
  { id: "quote", label: "پیشنهاد و قرارداد", hint: "پیشنهاد، امضا و پرداخت", href: "/finance", stages: ["proposal", "contract"] },
  { id: "documents", label: "مدارک", hint: "جمع‌آوری و بررسی", href: "/documents", stages: ["documents"] },
  { id: "filing", label: "تشکیل پرونده", hint: "پرونده فعال", href: "/cases", stages: [] },
  { id: "embassy", label: "سفارت", hint: "وقت و پیگیری", href: "/cases", stages: ["embassy"] },
  { id: "result", label: "نتیجه", hint: "تأیید یا رد", href: "/pipeline", stages: ["approved", "lost"] },
  { id: "aftercare", label: "پس از فروش", hint: "رضایت و معرفی", href: "/cases", stages: [] },
] as const;

export async function GET(request: Request) {
  return withStaff(request, async (staff) => {
    const role = await currentRole(staff);
    if (!can(role, "crm") && !can(role, "booking")) return json({ error: "دسترسی فرایندها را ندارید" }, 403);
    const leads = await sql<{ stage: string; n: number; sla: number }>(
      `select stage,
              count(*)::int as n,
              count(*) filter (where sla_due_at is not null and sla_due_at < now() and stage not in ('approved','lost'))::int as sla
       from leads
       group by stage`,
    );
    const cases = await sqlOneCounts();
    const byStage = new Map(leads.map((row) => [row.stage, row]));
    const steps = FLOW.map((step) => {
      if (step.id === "filing") return { ...step, count: cases.openCases, sla: cases.overdueCases };
      if (step.id === "aftercare") return { ...step, count: cases.aftercare, sla: 0 };
      const count = step.stages.reduce((sum, stage) => sum + (byStage.get(stage)?.n ?? 0), 0);
      const sla = step.stages.reduce((sum, stage) => sum + (byStage.get(stage)?.sla ?? 0), 0);
      return { ...step, count, sla };
    });
    return json({ steps, role });
  });
}

async function sqlOneCounts() {
  const row = await sql<{ open_cases: number; overdue_cases: number; aftercare: number }>(
    `select
       count(*) filter (where outcome = 'pending')::int as open_cases,
       count(*) filter (where outcome = 'pending' and due_at is not null and due_at < now())::int as overdue_cases,
       count(*) filter (where outcome <> 'pending' or satisfaction_score is not null)::int as aftercare
     from cases`,
  );
  return {
    openCases: row[0]?.open_cases ?? 0,
    overdueCases: row[0]?.overdue_cases ?? 0,
    aftercare: row[0]?.aftercare ?? 0,
  };
}
