export const dynamic = 'force-dynamic';
export function GET() { return Response.json({ status: 'ok', version: '0.0.1', database: 'not-verified' }, { headers: { 'Cache-Control': 'no-store' } }); }
