import { NextResponse } from "next/server";

export function jsonError(
  error: string,
  code: string,
  status: number,
  details?: unknown,
) {
  return NextResponse.json(
    details === undefined ? { error, code } : { error, code, details },
    { status },
  );
}
