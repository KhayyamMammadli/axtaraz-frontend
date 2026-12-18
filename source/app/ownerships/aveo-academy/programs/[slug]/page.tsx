import { notFound, redirect } from "next/navigation";
import { localTrainingCenter } from "@/features/ownerships/local-business";
import { programPath } from "@/features/ownerships/program-path";
import { trainingPrograms } from "@/features/ownerships/training-programs";

export const metadata = { title: "AveoAcademy · Təlim proqramı", robots: { index: false, follow: false } };

export default async function TrainingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const program = trainingPrograms.find(item => item.slug === slug);
  if (!localTrainingCenter() || !program) notFound();
  redirect(programPath(program));
}
