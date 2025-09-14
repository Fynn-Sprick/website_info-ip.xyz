import type { NextRequest } from "next/server"

// ----- Helpers --------------------------------------------------------------
function buildRandomStream(byteTotal: number, chunkSize = 64 * 1024) {
  let sent = 0

  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent >= byteTotal) {
        controller.close()
        return
      }

      const remaining = Math.min(chunkSize, byteTotal - sent)
      const chunk = new Uint8Array(remaining)
      // fill with pseudorandom data (crypto is available in Node & Edge)
      crypto.getRandomValues(chunk)
      controller.enqueue(chunk)
      sent += remaining
    },
  })
}

// ----- GET: download payload -----------------------------------------------
export async function GET(req: NextRequest) {
  const size = Number(req.nextUrl.searchParams.get("size") ?? "10000000") // default 10 MB
  const stream = buildRandomStream(size)

  return new Response(stream, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": size.toString(),
      "Cache-Control": "no-store",
    },
  })
}

// ----- POST: receive upload -------------------------------------------------
export async function POST(req: NextRequest) {
  // just read the body to /dev/null so the client can measure time
  await req.arrayBuffer()

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  })
}
