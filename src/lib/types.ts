export type Section = {
  id: number;
  name: string;
  slug: string;
  description: string;
  parent_id: number | null;
  color: string;
  sort_order: number;
  show_in_nav: boolean;
  show_on_home: boolean;
  is_active: boolean;
  created_at: string;
};

export type GalleryItem = { url: string; caption?: string };

export type Article = {
  id: number;
  title: string;
  slug: string;
  summary: string;
  content: string;
  cover_url: string | null;
  cover_alt: string;
  cover_caption: string;
  video_url: string | null;
  youtube_id: string | null;
  gallery: GalleryItem[];
  section_id: number | null;
  tags: string[];
  location: string;
  author_id: string | null;
  author_name: string;
  status: "draft" | "published";
  is_breaking: boolean;
  is_featured: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  views: number;
};

/** Light shape used in lists/cards. */
export type ArticleCard = Pick<
  Article,
  | "id"
  | "title"
  | "slug"
  | "summary"
  | "cover_url"
  | "cover_alt"
  | "youtube_id"
  | "video_url"
  | "location"
  | "published_at"
  | "section_id"
  | "is_breaking"
>;

export type Comment = {
  id: number;
  article_id: number;
  name: string;
  body: string;
  status: "pending" | "approved" | "spam";
  created_at: string;
};

export type Ad = {
  id: number;
  title: string;
  image_url: string;
  link_url: string;
  placement: "header" | "home_middle" | "sidebar" | "article";
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  sort_order: number;
};

export type SiteSettings = {
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  tagline: string;
  tickerFallback: string[];
  facebook: string;
  youtube: string;
  instagram: string;
  x: string;
  editorName: string;
  grievanceOfficer: string;
  grievanceEmail: string;
  registration: string;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  phone: "7275544010",
  whatsapp: "917007549250",
  email: "noor.alam780@gmail.com",
  address: "लखनऊ, उत्तर प्रदेश, भारत",
  tagline: "सत्य • सेवा • समाज के साथ",
  tickerFallback: ["अपनी खबर या विज्ञापन के लिए संपर्क करें: 72755-44010"],
  facebook: "",
  youtube: "",
  instagram: "",
  x: "",
  editorName: "",
  grievanceOfficer: "",
  grievanceEmail: "noor.alam780@gmail.com",
  registration: "",
};

export type StaffRole = "admin" | "editor";
