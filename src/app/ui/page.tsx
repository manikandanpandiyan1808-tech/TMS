import { redirect } from "next/navigation";

export default function UiIndexPage() {
  // The landing page was removed; send visitors straight to login.
  redirect("/ui/login");
}
