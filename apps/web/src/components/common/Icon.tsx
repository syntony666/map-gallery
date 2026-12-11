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
  "bi-arrow-left": ArrowLeft,
  "bi-arrow-left-short": ArrowLeft,
  "bi-arrow-repeat": RefreshCw,
  "bi-arrow-right": ArrowRight,
  "bi-arrow-up-right": ArrowUpRight,
  "bi-bicycle": Bike,
  "bi-book": BookOpenText,
  "bi-calendar3": CalendarDays,
  "bi-camera": Camera,
  "bi-chat-square-heart": MessageSquareHeart,
  "bi-check": Check,
  "bi-check-circle": CircleCheck,
  "bi-check-lg": Check,
  "bi-chevron-left": ChevronLeft,
  "bi-chevron-right": ChevronRight,
  "bi-clock": Clock,
  "bi-dash-square": SquareMinus,
  "bi-exclamation-triangle": TriangleAlert,
  "bi-flag": Flag,
  "bi-flag-fill": Flag,
  "bi-geo-alt": MapPin,
  "bi-heart": Heart,
  "bi-heart-fill": HeartFill,
  "bi-images": Images,
  "bi-journals": Library,
  "bi-list": List,
  "bi-lock": Lock,
  "bi-moon-stars": MoonStar,
  "bi-navigation": Navigation,
  "bi-pencil-square": SquarePen,
  "bi-plus-lg": Plus,
  "bi-plus-square": SquarePlus,
  "bi-stamp": Stamp,
  "bi-star": Star,
  "bi-sun": Sun,
  "bi-trash3": Trash2,
  "bi-unlock": LockOpen,
  "bi-upload": Upload,
  "bi-x": X,
  "bi-x-lg": X,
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
