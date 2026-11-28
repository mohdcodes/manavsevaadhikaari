import type { Metadata } from "next";
import { signOut } from "@/app/actions/admin";

export const metadata: Metadata = { title: "No access (अनुमति नहीं)" };

export default function NoAccessPage() {
  return (
    <div className="grid min-h-dvh place-items-center bg-gray-50 px-4 font-sans">
      <div className="max-w-sm rounded-xl border border-gray-200 bg-white p-6 text-center">
        <h1 className="text-xl font-extrabold">No access (अनुमति नहीं है)</h1>
        <p className="mt-2 text-sm text-gray-600">
          You are logged in, but this account is not on the admin team. Please contact an admin. (यह अकाउंट टीम में नहीं है)
        </p>
        <form action={signOut} className="mt-5">
          <button className="rounded-md bg-[#b4141e] px-4 py-2 font-semibold text-white hover:bg-[#8a0f17]">Log out (लॉग आउट)</button>
        </form>
      </div>
    </div>
  );
}
