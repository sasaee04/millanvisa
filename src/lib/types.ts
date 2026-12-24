export type Lead = {
  id: string;
  code: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  source: string;
  service: string | null;
  country: string | null;
  stage: string;
  score: number | null;
  heat: string | null;
  age: number | null;
  marital_status: string | null;
  family_notes: string | null;
  occupation: string | null;
  income_note: string | null;
  budget_note: string | null;
  travel_history: string | null;
  passport_status: string | null;
  city: string | null;
  notes: string | null;
  owner_name: string | null;
  next_action: string | null;
  due_at: string | null;
  estimated_value_eur: number | null;
  ai_consent: boolean;
  is_sample: boolean;
  lost_reason: string | null;
  first_response_at: string | null;
  created_at: string;
  updated_at: string;
  stage_entered_at: string;
  assignee_id?: string | null;
  contact_id?: string | null;
  tags?: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_content?: string | null;
  last_touch_at?: string | null;
  sla_due_at?: string | null;
  lifecycle_stage?: "lead" | "applicant" | "customer" | string | null;
  proposal_sent_at?: string | null;
  stall_reason?: string | null;
  next_followup_at?: string | null;
  win_probability?: number | null;
  converted_at?: string | null;
};

export type CaseRecord = {
  id: string;
  code: string;
  lead_id: string | null;
  title: string;
  service: string | null;
  country: string | null;
  stage: string;
  status_note: string | null;
  embassy_at: string | null;
  docs_complete: boolean;
  docs_deficient: boolean;
  outcome: string;
  owner_name: string | null;
  last_action_at: string | null;
  due_at: string | null;
  contract_signed_at: string | null;
  docs_completed_at: string | null;
  satisfaction_score: number | null;
  companions: string | null;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
};

export type DocumentRow = {
  id: string;
  case_id: string | null;
  lead_id: string | null;
  kind: string;
  filename: string;
  mime: string;
  size_bytes: number;
  review_status: string | null;
  review_text: string | null;
  is_sample: boolean;
  created_at: string;
};

export type ChecklistItem = {
  id: string;
  case_id: string;
  person_label: string;
  item_label: string;
  status: string;
  source_note: string | null;
};

export type Activity = {
  id: string;
  lead_id: string | null;
  case_id: string | null;
  actor: string | null;
  kind: string;
  summary: string;
  channel?: string | null;
  direction?: string | null;
  created_at: string;
};

export type AiOutput = {
  id: string;
  lead_id: string | null;
  case_id: string | null;
  skill: string;
  model: string | null;
  output_text: string;
  created_at: string;
};
