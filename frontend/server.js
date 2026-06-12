const { createServer } = require('http')
const { parse } = require('url')
const next = require('next')
const httpProxy = require('http-proxy')

const dev = process.env.NODE_ENV !== 'production'
const hostname = process.env.HOSTNAME || '0.0.0.0'
const port = parseInt(process.env.PORT, 10) || 3000

// Initialize Next.js application instance
const app = next({ dev })
const handle = app.getRequestHandler()

const BACKEND_URL = process.env.NEXT_API_URL || 'http://localhost:8000'

app.prepare().then(() => {
  // Create http-proxy server for WebSockets
  const proxy = httpProxy.createProxyServer({
    target: BACKEND_URL.replace(/\/$/, ''),
    ws: true,
    changeOrigin: true
  })

  // Handle errors gracefully to prevent server crashes
  proxy.on('error', (err, req, res) => {
    console.error('[WebSocket Proxy Error]', err)
  })

  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url, true)
    handle(req, res, parsedUrl)
  })

  server.on('upgrade', (req, socket, head) => {
    const parsedUrl = parse(req.url, true)
    const { pathname } = parsedUrl

    // 1. Check if WebSocket connection is for candidate interview sessions
    if (pathname && pathname.startsWith('/api/interviews/ws/')) {
      const targetWsUrl = BACKEND_URL.replace(/^http/, 'ws')
      proxy.ws(req, socket, head, { target: targetWsUrl })
    } 
    // 2. In development, pass Next.js HMR WebSocket connection to Next.js handler
    else if (dev && pathname && pathname.startsWith('/_next/webpack-hmr')) {
      const upgradeHandler = app.getUpgradeHandler()
      if (upgradeHandler) {
        upgradeHandler(req, socket, head)
      } else {
        socket.destroy()
      }
    } 
    // 3. Close other unauthorized upgrade requests
    else {
      socket.destroy()
    }
  })

  server.listen(port, hostname, (err) => {
    if (err) throw err
    console.log(`> Next.js Server ready on http://${hostname}:${port} [mode: ${dev ? 'development' : 'production'}]`)
  })
})
