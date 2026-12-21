import { Sidebar } from "@/components/sidebar";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/queries";
import { logoutAction } from "../(auth)/actions";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const settings = await getSettings();
  return (
    <div className="min-h-screen">
      <Sidebar businessName={settings.businessName} userName={user.name} logout={logoutAction} />
      <main className="min-w-0 px-4 pb-10 pt-3 lg:ml-52 lg:px-8 lg:py-6">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
    </div>
  );
}
