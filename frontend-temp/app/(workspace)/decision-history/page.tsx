import type { Metadata } from "next";
import DecisionHistoryPageContent from "../../../components/DecisionHistoryPageContent";

export const metadata: Metadata = { title: "Decision History" };

export default function DecisionHistoryPage() {
  return <DecisionHistoryPageContent />;
}
