import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { licenseKey } = await req.json();

    if (!licenseKey?.trim()) {
      return NextResponse.json({ valid: false, error: "No license key provided." }, { status: 400 });
    }

    const res = await fetch("https://api.lemonsqueezy.com/v1/licenses/validate", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        license_key: licenseKey.trim(),
      }),
    });

    const data = await res.json();

    if (data.valid) {
      return NextResponse.json({ valid: true });
    } else {
      return NextResponse.json({ valid: false, error: "Invalid or expired license key." });
    }
  } catch {
    return NextResponse.json({ valid: false, error: "Could not verify license key." }, { status: 500 });
  }
}
