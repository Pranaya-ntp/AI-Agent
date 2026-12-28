import type { Metadata } from "next";
import AuditLogsPageContent from "../../../components/AuditLogsPageContent";

export const metadata: Metadata = { title: "Audit Logs" };
export const instant = false;

export default function AuditLogsPage() {
  return <AuditLogsPageContent />;
}
