import type { Metadata } from "next";
import OverviewPageContent from "../../../components/OverviewPageContent";

export const metadata: Metadata = { title: "Overview" };
export const instant = false;

export default function OverviewPage() {
  return <OverviewPageContent />;
}
