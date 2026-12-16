/** Reads a Server-Sent Events stream and yields each event's `data` payload. Handles chunks split anywhere. */
export async function* sseEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      // normalise line endings, but keep a trailing \r that may be half of a \r\n
      const keepCR = buffer.endsWith('\r')
      buffer = (keepCR ? buffer.slice(0, -1) : buffer).replace(/\r\n?/g, '\n') + (keepCR ? '\r' : '')
      let i: number
      while ((i = buffer.indexOf('\n\n')) !== -1) {
        const data = dataOf(buffer.slice(0, i))
        buffer = buffer.slice(i + 2)
        if (data) yield data
      }
    }
    const rest = dataOf(buffer.replace(/\r\n?/g, '\n').trim())
    if (rest) yield rest
  } finally {
    reader.cancel().catch(() => {}) // stops the download if the reader gave up early
  }
}

function dataOf(event: string): string {
  return event.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).replace(/^ /, '')).join('\n')
}
