import { NextResponse } from 'next/server'
// Force Next.js standalone builder to trace and bundle http-proxy and its transient dependencies
import 'http-proxy'

export async function GET() {
  return NextResponse.json({ status: 'websocket-proxy-tracer-active' })
}
