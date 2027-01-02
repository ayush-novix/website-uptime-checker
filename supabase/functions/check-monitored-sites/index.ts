import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

async function isSiteUp(url: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "UptimeChecker/1.0" },
    });
    clearTimeout(timer);
    try {
      await res.body?.cancel();
    } catch { /* ignore */ }
    return res.status >= 200 && res.status < 400;
  } catch {
    return false;
  }
}

async function sendDownAlert(
  apiKey: string,
  to: string,
  url: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Uptime Checker <onboarding@resend.dev>",
        to: [to],
        subject: `ALERT: ${url} is DOWN`,
        html: `<p>Your monitored site <strong>${url}</strong> went <strong style="color:#dc2626">DOWN</strong>.</p><p>Checked at ${new Date().toISOString()}.</p>`,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      return { ok: false, error: `Resend error (HTTP ${res.status}): ${body.slice(0, 200)}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Email send failed" };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { data: sites, error: fetchError } = await supabase
      .from("monitored_sites")
      .select("id, url, email, status");

    if (fetchError) {
      return new Response(
        JSON.stringify({ error: "Could not load monitored sites" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (!sites || sites.length === 0) {
      return new Response(
        JSON.stringify({ checked: 0, alertsSent: 0, results: [] }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const resendApiKey = Deno.env.get("RESEND_API_KEY") ?? "";
    const checkedAt = new Date().toISOString();
    const results: Array<{ url: string; status: string; emailSent: boolean; emailError?: string }> = [];

    for (const site of sites) {
      const up = await isSiteUp(site.url);
      const newStatus = up ? "UP" : "DOWN";

      // Only alert on transition UP -> DOWN, not on every DOWN check.
      let emailSent = false;
      let emailError: string | undefined;
      if (!up && site.status !== "DOWN" && resendApiKey) {
        const result = await sendDownAlert(resendApiKey, site.email, site.url);
        emailSent = result.ok;
        if (!result.ok) emailError = result.error;
      }

      const { error: updateError } = await supabase
        .from("monitored_sites")
        .update({ status: newStatus, last_checked_at: checkedAt })
        .eq("id", site.id);

      results.push({
        url: site.url,
        status: updateError ? "UNKNOWN" : newStatus,
        emailSent,
        ...(emailError ? { emailError } : {}),
      });
    }

    return new Response(
      JSON.stringify({
        checked: results.length,
        alertsSent: results.filter((r) => r.emailSent).length,
        results,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unexpected error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
