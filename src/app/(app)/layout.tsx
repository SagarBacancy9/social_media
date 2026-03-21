import { Sidebar } from "@/components/nav/sidebar";
import { TopBar } from "@/components/nav/topbar";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-screen max-w-7xl gap-6 p-6">
      <Sidebar />
      <main className="flex-1">
        <TopBar />
        {children}
      </main>
    </div>
  );
}
