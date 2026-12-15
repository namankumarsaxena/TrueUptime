import Details from "@/components/monitors/details"
export const metadata = { title: "Check history" }
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <Details key={id} id={id} />
}
