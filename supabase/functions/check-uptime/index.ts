import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { domain } = await req.json();
    if (typeof domain !== "string" || !domain.trim()) {
      return new Response(
        JSON.stringify({ error: "Domain is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    let url = domain.trim();
    if (!/^https?:\/\//i.test(url)) {
      url = `https://${url}`;
    }
    let parsed: URL;
    try {
      parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error("bad protocol");
      }
    } catch {
      return new Response(
        JSON.stringify({ error: "Please enter a valid domain, e.g. example.com" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const startedAt = performance.now();
    let isUp = false;
    let statusCode: number | null = null;
    let errorMessage: string | null = null;

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(parsed.toString(), {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: { "User-Agent": "UptimeChecker/1.0" },
      });
      clearTimeout(timer);
      statusCode = res.status;
      try {
        await res.body?.cancel();
      } catch { /* ignore */ }
      isUp = res.status >= 200 && res.status < 400;
    } catch (err) {
      isUp = false;
      const name = err instanceof Error ? err.name : "";
      errorMessage =
        name === "AbortError"
          ? "Timed out after 10 seconds"
          : err instanceof Error
            ? `Could not connect: ${err.message}`
            : "Could not connect";
    }
    const responseTimeMs = Math.round(performance.now() - startedAt);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { error: dbError } = await supabase.from("uptime_checks").insert({
      domain: parsed.hostname,
      is_up: isUp,
      status_code: statusCode,
      response_time_ms: responseTimeMs,
      error_message: errorMessage,
    });

    if (dbError) {
      return new Response(
        JSON.stringify({ error: "Could not save the check result" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({
        domain: parsed.hostname,
        isUp,
        statusCode,
        responseTimeMs,
        errorMessage,
        checkedAt: new Date().toISOString(),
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
