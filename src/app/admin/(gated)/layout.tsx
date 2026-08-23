import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminCookieValue } from "@/lib/admin-auth";

export default async function GatedAdminLayout({ children }: { children: React.ReactNode }) {
  const token = (await cookies()).get("bmg_admin")?.value;
  if (!token || token !== adminCookieValue()) {
    redirect("/admin/login");
  }
  return <>{children}</>;
}
