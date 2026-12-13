import {
  Calendar,
  Cpu,
  Drama,
  GraduationCap,
  Laugh,
  Music,
  Trophy,
} from "lucide-react";

const CATEGORY_CONFIG = {
  music: {
    icon: Music,
    badgeClass: "bg-indigo-100 text-indigo-700 border-indigo-200",
    headerGradient: "from-indigo-600 via-indigo-500 to-purple-600",
  },
  technology: {
    icon: Cpu,
    badgeClass: "bg-purple-100 text-purple-700 border-purple-200",
    headerGradient: "from-purple-600 via-indigo-600 to-violet-600",
  },
  comedy: {
    icon: Laugh,
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    headerGradient: "from-indigo-500 via-violet-500 to-fuchsia-600",
  },
  workshop: {
    icon: GraduationCap,
    badgeClass: "bg-sky-100 text-sky-700 border-sky-200",
    headerGradient: "from-indigo-600 via-blue-600 to-purple-600",
  },
  sports: {
    icon: Trophy,
    badgeClass: "bg-emerald-100 text-emerald-700 border-emerald-200",
    headerGradient: "from-indigo-600 via-teal-600 to-purple-600",
  },
  theater: {
    icon: Drama,
    badgeClass: "bg-rose-100 text-rose-700 border-rose-200",
    headerGradient: "from-purple-600 via-fuchsia-600 to-indigo-600",
  },
};

const DEFAULT_CATEGORY = {
  icon: Calendar,
  badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  headerGradient: "from-indigo-600 to-purple-600",
};

export function getCategoryVisuals(category) {
  const normalized = String(category || "").trim().toLowerCase();
  return CATEGORY_CONFIG[normalized] || DEFAULT_CATEGORY;
}
