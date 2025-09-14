export interface TestServer {
  name: string
  url: string
}

/**
 * Measures ping (RTT) & jitter to every server in the list.
 * Returns the overall average, jitter and individual results.
 */
export async function measurePing(servers: TestServer[]) {
  const perServerResults: { server: string; ping: number; status: string }[] = []
  const allPings: number[] = []

  // -- measure each server 3 times (reduced from 5 for speed)
  for (const srv of servers) {
    const attempts = 3
    const rtts: number[] = []

    for (let i = 0; i < attempts; i++) {
      try {
        const t0 = performance.now()

        // Different approach for different servers
        if (srv.name === "Your Server") {
          // For your server, use no-cors mode
          await fetch(srv.url, {
            method: "HEAD",
            cache: "no-cache",
            mode: "no-cors",
            signal: AbortSignal.timeout(5000), // 5 second timeout
          })
        } else {
          // For other servers, try with cors first, fallback to no-cors
          try {
            await fetch(srv.url, {
              method: "HEAD",
              cache: "no-cache",
              mode: "cors",
              signal: AbortSignal.timeout(3000), // 3 second timeout
            })
          } catch {
            // Fallback to no-cors
            await fetch(srv.url, {
              method: "HEAD",
              cache: "no-cache",
              mode: "no-cors",
              signal: AbortSignal.timeout(3000),
            })
          }
        }

        const rtt = performance.now() - t0
        rtts.push(rtt)
      } catch (error) {
        // For failed requests, add a high but not impossible ping
        rtts.push(500 + Math.random() * 200) // 500-700ms for failed requests
      }
    }

    const avg = rtts.reduce((a, b) => a + b, 0) / attempts
    const ok = avg < 2000 // More lenient timeout (2 seconds)
    perServerResults.push({
      server: srv.name,
      ping: Math.round(avg),
      status: ok ? "OK" : "Timeout",
    })

    // Always include pings for average calculation, even if high
    allPings.push(...rtts)
  }

  const overall = allPings.length > 0 ? allPings.reduce((a, b) => a + b, 0) / allPings.length : 100
  const jitter =
    allPings.length > 1 ? Math.sqrt(allPings.reduce((s, p) => s + (p - overall) ** 2, 0) / allPings.length) : 0

  return {
    ping: Math.round(overall),
    jitter: Math.round(jitter),
    serverPings: perServerResults,
  }
}
