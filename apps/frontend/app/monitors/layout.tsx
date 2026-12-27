import { ThemeToggle } from "@/components/theme-provider"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { SESSION } from "@/lib/server/api"
import Brand from "@/components/shared/brand"
import SignOut from "@/components/auth/sign-out"
import Link from "next/link"

export default async function Workspace({
  children,
}: {
  children: React.ReactNode
}) {
  if (!(await cookies()).has(SESSION)) redirect("/")
  return (
    <>
      <header>
        <div className="wrap bar">
          <Link href="/monitors">
            <Brand />
          </Link>
          <div className="actions">
            <ThemeToggle />
            <SignOut />
          </div>
        </div>
      </header>
      <main className="wrap workspace">{children}</main>
    </>
  )
}
