import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { pathToFileURL } from 'node:url'
export function serve(port = 0) {
  const server = http.createServer(async (req, res) => {
    try {
      const file = req.url.split('?')[0].replace(/^\/$/, '/index.html')
      if (!/^\/[a-z0-9_-]+\.(html|js|css|svg|woff2|txt)$/.test(file)) throw Error()
      const bytes = await readFile('dist' + file)
      res.writeHead(200, {
        'content-type': {
          '.txt': 'text/plain',
          '.html': 'text/html; charset=utf-8',
          '.js': 'text/javascript',
          '.css': 'text/css',
          '.svg': 'image/svg+xml',
          '.woff2': 'font/woff2',
        }[extname(file)],
        'cache-control': 'no-store',
      })
      res.end(bytes)
    } catch {
      res.writeHead(404)
      res.end('Missing file')
    }
  })
  return new Promise((resolve) =>
    server.listen(port, '127.0.0.1', () =>
      resolve({ server, url: 'http://127.0.0.1:' + server.address().port }),
    ),
  )
}
if (pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log((await serve(Number(process.env.PORT || 4173))).url)
