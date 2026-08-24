import { NextRequest, NextResponse } from "next/server";

function redirectToPrivacy(request: NextRequest) {
  return NextResponse.redirect(new URL("/legal/privacidade", request.url), 308);
}

export function GET(request: NextRequest) {
  return redirectToPrivacy(request);
}

export function HEAD(request: NextRequest) {
  return redirectToPrivacy(request);
}
