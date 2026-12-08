import { NextResponse } from "next/server";
import { canCompeteAsGamer } from "@/lib/authRole";
import { getServerRole } from "@/lib/sessionAuth";

export const dynamic = "force-dynamic";

type PaymentProvider = "telebirr" | "chapa" | "cbe";

const PROVIDER_LABELS: Record<PaymentProvider, string> = {
  telebirr: "Telebirr (Mock API)",
  chapa: "Chapa Sandbox (Mock API)",
  cbe: "CBE Birr (Mock API)",
};

const REF_PREFIX: Record<PaymentProvider, string> = {
  telebirr: "TLB-ETH",
  chapa: "CHAPA-ETH",
  cbe: "CBE-ETH",
};

/**
 * POST /api/payments/mock
 * Free Ethiopian payment sandbox endpoint simulating Telebirr USSD, Chapa Checkout, and CBE Birr.
 * Records a verifiable transaction reference and returns receipt metadata for Admin approval.
 */
export async function POST(req: Request) {
  try {
    const role = getServerRole(req);
    if (!canCompeteAsGamer(role)) {
      return NextResponse.json(
        { success: false, error: "Sign in as a Gamer to authorize tournament entry payments." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const providerRaw = String(body.provider || "telebirr").toLowerCase();
    const provider: PaymentProvider =
      providerRaw === "chapa" || providerRaw === "cbe" ? providerRaw : "telebirr";

    const amountETB = Number(body.amountETB || 0);
    const tournamentId = String(body.tournamentId || "").trim();
    const gamerTag = String(body.gamerTag || "Competitor").trim();
    const phoneNumber = String(body.phoneNumber || "").trim();
    const payerEmail = String(body.payerEmail || "").trim();

    if (!tournamentId || amountETB <= 0) {
      return NextResponse.json(
        { success: false, error: "Valid tournamentId and positive ETB amount are required." },
        { status: 400 }
      );
    }

    if ((provider === "telebirr" || provider === "cbe") && phoneNumber.length < 9) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid Ethiopian mobile number (e.g. 0911234567)." },
        { status: 400 }
      );
    }

    if (provider === "chapa" && !payerEmail.includes("@") && phoneNumber.length < 9) {
      return NextResponse.json(
        { success: false, error: "Chapa sandbox requires a payer email or phone number." },
        { status: 400 }
      );
    }

    const randomCode = Math.floor(100000 + Math.random() * 900000);
    const transactionRef = `${REF_PREFIX[provider]}-${randomCode}`;
    const gatewaySessionId = `${provider}_mock_${Date.now().toString(36)}`;
    const paidAt = new Date().toISOString();

    return NextResponse.json({
      success: true,
      mode: "sandbox_mock",
      provider,
      providerLabel: PROVIDER_LABELS[provider],
      transactionRef,
      gatewaySessionId,
      gamerTag,
      tournamentId,
      amountETB,
      currency: "ETB",
      status: "payment_sent_pending_admin",
      paidAt,
      message: `${PROVIDER_LABELS[provider]} payment of ETB ${amountETB} authorized. Admin notified for registration approval.`,
    });
  } catch (error) {
    console.error("Mock payment error:", error);
    return NextResponse.json(
      { success: false, error: "Payment gateway simulation failed." },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const ref = searchParams.get("ref") || "";
  if (!ref) {
    return NextResponse.json({
      success: true,
      providers: ["telebirr", "chapa", "cbe"],
      sandbox: true,
    });
  }

  return NextResponse.json({
    success: true,
    transactionRef: ref,
    verifiedMock: ref.startsWith("TLB-ETH-") || ref.startsWith("CHAPA-ETH-") || ref.startsWith("CBE-ETH-"),
    sandbox: true,
  });
}
