import { academyId } from "./business-cards";
import type { Listing } from "@/features/listings/data";

// Reviewed destinations only. Never accept a URL from a seller, a listing description or query params.
const programs = new Map([
  ["218", "/programs/program-pmp/live-groups/b6018e9f-6c22-4341-913d-5e559758cbae"],
  ["217", "/self-study/psm1pspo1-self-study-d9a35f23be"],
  ["216", "/programs/program-capm-live/live-groups/40152f6a-219a-49a8-bfe8-62e5cc8b9a7f"],
  ["215", "/self-study/program-psm1-self-study"],
  ["214", "/self-study/psm2-self-study-0bfcda4796"],
  ["213", "/self-study/program-pspo1-self-study"],
  ["212", "/self-study/pspo2-self-study-e699cae12d"],
  ["211", "/self-study/psm_ii_v_pspo_ii_hazrlg-self-study-2161ed158c"],
  ["210", "/programs/program-pgmp"],
  ["209", "/programs/program-pfmp"],
  ["208", "/programs/program-pmipba"],
  ["207", "/programs/program-pmisp"],
  ["206", "/programs/program-itil4"],
  ["205", "/programs/program-pmiacp-self-study-2"],
  ["204", "/programs/communication-live-c3e66973bc"],
  ["203", "/programs/conflict_management-live-7014b61d1f"],
  ["202", "/programs/program-stakeholder_engagement-live"],
  ["201", "/programs/program-emotional_intelligence-live"],
  ["200", "/programs/program-change_management-live"],
  ["199", "/programs/program-design_thinking-live"],
  ["198", "/programs/program-leadership_managers-live"],
  ["197", "/programs/program-strategic_planning-live"],
  ["196", "/programs/program-okr_goals-live"],
  ["195", "/programs/program-risk_management-live"],
  ["194", "/programs/program-program_management-live"],
  ["193", "/programs/program-portfolio_management-live"],
  ["192", "/programs/program-business_analysis-live"],
  ["191", "/programs/program-product_management-live"],
  ["190", "/programs/program-data_decision_making-live"],
  ["189", "/programs/program-it_service_management-live"],
  ["188", "/programs/program-agile_methods-live"],
  ["187", "/programs/program-agile_hr-live"],
  ["186", "/programs/program-academic_writing-live"],
  ["185", "/programs/program-teacher_development-live"],
  ["184", "/programs/program-ibdp_literature_a-live"],
  ["183", "/programs/program-azerbaijani_miq_dim-live"],
  ["182", "/programs/program-ib_education-live"],
  ["181", "/programs/program-backend_masterclass-live"],
  ["180", "/programs/program-frontend_masterclass-live"],
  ["179", "/programs/program-pmo_team_training-live"],
  ["178", "/programs/program-agile_team_training-live"],
  ["177", "/programs/program-qa_procurement-live"],
  ["176", "/programs/program-lean_dusunc_v_liderlik-live"],
  ["175", "/programs/program-komanda_quruculugu-live"],
  ["174", "/programs/program-strateji_kommunikasiya-live"],
  ["173", "/programs/program-it_texnik_comptia_a-live"],
  ["172", "/programs/program-python_v_sql_il_proqram_tminatnn_hazrlanmas-live"],
  ["171", "/programs/program-layih_idaretm-live"],
]);

export function academyProgram(profileId: number | undefined, listing: Pick<Listing, "id" | "business">) {
  if (profileId !== academyId || listing.business?.id !== academyId) return;
  const path = programs.get(listing.id);
  if (path) return "https://aveoacademy.az" + path;
}
