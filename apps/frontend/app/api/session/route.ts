import {
  SESSION,
  cookieOptions,
  fail,
  readInput,
  reply,
  upstream,
} from "@/lib/server/api"

export async function POST(request: Request) {
  const input = await readInput(request)
  if (!input) return fail("Invalid request.", 403)
  const { action, username, password } = input
  if (action === "logout") {
    const response = reply({ ok: true })
    response.cookies.delete(SESSION)
    return response
  }
  if (
    (action !== "signin" && action !== "signup") ||
    typeof username !== "string" ||
    !username.trim() ||
    typeof password !== "string" ||
    !password
  )
    return fail("Enter your username and password.")
  if (action === "signup") {
    if (password.length < 8) return fail("Use at least 8 characters.")
    const signup = await upstream("/user/signup", { username, password }, true)
    if (signup.error) return signup.error
    if (!signup.data.id) return fail("Unexpected signup response.", 502)
    return reply({ ok: true }, 201)
  }
  const login = await upstream("/user/signin", { username, password }, true)
  if (login.error) return login.error
  if (typeof login.data.jwt !== "string" || !login.data.jwt)
    return fail("Invalid sign-in response.", 502)
  const response = reply({ ok: true })
  response.cookies.set(SESSION, login.data.jwt, cookieOptions)
  return response
}
