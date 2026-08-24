import { Sidebar } from "@/components/app/sidebar";
import { requireUser } from "@/lib/auth";
import { getBalance } from "@/lib/credits";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const credits = await getBalance(user.id);

  return (
    <div className="flex min-h-dvh bg-background">
      <Sidebar user={user} credits={credits} />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
