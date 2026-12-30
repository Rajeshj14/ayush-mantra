import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Share your experience | Ayush Mantra Ayurveda & Siddha Hospital",
  description: "Rate your visit to Ayush Mantra Ayurveda & Siddha Hospital.",
  robots: { index: false, follow: false },
};

export default function ReviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
