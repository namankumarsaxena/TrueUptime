import { isMonitor } from "@/lib/monitors"
import { fail, reply, upstream } from "@/lib/server/api"

export async function GET(
  _: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params
  if (!/^[\w-]{1,100}$/.test(id)) return fail("Monitor not found.", 404)
  const result = await upstream("/status/" + id)
  if (result.error) return result.error
  return isMonitor(result.data) && result.data.id === id
    ? reply(result.data)
    : fail("Invalid check history.", 502)
}
