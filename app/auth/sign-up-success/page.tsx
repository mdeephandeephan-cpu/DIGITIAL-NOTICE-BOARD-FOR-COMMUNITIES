import { redirect } from "next/navigation"

export const metadata = {
  title: "Sign Up Success",
}

export default function SignUpSuccessPage() {
  redirect("/dashboard")
}
