const assistantUrl = process.env.NETLIFY_ASSISTANT_URL ?? "https://my-daylight.netlify.app/api/assistant";

export async function POST(request: Request) {
  const body = await request.text();
  if (body.length > 12_000) return Response.json({ error: "That message is too large." }, { status: 413 });

  try {
    const upstream = await fetch(assistantUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      cache: "no-store"
    });
    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: { "Content-Type": upstream.headers.get("Content-Type") ?? "application/json", "Cache-Control": "no-store" }
    });
  } catch {
    return Response.json({ error: "Daylight could not reach its AI service. Please try again." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
