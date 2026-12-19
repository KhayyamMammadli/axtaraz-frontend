import { permanentRedirect } from "next/navigation";

// Old address of AveoAcademy (shared links, QR cards): its short address is /own/aveo-academy
export default function OldAveoAcademyPage() {
  permanentRedirect("/own/aveo-academy");
}
