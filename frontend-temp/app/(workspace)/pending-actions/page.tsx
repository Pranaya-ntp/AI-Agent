import type { Metadata } from "next";
import PendingActionsPageContent from "../../../components/PendingActionsPageContent";

export const metadata: Metadata = { title: "Pending Actions" };
export const instant = false;

export default function PendingActionsPage() {
  return <PendingActionsPageContent />;
}
