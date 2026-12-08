import {
  Gavel,
  UsersRound,
  BriefcaseBusiness,
  Building2,
  Scale,
  UserRound,
  LayoutGrid,
  CalendarDays,
  Folder,
  Users,
  FileText,
  Settings,
  LogOut,
  Search,
  Eye,
  EyeOff,
  Check,
  ArrowRight,

  Mail,
  Menu,
  X,
  Pencil,
  Trash2,
  Plus,
  ChevronDown,
  Bell,
  MessageSquare,
  Lock,
  Phone,
  Clock,
  BookOpen,
} from "lucide-react";

// Central icon registry.
// Preserves all existing icon names.
const LinkedInIcon = (props) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}><path d="M5 9v11M5 4.5v.5M10 20v-7a3 3 0 016 0v7M10 9v11" /></svg>; const ICONS = {
  gavel: Gavel,
  family: UsersRound,
  briefcase: BriefcaseBusiness,
  building: Building2,
  scales: Scale,
  user: UserRound,
  grid: LayoutGrid,
  calendar: CalendarDays,
  folder: Folder,
  users: Users,
  doc: FileText,
  settings: Settings,
  logout: LogOut,
  search: Search,
  eye: Eye,
  eyeoff: EyeOff,
  check: Check,
  arrow: ArrowRight,
  linkedin: LinkedInIcon,
  mail: Mail,
  menu: Menu,
  close: X,
  pencil: Pencil,
  trash: Trash2,
  plus: Plus,
  chevron: ChevronDown,
  bell: Bell,
  message: MessageSquare,
  lock: Lock,
  phone: Phone,
  clock: Clock,
  book: BookOpen,
};

export default function Icon({ name, size = 20, className = "", ...rest }) {
  const Component = ICONS[name] || FileText;

  return (
    <Component
      className={`icon ${className}`}
      size={size}
      color="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    />
  );
}

// Original JusticeLaw brand logo.
// Preserved without visual changes.
export function Logo({ size = 30, sub }) {
  return (
    <span className="logo">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        stroke="var(--gold)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M24 7v32M14 41h20M8 14h32M24 7a1.5 1.5 0 100-.1" />

        <path d="M8 14l-6 13a6.5 6.5 0 0012 0zM40 14l-6 13a6.5 6.5 0 0012 0zM2 27h12M34 27h12" />
      </svg>

      <span className="logo-text">
        <span className="logo-name">JusticeLaw</span>

        {sub && <small>{sub}</small>}
      </span>
    </span>
  );
}

