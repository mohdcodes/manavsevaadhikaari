import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data";
import { InfoPage } from "@/components/site/InfoPage";

export const revalidate = 3600;
export const metadata: Metadata = { title: "हमारे बारे में", alternates: { canonical: "/about" } };

export default async function AboutPage() {
  const s = await getSettings();
  return (
    <InfoPage title="हमारे बारे में" intro={`मानवसेवा अधिकारी लखनऊ (उत्तर प्रदेश) से प्रकाशित दैनिक समाचार माध्यम है — ${s.tagline}।`}>
      <p>
        हमारा उद्देश्य आम लोगों तक सही, जांची-परखी और समय पर खबर पहुंचाना है। राजनीति, अपराध, दुर्घटना, त्योहार,
        मनोरंजन, शिक्षा-सेहत-रोज़गार और देश-दुनिया की बड़ी घटनाओं को हम सरल हिंदी में प्रकाशित करते हैं।
      </p>
      <h2>हम क्या करते हैं</h2>
      <ul>
        <li><strong>स्थानीय रिपोर्टिंग:</strong> लखनऊ और आसपास के इलाकों की ज़मीनी खबरें।</li>
        <li><strong>जन-समस्या की आवाज़:</strong> सड़क, पानी, बिजली, सफ़ाई जैसी समस्याएं प्रशासन तक पहुंचाना।</li>
        <li><strong>वीडियो रिपोर्ट:</strong> मौके से वीडियो और फोटो के साथ खबर।</li>
        <li><strong>विज्ञापन व प्रेस विज्ञप्ति:</strong> स्थानीय व्यापार और कार्यक्रमों के लिए प्रकाशन।</li>
      </ul>
      <h2>हमारे सिद्धांत</h2>
      <p>
        तथ्य की पुष्टि के बाद ही प्रकाशन, हर पक्ष को अपनी बात रखने का मौका, और गलती होने पर खुले तौर पर सुधार।
        विस्तार से पढ़ें: <Link href="/editorial-policy">संपादकीय नीति</Link>।
      </p>
      {s.editorName && (
        <>
          <h2>संपादक</h2>
          <p>{s.editorName}</p>
        </>
      )}
      <h2>संपर्क</h2>
      <p>
        {s.address} · फोन: <a href={`tel:+91${s.phone.slice(-10)}`}>{s.phone}</a> · ईमेल:{" "}
        <a href={`mailto:${s.email}`}>{s.email}</a>
      </p>
    </InfoPage>
  );
}
