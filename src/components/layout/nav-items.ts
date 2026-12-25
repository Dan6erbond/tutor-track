import { linkOptions } from "@tanstack/react-router";
import {
  BookOpen,
  BookOpenCheck,
  Files,
  FileText,
  GraduationCap,
  LayoutDashboard,
} from "lucide-react";

/** Pages of the app, for the navigation bars and the search dialog. */
export const NAV_ITEMS = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    // Every page is below /app, so only the exact path counts as active.
    link: linkOptions({ to: "/app", activeOptions: { exact: true } }),
    isOnPhoneBar: true,
  },
  {
    label: "Sessions",
    icon: BookOpenCheck,
    link: linkOptions({ to: "/app/sessions" }),
    isOnPhoneBar: true,
  },
  {
    label: "Students",
    icon: GraduationCap,
    link: linkOptions({ to: "/app/students" }),
    isOnPhoneBar: true,
  },
  {
    label: "Subjects",
    icon: BookOpen,
    link: linkOptions({ to: "/app/subjects" }),
    isOnPhoneBar: false,
  },
  {
    label: "Documents",
    icon: Files,
    link: linkOptions({ to: "/app/documents" }),
    isOnPhoneBar: true,
  },
  {
    label: "Templates",
    icon: FileText,
    link: linkOptions({ to: "/app/templates" }),
    isOnPhoneBar: false,
  },
];
