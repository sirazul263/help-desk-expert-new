import { getMailboxStatus } from "@/lib/mailbox";
import PrivateEmailSettings from "./_PrivateEmailSettings";

export default async function PrivateEmailPage() {
  const { connected, email } = await getMailboxStatus();
  return <PrivateEmailSettings initial={{ connected, email }} />;
}
