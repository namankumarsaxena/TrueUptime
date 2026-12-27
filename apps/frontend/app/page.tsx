import { ThemeToggle } from "@/components/theme-provider"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { SESSION } from "@/lib/server/api"
import AuthForm from "@/components/auth/auth-form"
import Brand from "@/components/shared/brand"

export default async function Start({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>
}) {
  if ((await cookies()).has(SESSION)) redirect("/monitors")
  return (
    <main className="auth">
      <section className="visual">
        <Brand />
        <div className="intro">
          <h1>
            Stay ahead of
            <br />
            downtime<span>.</span>
          </h1>
          <p>
            Track availability and response times across all your websites in
            one place.
          </p>
        </div>
        <div className="landscape" aria-hidden="true" />
      </section>
      <section className="access">
        <ThemeToggle />
        <AuthForm expired={Boolean((await searchParams).expired)} />
      </section>
    </main>
  )
}
