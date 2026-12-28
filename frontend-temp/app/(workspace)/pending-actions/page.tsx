import type { Metadata } from "next";
import PendingActionsPageContent from "../../../components/PendingActionsPageContent";

export const metadata: Metadata = { title: "Pending Actions" };

export default function PendingActionsPage() {
  return <PendingActionsPageContent />;
}
