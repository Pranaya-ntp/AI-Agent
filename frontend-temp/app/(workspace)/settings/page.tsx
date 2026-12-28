import type { Metadata } from "next";
import SettingsPageContent from "../../../components/SettingsPageContent";

export const metadata: Metadata = { title: "Settings" };
export const instant = false;

export default function SettingsPage() {
  return <SettingsPageContent />;
}
