import { NextRequest, NextResponse } from 'next/server';
export function authorized(req: NextRequest) {
  const password = process.env.DASHBOARD_PASSWORD;
  if (!password) return true; // Local development only; configure before deployment.
  return req.headers.get('x-dashboard-password') === password;
}
export function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized. Check dashboard password.' }, { status: 401 });
}
