import {
  LayoutDashboard,
  CalendarClock,
  Images,
  Cable,
  Clock3,
  Layers3,
  UploadCloud,
  Link2,
  MessageSquareText,
} from "lucide-react";

export const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/calendar", label: "Calendar", icon: CalendarClock },
  { href: "/schedule", label: "Scheduler", icon: Clock3 },
  { href: "/templates", label: "Templates", icon: Layers3 },
  { href: "/bulk", label: "Bulk", icon: UploadCloud },
  { href: "/links", label: "Links", icon: Link2 },
  { href: "/engagement", label: "Engagement", icon: MessageSquareText },
  { href: "/media", label: "Media", icon: Images },
  { href: "/integrations", label: "Integrations", icon: Cable },
];
