import { sql } from "./db";
import { campaignRoi } from "./os";
import { STAGES } from "./catalog";

const STAGE_WEIGHT: Record<string, number> = {
  new: 0.05,
  scored: 0.1,
  qualified: 0.2,
  consultation: 0.35,
  proposal: 0.5,
  contract: 0.7,
  documents: 0.8,
  embassy: 0.9,
  approved: 1,
  lost: 0,
};

export async function managementReports() {
  const leads = await sql<{
    stage: string;
    source: string;
    owner_name: string | null;
    estimated_value_eur: number | null;
    created_at: string;
  }>("select stage, source, owner_name, estimated_value_eur, created_at from leads");
  const invoices = await sql<{ total_eur: number; paid_eur: number; due_at: string | null; status: string; assignee_id: string | null }>(
    "select total_eur, paid_eur, due_at, status, assignee_id from invoices",
  );
  const staff = await sql<{ id: string; full_name: string }>("select id, full_name from staff_members");
  const stageCounts = leads.reduce<Record<string, number>>((acc, lead) => {
    acc[lead.stage] = (acc[lead.stage] ?? 0) + 1;
    return acc;
  }, {});
  const funnel = STAGES.map((stage, index) => {
    const count = stageCounts[stage.id] ?? 0;
    const reached = STAGES.slice(index).reduce((sum, item) => sum + (stageCounts[item.id] ?? 0), 0);
    const previous = index === 0 ? leads.length : STAGES.slice(index - 1).reduce((sum, item) => sum + (stageCounts[item.id] ?? 0), 0);
    return {
      stage: stage.id,
      count,
      rate: leads.length ? Math.round((count / leads.length) * 100) : 0,
      conversion: stage.id === "lost"
        ? (leads.length ? Math.round((count / leads.length) * 100) : 0)
        : previous ? Math.round((reached / previous) * 100) : 0,
    };
  });
  const bySource = Object.entries(
    leads.reduce<Record<string, { leads: number; approved: number }>>((acc, lead) => {
      acc[lead.source] ??= { leads: 0, approved: 0 };
      acc[lead.source].leads += 1;
      if (lead.stage === "approved") acc[lead.source].approved += 1;
      return acc;
    }, {}),
  ).map(([source, row]) => ({ source, ...row, conversion: row.leads ? Math.round((row.approved / row.leads) * 100) : 0 }));
  const byConsultant = Object.entries(
    leads.reduce<Record<string, { leads: number; approved: number; pipeline: number }>>((acc, lead) => {
      const key = lead.owner_name || "بدون مسئول";
      acc[key] ??= { leads: 0, approved: 0, pipeline: 0 };
      acc[key].leads += 1;
      if (lead.stage === "approved") acc[key].approved += 1;
      acc[key].pipeline += Number(lead.estimated_value_eur ?? 0);
      return acc;
    }, {}),
  )
    .map(([name, row]) => ({ name, ...row, conversion: row.leads ? Math.round((row.approved / row.leads) * 100) : 0 }))
    .sort((a, b) => b.approved - a.approved || b.pipeline - a.pipeline);
  const cohorts = Object.entries(
    leads.reduce<Record<string, { leads: number; approved: number }>>((acc, lead) => {
      const created = new Date(lead.created_at);
      const month = Number.isNaN(created.getTime()) ? "نامشخص" : created.toISOString().slice(0, 7);
      acc[month] ??= { leads: 0, approved: 0 };
      acc[month].leads += 1;
      if (lead.stage === "approved") acc[month].approved += 1;
      return acc;
    }, {}),
  ).map(([month, row]) => ({ month, ...row }));
  const forecast = leads.reduce((sum, lead) => sum + Number(lead.estimated_value_eur ?? 0) * (STAGE_WEIGHT[lead.stage] ?? 0.1), 0);
  const now = Date.now();
  const aging = { current: 0, d30: 0, d60: 0, d90: 0 };
  for (const invoice of invoices) {
    const remain = Math.max(0, Number(invoice.total_eur) - Number(invoice.paid_eur));
    if (!remain) continue;
    const due = invoice.due_at ? new Date(invoice.due_at).getTime() : now;
    const days = Math.floor((now - due) / 86400000);
    if (days <= 0) aging.current += remain;
    else if (days <= 30) aging.d30 += remain;
    else if (days <= 60) aging.d60 += remain;
    else aging.d90 += remain;
  }
  return {
    funnel,
    bySource,
    leaderboard: byConsultant,
    cohorts,
    forecast: Math.round(forecast),
    aging,
    roi: await campaignRoi(),
    staffCount: staff.length,
  };
}

export function reportsExcelXml(report: Awaited<ReturnType<typeof managementReports>>) {
  const rows: string[][] = [
    ["بخش", "کلید", "مقدار"],
    ...report.funnel.map((row) => ["قیف", row.stage, `${row.count} / تبدیل ${row.conversion}%`] as string[]),
    ...report.bySource.map((row) => ["منبع", row.source, `${row.conversion}%`] as string[]),
    ...report.leaderboard.map((row) => ["مشاور", row.name, String(row.approved)] as string[]),
    ...report.cohorts.map((row) => ["کوهورت", row.month, `${row.approved}/${row.leads}`] as string[]),
    ...report.roi.map((row) => ["بازاریابی", String(row.campaign), String(row.revenue)] as string[]),
    ["پیش‌بینی", "وزن مرحله", String(report.forecast)],
    ["مطالبات", "جاری", String(report.aging.current)],
    ["مطالبات", "۳۰ روز", String(report.aging.d30)],
    ["مطالبات", "۶۰ روز", String(report.aging.d60)],
    ["مطالبات", "۹۰+", String(report.aging.d90)],
  ];
  const cells = rows
    .map((row) => `<Row>${row.map((cell) => `<Cell><Data ss:Type="String">${escapeXml(cell)}</Data></Cell>`).join("")}</Row>`)
    .join("");
  return `<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="گزارش"><Table>${cells}</Table></Worksheet></Workbook>`;
}

function escapeXml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
