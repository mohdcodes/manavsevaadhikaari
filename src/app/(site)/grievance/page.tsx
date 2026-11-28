import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data";
import { InfoPage } from "@/components/site/InfoPage";

export const revalidate = 3600;
export const metadata: Metadata = { title: "शिकायत निवारण", alternates: { canonical: "/grievance" } };

export default async function GrievancePage() {
  const s = await getSettings();
  return (
    <InfoPage
      title="शिकायत निवारण (Grievance Redressal)"
      intro="सूचना प्रौद्योगिकी (मध्यवर्ती दिशानिर्देश और डिजिटल मीडिया आचार संहिता) नियम, 2021 के अनुसार।"
    >
      <p>
        अगर हमारी किसी खबर या सामग्री से आपको आपत्ति है — तथ्य की गलती, मानहानि, निजता का उल्लंघन या आचार संहिता का
        उल्लंघन — तो आप हमारे शिकायत अधिकारी से संपर्क कर सकते हैं।
      </p>
      <h2>शिकायत अधिकारी</h2>
      <p>
        <strong>नाम:</strong> {s.grievanceOfficer || "— (एडमिन सेटिंग्स में जोड़ें)"}
        <br />
        <strong>ईमेल:</strong> <a href={`mailto:${s.grievanceEmail || s.email}`}>{s.grievanceEmail || s.email}</a>
        <br />
        <strong>पता:</strong> {s.address}
      </p>
      <h2>प्रक्रिया</h2>
      <ol>
        <li>शिकायत में खबर का लिंक, आपत्ति का कारण और अपना नाम-संपर्क लिखें।</li>
        <li>शिकायत मिलने की सूचना <strong>24 घंटे</strong> के भीतर दी जाएगी।</li>
        <li>शिकायत का निपटारा <strong>15 दिनों</strong> के भीतर किया जाएगा और आपको निर्णय बताया जाएगा।</li>
        <li>निर्णय से असंतुष्ट होने पर आप नियमों के तहत स्व-नियामक निकाय में अपील कर सकते हैं।</li>
      </ol>
      <p>
        आप <Link href="/contact">संपर्क फॉर्म</Link> में विषय “शिकायत / सुधार” चुनकर भी शिकायत भेज सकते हैं।
      </p>
    </InfoPage>
  );
}
