import { ThemeProvider } from "@/components/theme-provider"
import type { Metadata } from "next"
import "./globals.css"
import "@/styles/auth.css"
import "@/styles/monitors.css"

export const metadata: Metadata = {
  title: { default: "TrueUptime", template: "%s · TrueUptime" },
  description: "Track availability and response times across your websites.",
  robots: { index: false, follow: false },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
