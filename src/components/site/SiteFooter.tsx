import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/Logo";
import { FacebookIcon, InstagramIcon, WhatsAppIcon, XIcon, YouTubeIcon } from "@/components/icons";
import { formatPhone } from "@/lib/format";
import type { Section, SiteSettings } from "@/lib/types";

export function SiteFooter({ sections, settings }: { sections: Section[]; settings: SiteSettings }) {
  const top = sections.filter((s) => s.parent_id === null);
  const socials = [
    { href: settings.facebook, label: "Facebook", Icon: FacebookIcon },
    { href: settings.youtube, label: "YouTube", Icon: YouTubeIcon },
    { href: settings.instagram, label: "Instagram", Icon: InstagramIcon },
    { href: settings.x, label: "X", Icon: XIcon },
    { href: `https://wa.me/${settings.whatsapp}`, label: "WhatsApp", Icon: WhatsAppIcon },
  ].filter((s) => s.href);

  return (
    <footer className="mt-16 bg-navy text-white/75">
      <div className="mx-auto max-w-7xl px-4 py-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo variant="light" />
          <p className="mt-4 text-[15px] leading-relaxed max-w-xs">
            लखनऊ से प्रकाशित दैनिक समाचार। {settings.tagline}।
          </p>
          <div className="mt-5 flex gap-2">
            {socials.map(({ href, label, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="grid place-items-center h-9 w-9 rounded-full border border-white/20 hover:bg-white hover:text-navy transition-colors"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-white font-bold mb-3">सेक्शन</h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[15px]">
            <li><Link href="/latest" className="hover:text-white">ताज़ा खबरें</Link></li>
            {top.map((s) => (
              <li key={s.id}><Link href={`/section/${s.slug}`} className="hover:text-white">{s.name}</Link></li>
            ))}
            <li><Link href="/videos" className="hover:text-white">वीडियो</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="text-white font-bold mb-3">जानकारी</h2>
          <ul className="space-y-1.5 text-[15px]">
            <li><Link href="/about" className="hover:text-white">हमारे बारे में</Link></li>
            <li><Link href="/contact" className="hover:text-white">संपर्क करें</Link></li>
            <li><Link href="/advertise" className="hover:text-white">विज्ञापन दें</Link></li>
            <li><Link href="/editorial-policy" className="hover:text-white">संपादकीय नीति</Link></li>
            <li><Link href="/grievance" className="hover:text-white">शिकायत निवारण</Link></li>
            <li><Link href="/privacy" className="hover:text-white">गोपनीयता नीति</Link></li>
            <li><Link href="/terms" className="hover:text-white">नियम व शर्तें</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="text-white font-bold mb-3">संपर्क</h2>
          <ul className="space-y-2.5 text-[15px]">
            <li className="flex gap-2"><MapPin className="h-4 w-4 mt-1 shrink-0 text-gold" aria-hidden />{settings.address}</li>
            <li className="flex gap-2">
              <Phone className="h-4 w-4 mt-1 shrink-0 text-gold" aria-hidden />
              <a href={`tel:+91${settings.phone.replace(/\D/g, "").slice(-10)}`} className="hover:text-white">{formatPhone(settings.phone)}</a>
            </li>
            <li className="flex gap-2">
              <WhatsAppIcon className="h-4 w-4 mt-1 shrink-0 text-gold" />
              <a href={`https://wa.me/${settings.whatsapp}`} className="hover:text-white">{formatPhone(settings.whatsapp)}</a>
            </li>
            <li className="flex gap-2 break-all">
              <Mail className="h-4 w-4 mt-1 shrink-0 text-gold" aria-hidden />
              <a href={`mailto:${settings.email}`} className="hover:text-white">{settings.email}</a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-4 flex flex-col sm:flex-row gap-2 justify-between text-[13px] text-white/55">
          <span>© {new Date().getFullYear()} मानवसेवा अधिकारी। सर्वाधिकार सुरक्षित।</span>
          {settings.registration && <span>{settings.registration}</span>}
        </div>
      </div>
    </footer>
  );
}
