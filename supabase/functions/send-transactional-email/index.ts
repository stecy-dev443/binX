import { createClient } from "npm:@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://binx.bbroot.com",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}
Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const fromEmail = Deno.env.get("RESEND_FROM_EMAIL");
  const supportEmail = Deno.env.get("BINX_SUPPORT_EMAIL") ?? "customersupportbinx@gmail.com";
  if (!supabaseUrl || !serviceKey || !resendKey || !fromEmail) return json({ error: "Transactional email provider is not configured." }, 503);
  const supabase = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  try {
    const body = await request.json();
    const checkoutRequestId = typeof body?.checkoutRequestId === "string" ? body.checkoutRequestId.trim() : "";
    if (!checkoutRequestId || checkoutRequestId.length > 128) return json({ error: "A valid checkout request ID is required." }, 400);
    const { data: intent, error: intentError } = await supabase.from("deposit_intents")
      .select("id,owner_id,requested_amount_minor,credit_currency,status,provider_reference,checkout_request_id")
      .eq("checkout_request_id", checkoutRequestId).maybeSingle();
    if (intentError) throw intentError;
    if (!intent || intent.status !== "reconciled" || !intent.provider_reference) return json({ error: "Deposit is not reconciled; no receipt email was sent." }, 409);
    const { data: event, error: eventError } = await supabase.from("payment_events")
      .select("provider_status,processed_at,amount_minor,currency_code,provider_event_id")
      .eq("provider", "daraja").eq("provider_event_id", checkoutRequestId).maybeSingle();
    if (eventError) throw eventError;
    if (!event || event.provider_status !== "verified" || !event.processed_at || Number(event.amount_minor) !== Number(intent.requested_amount_minor))
      return json({ error: "Verified payment record not found; no receipt email was sent." }, 409);
    const { data: authResult, error: userError } = await supabase.auth.admin.getUserById(intent.owner_id);
    if (userError) throw userError;
    const recipient = authResult.user?.email;
    if (!recipient) return json({ error: "Customer email address is unavailable." }, 422);
    const eventKey = `deposit.confirmed:${checkoutRequestId}`;
    const { data: claimed, error: claimError } = await supabase.rpc("claim_email_delivery", {
      p_event_key: eventKey, p_owner_id: intent.owner_id, p_recipient_email: recipient, p_event_type: "deposit.confirmed",
    });
    if (claimError) throw claimError;
    if (!claimed) return json({ status: "already_sent_or_in_progress" });
    const amount = new Intl.NumberFormat("en-KE", { style: "currency", currency: intent.credit_currency ?? "KES", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(intent.requested_amount_minor) / 100);
    const receipt = escapeHtml(String(intent.provider_reference));
    const safeAmount = escapeHtml(amount);
    const date = new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi" }).format(new Date());
    const html = `<!doctype html><html><body style="margin:0;background:#090909;color:#f5f1e8;font-family:Arial,sans-serif;padding:32px 12px">
      <div style="max-width:560px;margin:0 auto;background:#151515;border:1px solid #3d3320;border-radius:18px;overflow:hidden">
        <div style="padding:28px 32px;border-bottom:1px solid #332b1c"><div style="color:#d5ad62;font-size:25px;font-weight:800;letter-spacing:3px">BinX</div><div style="color:#b8b0a0;font-size:12px;margin-top:8px;letter-spacing:1px">PAYMENT CONFIRMATION</div></div>
        <div style="padding:32px"><div style="display:inline-block;background:#173d2c;color:#8ee0ad;border-radius:20px;padding:7px 12px;font-size:12px;font-weight:700">DEPOSIT SUCCESSFUL</div>
        <h1 style="font-size:24px;margin:22px 0 8px">Your funds are in.</h1>
        <p style="color:#c4bdaf;line-height:1.6;margin:0 0 24px">We've received and verified your M-Pesa payment. Your BinX wallet has been credited.</p>
        <div style="background:#0d0d0d;border:1px solid #393226;border-radius:12px;padding:20px">
          <div style="color:#a99f8c;font-size:12px">AMOUNT CREDITED</div><div style="font-size:30px;font-weight:700;color:#e5c27b;margin:8px 0 20px">${safeAmount}</div>
          <div style="color:#a99f8c;font-size:12px">M-PESA RECEIPT</div><div style="font-weight:700;margin:6px 0 18px;word-break:break-word">${receipt}</div>
          <div style="color:#a99f8c;font-size:12px">DATE & TIME (EAT)</div><div style="margin-top:6px">${escapeHtml(date)}</div>
        </div>
        <p style="color:#bcb4a5;font-size:13px;line-height:1.6;margin:24px 0 0">If you don't recognise this transaction, contact <a style="color:#e5c27b" href="mailto:${supportEmail}">${supportEmail}</a>.</p>
        </div><div style="padding:18px 32px;border-top:1px solid #332b1c;color:#817969;font-size:11px">This is an automated transaction receipt from BinX. Keep it for your records.</div>
      </div></body></html>`;
    const providerResponse = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: fromEmail, to: [recipient], reply_to: supportEmail, subject: `BinX deposit confirmed — ${amount}`, html }),
    });
    const providerBody = await providerResponse.json().catch(() => ({}));
    if (!providerResponse.ok) {
      await supabase.rpc("finish_email_delivery", { p_event_key: eventKey, p_sent: false, p_error: providerBody?.message ?? `Resend returned HTTP ${providerResponse.status}` });
      return json({ error: "Email provider rejected the receipt." }, 502);
    }
    await supabase.rpc("finish_email_delivery", { p_event_key: eventKey, p_sent: true, p_provider_message_id: providerBody?.id ?? null, p_error: null });
    return json({ status: "sent", providerMessageId: providerBody?.id ?? null });
  } catch (error) {
    console.error("BinX transactional email error", error);
    return json({ error: "Receipt delivery could not be completed." }, 500);
  }
});
