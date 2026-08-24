import { NextRequest, NextResponse } from "next/server";

function redirectToTerms(request: NextRequest) {
  return NextResponse.redirect(new URL("/legal/termos", request.url), 308);
}

export function GET(request: NextRequest) {
  return redirectToTerms(request);
}

export function HEAD(request: NextRequest) {
  return redirectToTerms(request);
}
