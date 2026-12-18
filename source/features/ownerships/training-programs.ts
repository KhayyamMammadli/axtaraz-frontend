import catalog from "./aveo-catalog.json";

// Public catalogue, live groups and ready self-study packages at aveoacademy.az, 2026-12-16.
// Preserve a single listing per official programme, even when it offers both formats.
export type TrainingProgram = {
  id: number;
  slug: string;
  title: string;
  cover: string;
  description: string;
  subject: string;
  group?: { path: string; price: number; start: string; end: string | null; duration: string; time: string; trainer: string };
  package?: { path: string; price: number; previous: number; weeks: number };
};

export const trainingPrograms: TrainingProgram[] = catalog;
