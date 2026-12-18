import type { TrainingProgram } from "./training-programs";

const academyOrigin = "https://aveoacademy.az";
const offerPath = /^\/(?:self-study\/[\w-]+|programs\/[\w-]+\/live-groups\/[\w-]+)$/;

export function programPath(program: TrainingProgram) {
  const path = program.package?.path ?? program.group?.path;
  // Legacy links to programmes without a current offer still open the official catalogue.
  return academyOrigin + (path && offerPath.test(path) ? path : "/programs/" + encodeURIComponent(program.slug));
}
