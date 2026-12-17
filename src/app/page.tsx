import { redirect } from "next/navigation";

export default function Home() {
  // The app entry point is the login page.
  redirect("/ui/login");
}
