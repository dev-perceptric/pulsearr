import {
  Bell as LBell,
  BriefcaseBusiness as LBriefcaseBusiness,
  Crown as LCrown,
  Shield as LShield,
  Activity as LActivity,
  CalendarClock as LCalendarClock,
  Gauge as LGauge,
  Layers as LLayers,
  PencilLine as LPencilLine,
  Radar as LRadar,
  ArrowDown as LArrowDown,
  ArrowLeft as LArrowLeft,
  ArrowUp as LArrowUp,
  CalendarDays as LCalendarDays,
  Check as LCheck,
  CircleDollarSign as LCircleDollarSign,
  ChevronLeft as LChevronLeft,
  ChevronRight as LChevronRight,
  ChevronsUpDown as LChevronsUpDown,
  Contact as LContact,
  Copy as LCopy,
  Download as LDownload,
  Grid3x3 as LGrid3x3,
  CreditCard as LCreditCard,
  FileText as LFileText,
  Flag as LFlag,
  Footprints as LFootprints,
  House as LHouse,
  KeyRound as LKeyRound,
  ListFilter as LListFilter,
  LogIn as LLogIn,
  LogOut as LLogOut,
  Mail as LMail,
  Menu as LMenu,
  Bot as LBot,
  Plug as LPlug,
  Plus as LPlus,
  RotateCw as LRotateCw,
  Search as LSearch,
  Settings as LSettings,
  Share2 as LShare2,
  Globe as LGlobe,
  Trash as LTrash,
  TriangleAlert as LTriangleAlert,
  User as LUser,
  Users as LUsers,
  X as LX,
  ArrowRight as LArrowRight,
  ArrowUpRight as LArrowUpRight,
  Building2 as LBuilding2,
  CircleQuestionMark as LCircleQuestionMark,
  Lock as LLock,
  Monitor as LMonitor,
  MousePointerClick as LMousePointerClick,
  RotateCcw as LRotateCcw,
  TrendingDown as LTrendingDown,
  TrendingUp as LTrendingUp,
  Undo2 as LUndo2,
  UserCheck as LUserCheck,
  UserMinus as LUserMinus,
  UserPlus as LUserPlus,
  type LucideIcon,
} from "lucide-react";

// The app's icons: Lucide at a 1.75px stroke with round caps. 16px in tables and buttons,
// 18px in the sidebar and 22px in the phone's tab bar. Each takes a size and a className and takes the text color.

type P = { size?: number; className?: string };

function line(I: LucideIcon, name: string) {
  const Icon = ({ size = 16, className = "" }: P) => <I size={size} strokeWidth={1.75} className={`shrink-0 ${className}`} aria-hidden="true" />;
  Icon.displayName = name;
  return Icon;
}

export const ArrowDown = line(LArrowDown, "ArrowDown");
export const ArrowUp = line(LArrowUp, "ArrowUp");
export const ArrowLeft = line(LArrowLeft, "ArrowLeft");
export const Bell = line(LBell, "Bell");
export const Activity = line(LActivity, "Activity");
export const Briefcase = line(LBriefcaseBusiness, "Briefcase");
export const CalendarClock = line(LCalendarClock, "CalendarClock");
export const Crown = line(LCrown, "Crown");
export const Gauge = line(LGauge, "Gauge");
export const Layers = line(LLayers, "Layers");
export const Contact = line(LContact, "Contact");
export const Download = line(LDownload, "Download");
export const Grid = line(LGrid3x3, "Grid");
export const Pencil = line(LPencilLine, "Pencil");
export const Radar = line(LRadar, "Radar");
export const Shield = line(LShield, "Shield");
export const CalendarDays = line(LCalendarDays, "CalendarDays");
export const Check = line(LCheck, "Check");
export const ChevronLeft = line(LChevronLeft, "ChevronLeft");
export const ChevronRight = line(LChevronRight, "ChevronRight");
export const ChevronsUpDown = line(LChevronsUpDown, "ChevronsUpDown");
export const Coin = line(LCircleDollarSign, "Coin");
export const Copy = line(LCopy, "Copy");
export const CreditCard = line(LCreditCard, "CreditCard");
export const Footprints = line(LFootprints, "Footprints");
export const House = line(LHouse, "House");
export const KeyRound = line(LKeyRound, "KeyRound");
export const LogOut = line(LLogOut, "LogOut");
export const Mail = line(LMail, "Mail");
export const Menu = line(LMenu, "Menu");
export const Bot = line(LBot, "Bot");
export const Plug = line(LPlug, "Plug");
export const Plus = line(LPlus, "Plus");
export const Refresh = line(LRotateCw, "Refresh");
export const SearchIcon = line(LSearch, "SearchIcon");
export const Settings = line(LSettings, "Settings");
export const Share = line(LShare2, "Share");
export const Globe = line(LGlobe, "Globe");
export const FileText = line(LFileText, "FileText");
export const Flag = line(LFlag, "Flag");
export const Filter = line(LListFilter, "Filter");
export const LogIn = line(LLogIn, "LogIn");
export const Warning = line(LTriangleAlert, "Warning");
export const Trash = line(LTrash, "Trash");
export const UserIcon = line(LUser, "UserIcon");
export const Users = line(LUsers, "Users");
export const X = line(LX, "X");
export const ArrowRight = line(LArrowRight, "ArrowRight");
export const External = line(LArrowUpRight, "External");
export const Building = line(LBuilding2, "Building");
export const Question = line(LCircleQuestionMark, "Question");
export const Lock = line(LLock, "Lock");
export const Monitor = line(LMonitor, "Monitor");
export const Pointer = line(LMousePointerClick, "Pointer");
export const Again = line(LRotateCcw, "Again");
export const TrendingDown = line(LTrendingDown, "TrendingDown");
export const TrendingUp = line(LTrendingUp, "TrendingUp");
export const Undo = line(LUndo2, "Undo");
export const UserCheck = line(LUserCheck, "UserCheck");
export const UserMinus = line(LUserMinus, "UserMinus");
export const UserPlus = line(LUserPlus, "UserPlus");

/** Stripe's mark in the text's color, for buttons that open or connect Stripe. Beside an account, its own colors come
 *  from public/logos. */
export function StripeIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path fill="currentColor" fillRule="evenodd" d="M5.5 1h13A4.5 4.5 0 0 1 23 5.5v13a4.5 4.5 0 0 1-4.5 4.5h-13A4.5 4.5 0 0 1 1 18.5v-13A4.5 4.5 0 0 1 5.5 1Zm.5 17 12-2.6V6L6 8.6z" />
    </svg>
  );
}

/** Google's "G", in its own colors, for sign-in buttons and the Google logo. */
export function GoogleIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
