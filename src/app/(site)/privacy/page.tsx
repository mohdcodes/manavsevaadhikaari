import type { Metadata } from "next";
import { getSettings } from "@/lib/data";
import { InfoPage } from "@/components/site/InfoPage";

export const revalidate = 3600;
export const metadata: Metadata = { title: "गोपनीयता नीति", alternates: { canonical: "/privacy" } };

export default async function PrivacyPage() {
  const s = await getSettings();
  return (
    <InfoPage title="गोपनीयता नीति" intro="हम आपकी कौन-सी जानकारी लेते हैं और उसका क्या करते हैं।">
      <h2>हम क्या जानकारी लेते हैं</h2>
      <ul>
        <li><strong>संपर्क फॉर्म:</strong> नाम, मोबाइल नंबर, ईमेल (वैकल्पिक) और आपका संदेश — केवल आपसे संपर्क करने के लिए।</li>
        <li><strong>कमेंट:</strong> आपका नाम और कमेंट। मंज़ूरी के बाद नाम और कमेंट सार्वजनिक दिखते हैं।</li>
        <li><strong>तकनीकी जानकारी:</strong> स्पैम रोकने के लिए आपके IP पते का एक-तरफ़ा हैश (असली IP नहीं) रखा जाता है।</li>
      </ul>
      <h2>हम क्या नहीं करते</h2>
      <p>हम आपकी जानकारी किसी को बेचते या किराए पर नहीं देते। विज्ञापन के लिए आपको ट्रैक नहीं किया जाता।</p>
      <h2>कुकीज़</h2>
      <p>पाठकों के लिए कोई ट्रैकिंग कुकी नहीं है। केवल एडमिन लॉगिन के लिए ज़रूरी सत्र (session) कुकी इस्तेमाल होती है।</p>
      <h2>जानकारी हटवाना</h2>
      <p>अपना कमेंट या संदेश हटवाने के लिए <a href={`mailto:${s.email}`}>{s.email}</a> पर लिखें।</p>
    </InfoPage>
  );
}
