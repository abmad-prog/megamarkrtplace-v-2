import type { ReactNode } from "react";
import { Header } from "./Header";
import { CategoryNav } from "./CategoryNav";
import { Footer } from "./Footer";
import { MobileBottomNav } from "./MobileBottomNav";

export function PublicShell({ children }: { children: ReactNode }): React.JSX.Element {
  return (
    <>
      <div className="flex min-h-screen w-full flex-col bg-card">
        <Header />
        <CategoryNav />
        <main className="w-full min-w-0 flex-1 pb-20 md:pb-0">{children}</main>
        <Footer />
      </div>
      <MobileBottomNav />
    </>
  );
}
