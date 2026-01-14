/**
 * @file page.tsx
 * @input Next.js redirect helper
 * @output Root redirect to /main
 * @pos App / Nextjs Route
 * @invariant Entry always routes to the main landing page
 */
import { redirect } from "next/navigation";

export default function HomePage() {
  redirect("/main");
}
