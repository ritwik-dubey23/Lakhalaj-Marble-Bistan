'use client';

import React from 'react';
import {
  Menu,
  Search,
  LayoutGrid,
  Store,
  MapPin,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  X,
  Phone,
  Bath,
  Layers,
  Car,
  Utensils,
  Sparkles,
  Edit3,
  Trash2,
  Trash,
  Plus,
  PlusCircle,
  ZoomIn,
  ZoomOut,
  Share2,
  MessageSquare,
  SlidersHorizontal,
  CheckCircle,
  CheckCircle2,
  AlertTriangle,
  Camera,
  RefreshCw,
  UploadCloud,
  User,
  UserCheck,
  Package,
  Film,
  Images,
  PieChart,
  CheckSquare,
  LayoutDashboard,
  Bookmark,
  FolderX,
  FolderKanban,
  Headphones,
  Info,
  ExternalLink,
  Send,
  Building2,
  Ruler,
  LogOut,
  Lock,
  Mail,
  Settings,
  Home,
  MessageCircle,
  Eye,
  EyeOff,
  Shield,
  Clock,
  ArrowUpRight,
  Image as ImageIcon,
} from 'lucide-react';

interface IconProps {
  name: string;
  className?: string;
  size?: number;
}

const WhatsAppGlyph: React.FC<{ className?: string; size?: number }> = ({
  className = '',
  size = 18,
}) => (
  <svg
    viewBox="0 0 32 32"
    width={size}
    height={size}
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M16.004 2.667C8.64 2.667 2.667 8.64 2.667 16c0 2.353.615 4.651 1.784 6.675L2.56 29.44l6.949-1.821A13.28 13.28 0 0 0 16.004 29.333C23.367 29.333 29.333 23.36 29.333 16c0-7.36-5.966-13.333-13.329-13.333zm0 24.395a11.02 11.02 0 0 1-5.619-1.54l-.403-.24-4.123 1.081 1.1-4.019-.263-.417A10.97 10.97 0 0 1 4.94 16c0-6.101 4.963-11.064 11.064-11.064 6.101 0 11.061 4.963 11.061 11.064 0 6.101-4.96 11.062-11.061 11.062zm6.068-8.288c-.332-.167-1.968-.971-2.273-1.081-.305-.111-.527-.167-.748.167-.222.332-.859 1.081-1.053 1.303-.194.222-.388.249-.72.083-.332-.167-1.404-.517-2.675-1.651-.989-.881-1.657-1.971-1.851-2.303-.194-.332-.021-.512.145-.677.15-.149.332-.388.499-.582.167-.194.222-.332.332-.554.111-.222.056-.416-.028-.582-.083-.167-.748-1.802-1.025-2.467-.27-.648-.544-.56-.748-.571-.194-.01-.416-.012-.638-.012-.222 0-.582.083-.887.416-.305.332-1.164 1.137-1.164 2.772 0 1.635 1.192 3.215 1.358 3.437.167.222 2.345 3.58 5.68 5.02.793.343 1.413.547 1.896.7.797.253 1.522.217 2.096.132.639-.096 1.968-.805 2.245-1.582.277-.776.277-1.441.194-1.582-.083-.139-.305-.222-.637-.388z" />
  </svg>
);

export const Icon: React.FC<IconProps> = ({ name, className = '', size = 18 }) => {
  const iconMap: Record<string, React.ComponentType<{ className?: string; size?: number }>> = {
    // Navigation & header
    menu: Menu,
    search: Search,
    person: User,
    shield_person: UserCheck,
    admin_panel_settings: UserCheck,
    shield: Shield,
    arrow_back: ArrowLeft,
    arrow_forward: ArrowRight,
    arrow_up: ArrowUp,
    arrow_down: ArrowDown,
    arrow_up_right: ArrowUpRight,
    chevron_left: ChevronLeft,
    chevron_right: ChevronRight,
    article: FileText,
    description: FileText,
    close: X,
    cancel: X,
    expand_more: ChevronRight,
    home: Home,
    logout: LogOut,
    lock: Lock,
    mail: Mail,
    settings: Settings,
    eye: Eye,
    eye_off: EyeOff,

    // Store & Location
    storefront: Store,
    store: Store,
    location_on: MapPin,
    pin_drop: MapPin,
    call: Phone,
    whatsapp: WhatsAppGlyph,
    support_agent: Headphones,
    clock: Clock,

    // Categories
    category: LayoutGrid,
    grid_view: LayoutGrid,
    bathtub: Bath,
    layers: Layers,
    local_parking: Car,
    countertops: Utensils,
    kitchen: Utensils,
    grain: Sparkles,
    landscape: Sparkles,
    wallpaper: ImageIcon,
    collections: Images,
    folder_special: FolderKanban,
    collections_bookmark: Bookmark,
    filter: Images,
    photo_library: Images,

    // Actions
    add: Plus,
    add_box: PlusCircle,
    add_circle: PlusCircle,
    add_photo_alternate: Camera,
    add_a_photo: Camera,
    edit: Edit3,
    edit_note: Edit3,
    edit_document: Edit3,
    delete: Trash2,
    delete_forever: Trash2,
    delete_sweep: Trash,
    zoom_in: ZoomIn,
    zoom_out: ZoomOut,
    share: Share2,
    chat: MessageSquare,
    message: MessageCircle,
    tune: SlidersHorizontal,
    photo_camera: Camera,
    sync_alt: RefreshCw,
    cloud_upload: UploadCloud,
    send: Send,
    request_quote: Send,

    // Status & indicators
    verified: CheckCircle2,
    check_circle: CheckCircle,
    warning: AlertTriangle,
    error: AlertTriangle,
    info: Info,
    task_alt: CheckSquare,
    rule_folder: FolderX,
    open_in_new: ExternalLink,
    straighten: Ruler,
    flare: Sparkles,

    // Dashboard & Metrics
    space_dashboard: LayoutDashboard,
    camera_roll: Film,
    pie_chart: PieChart,
    inventory_2: Package,
    architecture: Building2,
  };

  const Component = iconMap[name.toLowerCase()] || LayoutGrid;

  return (
    <span className={`inline-flex items-center justify-center shrink-0 ${className}`}>
      <Component size={size} className="shrink-0" />
    </span>
  );
};

export default Icon;
