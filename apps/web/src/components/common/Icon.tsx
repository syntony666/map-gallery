import { forwardRef } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bike,
  BookOpenText,
  CalendarDays,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  Flag,
  Heart,
  Images,
  Library,
  List,
  Lock,
  LockOpen,
  MapPin,
  MessageSquareHeart,
  MoonStar,
  Navigation,
  Plus,
  RefreshCw,
  SquareMinus,
  SquarePen,
  SquarePlus,
  Stamp,
  Star,
  Sun,
  Trash2,
  TriangleAlert,
  Upload,
  X,
} from "lucide-react";

const HeartFill: LucideIcon = forwardRef((props, ref) => (
  <Heart fill="currentColor" {...props} ref={ref} />
));

const icons = {
  "arrow-left": ArrowLeft,
  "arrow-left-short": ArrowLeft,
  "arrow-repeat": RefreshCw,
  "arrow-right": ArrowRight,
  "arrow-up-right": ArrowUpRight,
  "bicycle": Bike,
  "book": BookOpenText,
  "calendar3": CalendarDays,
  "camera": Camera,
  "chat-square-heart": MessageSquareHeart,
  "check": Check,
  "check-circle": CircleCheck,
  "check-lg": Check,
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  "clock": Clock,
  "dash-square": SquareMinus,
  "exclamation-triangle": TriangleAlert,
  "flag": Flag,
  "flag-fill": Flag,
  "geo-alt": MapPin,
  "heart": Heart,
  "heart-fill": HeartFill,
  "images": Images,
  "journals": Library,
  "list": List,
  "lock": Lock,
  "moon-stars": MoonStar,
  "navigation": Navigation,
  "pencil-square": SquarePen,
  "plus-lg": Plus,
  "plus-square": SquarePlus,
  "stamp": Stamp,
  "star": Star,
  "sun": Sun,
  "trash3": Trash2,
  "unlock": LockOpen,
  "upload": Upload,
  "x": X,
  "x-lg": X,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

type IconProps = {
  name: IconName;
  className?: string;
};

/** Inline SVG icon sized in em so surrounding text-* classes set the
    glyph size. inline-block keeps it in the text flow — Tailwind
    preflight makes bare svgs display:block; -0.125em matches the
    baseline offset bootstrap-icons used on its ::before glyphs. */
export function Icon({ name, className = "" }: IconProps) {
  const Component = icons[name];
  return (
    <Component
      size="1em"
      aria-hidden="true"
      className={`inline-block shrink-0 ${className}`}
    />
  );
}
