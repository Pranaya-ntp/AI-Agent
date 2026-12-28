import type { Metadata } from "next";
import AnalyticsDashboard from "../../../components/AnalyticsDashboard";

export const metadata: Metadata = { title: "Analytics" };
export const instant = false;

export default function AnalyticsPage() {
  return <AnalyticsDashboard />;
}
