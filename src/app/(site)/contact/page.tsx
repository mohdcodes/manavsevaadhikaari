import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { getSettings } from "@/lib/data";
import { formatPhone } from "@/lib/format";
import { WhatsAppIcon } from "@/components/icons";
import { Breadcrumbs } from "@/components/site/Misc";
import { ContactForm } from "@/components/site/ContactForm";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "संपर्क करें",
  description: "खबर भेजें, विज्ञापन दें या सवाल पूछें – मानवसेवा अधिकारी।",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const s = await getSettings();
  const rows = [
    { Icon: MapPin, label: "पता", value: s.address, href: undefined },
    { Icon: Phone, label: "फोन", value: formatPhone(s.phone), href: `tel:+91${s.phone.slice(-10)}` },
    { Icon: WhatsAppIcon, label: "WhatsApp", value: formatPhone(s.whatsapp), href: `https://wa.me/${s.whatsapp}` },
    { Icon: Mail, label: "ईमेल", value: s.email, href: `mailto:${s.email}` },
  ];
  return (
    <div>
      <Breadcrumbs items={[{ label: "संपर्क करें" }]} />
      <div className="section-head mt-3">
        <h1 className="font-serif font-extrabold text-3xl">संपर्क करें</h1>
      </div>
      <p className="-mt-2 mb-8 text-muted">खबर भेजनी हो, विज्ञापन देना हो या कोई शिकायत — हमें लिखें।</p>
      <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <ul className="space-y-0 border-t border-rule">
          {rows.map(({ Icon, label, value, href }) => (
            <li key={label} className="flex gap-4 py-4 border-b border-rule">
              <span className="grid place-items-center h-11 w-11 shrink-0 rounded-full bg-ink text-white">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm text-muted">{label}</p>
                {href ? (
                  <a href={href} className="font-semibold text-lg break-all hover:text-brand" target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">{value}</a>
                ) : (
                  <p className="font-semibold text-lg">{value}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="bg-white border border-rule p-5 sm:p-7">
          <h2 className="font-serif font-bold text-xl mb-4">हमें संदेश भेजें</h2>
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
