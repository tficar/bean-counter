import { AccountNav } from "@/components/AccountNav";

/** Wraps the browsable pages. The login route sits outside this group so it doesn't
 *  get a "Sign in" button pointing at itself. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AccountNav />
      {children}
    </>
  );
}
