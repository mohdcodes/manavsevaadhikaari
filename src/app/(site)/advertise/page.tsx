import type { Metadata } from "next";
import { Check } from "lucide-react";
import { getSettings } from "@/lib/data";
import { formatPhone } from "@/lib/format";
import { WhatsAppIcon } from "@/components/icons";
import { Breadcrumbs } from "@/components/site/Misc";
import { ContactForm } from "@/components/site/ContactForm";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "विज्ञापन दें",
  description: "मानवसेवा अधिकारी पर अपने व्यापार, कार्यक्रम या प्रेस विज्ञप्ति का प्रकाशन।",
  alternates: { canonical: "/advertise" },
};

const PLANS = [
  { tag: "साधारण", name: "टेक्स्ट विज्ञापन", for: "छोटे दुकानदार व सेवा प्रदाता", points: ["छोटा टेक्स्ट विज्ञापन", "मोबाइल नंबर के साथ", "एक दिन का प्रकाशन"] },
  { tag: "लोकप्रिय", name: "बैनर विज्ञापन", for: "व्यापार प्रमोशन", points: ["फोटो/लोगो के साथ बैनर", "होम पेज और खबरों के बीच", "एक हफ्ते तक"], highlight: true },
  { tag: "विशेष", name: "विशेष कवरेज", for: "कार्यक्रम, उद्घाटन, प्रेस विज्ञप्ति", points: ["पूरी खबर / इंटरव्यू", "फोटो-वीडियो के साथ", "सोशल मीडिया पर शेयरिंग"] },
];

export default async function AdvertisePage() {
  const s = await getSettings();
  return (
    <div>
      <Breadcrumbs items={[{ label: "विज्ञापन दें" }]} />
      <div className="section-head mt-3">
        <h1 className="font-serif font-extrabold text-3xl">विज्ञापन व प्रकाशन</h1>
      </div>
      <p className="-mt-2 mb-8 text-muted max-w-2xl">
        अपने व्यापार, कार्यक्रम या खबर को लखनऊ और उत्तर प्रदेश के पाठकों तक पहुंचाएं। रेट जानने के लिए कॉल या WhatsApp करें।
      </p>
      <div className="grid gap-6 md:grid-cols-3">
        {PLANS.map((p) => (
          <div key={p.name} className={p.highlight ? "bg-ink text-white p-6" : "bg-white border border-rule p-6"}>
            <p className={p.highlight ? "text-gold text-sm font-bold" : "text-brand text-sm font-bold"}>{p.tag}</p>
            <h2 className="font-serif font-extrabold text-2xl mt-1">{p.name}</h2>
            <p className={p.highlight ? "text-white/70 text-sm mt-1" : "text-muted text-sm mt-1"}>{p.for}</p>
            <ul className="mt-5 space-y-2 text-[15px]">
              {p.points.map((pt) => (
                <li key={pt} className="flex gap-2"><Check className="h-4 w-4 mt-1 shrink-0 text-green-600" aria-hidden />{pt}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-3">
          <h2 className="font-serif font-bold text-xl">सीधे बात करें</h2>
          <a href={`tel:+91${s.phone.slice(-10)}`} className="block text-2xl font-bold hover:text-brand">{formatPhone(s.phone)}</a>
          <a href={`https://wa.me/${s.whatsapp}?text=${encodeURIComponent("नमस्ते, मुझे विज्ञापन के रेट जानने हैं।")}`} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-[#1fa855] text-white px-5 py-3 font-semibold">
            <WhatsAppIcon className="h-5 w-5" /> WhatsApp पर रेट पूछें
          </a>
        </div>
        <div className="bg-white border border-rule p-5 sm:p-7">
          <ContactForm defaultSubject="विज्ञापन देना है" />
        </div>
      </div>
    </div>
  );
}
