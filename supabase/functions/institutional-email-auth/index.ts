import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const PERSONAL_PROVIDERS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.co.uk",
  "ymail.com", "rocketmail.com", "outlook.com", "hotmail.com", "live.com",
  "msn.com", "icloud.com", "me.com", "mac.com", "aol.com", "proton.me",
  "protonmail.com", "zoho.com", "rediffmail.com", "gmx.com", "yandex.com",
]);

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com", "guerrillamail.com", "guerrillamailblock.com", "tempmail.com",
  "temp-mail.org", "10minutemail.com", "10minutemail.net", "yopmail.com",
  "throwawaymail.com", "trashmail.com", "getnada.com", "sharklasers.com",
  "maildrop.cc", "dispostable.com", "fakeinbox.com", "mintemail.com",
  "mohmal.com", "emailondeck.com", "burnermail.io", "pokemail.net", "spam4.me",
  "mailnesia.com", "mytemp.email", "tempail.com", "tempr.email", "discard.email",
  "mailcatch.com", "anonbox.net", "trash-mail.com", "spambog.com", "dropmail.me",
]);

const SPOOF_PATTERNS = [
  /gmai[l1]\./i,
  /gmial\./i,
  /gmaill\./i,
  /yaho[o0]\./i,
  /outl[o0]{2}k\./i,
  /hotm[a@]il\./i,
  /hotmial\./i,
  /ic[l1]oud\./i,
  /(^|\.)(edu|ac)-(in|com|org|net)$/i,
  /\.(edu|ac)\.in\.(com|net|org|xyz|co|info)$/i,
  /\.edu\.(com|net|org|xyz|tk|ml|ga|cf)$/i,
];

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function generateSecureOtp(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

function generateSaltHex(byteLen = 16): string {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function checkMxRecords(domain: string): Promise<{ valid: boolean; records: string[]; reason?: string }> {
  try {
    const mx = await Deno.resolveDns(domain, "MX");
    const validExchanges = (mx || [])
      .map((r) => String(r.exchange || "").replace(/\.$/, "").trim())
      .filter((ex) => ex.length > 0 && ex !== "." && ex !== "localhost");

    if (validExchanges.length === 0) {
      return { valid: false, records: [], reason: `Domain "${domain}" has no valid mail (MX) server records.` };
    }
    return { valid: true, records: validExchanges };
  } catch {
    return { valid: false, records: [], reason: `DNS/MX lookup failed for "${domain}". Domain cannot receive institutional email.` };
  }
}

async function enforceRateLimit(
  adminClient: ReturnType<typeof createClient>,
  rateKey: string,
  maxRequests: number,
  windowSeconds: number
): Promise<{ allowed: boolean; retryAfterSeconds?: number }> {
  const now = new Date();
  const { data: row } = await adminClient
    .from("email_rate_limits")
    .select("*")
    .eq("rate_key", rateKey)
    .maybeSingle();

  if (!row) {
    await adminClient.from("email_rate_limits").insert({
      rate_key: rateKey,
      window_start: now.toISOString(),
      request_count: 1,
    });
    return { allowed: true };
  }

  const windowStart = new Date(row.window_start);
  const elapsedSec = Math.floor((now.getTime() - windowStart.getTime()) / 1000);

  if (elapsedSec >= windowSeconds) {
    await adminClient
      .from("email_rate_limits")
      .update({ window_start: now.toISOString(), request_count: 1 })
      .eq("rate_key", rateKey);
    return { allowed: true };
  }

  if (row.request_count >= maxRequests) {
    return { allowed: false, retryAfterSeconds: Math.max(1, windowSeconds - elapsedSec) };
  }

  await adminClient
    .from("email_rate_limits")
    .update({ request_count: row.request_count + 1 })
    .eq("rate_key", rateKey);

  return { allowed: true };
}

async function validateInstitutionalEmail(
  adminClient: ReturnType<typeof createClient>,
  rawEmail: string
) {
  const email = String(rawEmail || "").trim().toLowerCase();

  if (!email || /\s/.test(email) || email.includes("..") || !EMAIL_REGEX.test(email)) {
    return { valid: false, code: "INVALID_SYNTAX", message: "Enter a valid institutional email address." };
  }

  if (/[^\x00-\x7F]/.test(email)) {
    return { valid: false, code: "HOMOGRAPH_DETECTED", message: "Non-ASCII characters detected (potential spoofed domain)." };
  }

  const parts = email.split("@");
  if (parts.length !== 2) {
    return { valid: false, code: "INVALID_SYNTAX", message: "Invalid email format." };
  }
  const domain = parts[1];

  if (domain.includes("xn--") || SPOOF_PATTERNS.some((rx) => rx.test(domain))) {
    return { valid: false, code: "SPOOFED_DOMAIN", message: `Suspicious or misleading domain "${domain}" detected.` };
  }

  if (DISPOSABLE_DOMAINS.has(domain) || Array.from(DISPOSABLE_DOMAINS).some((d) => domain.endsWith(`.${d}`))) {
    return { valid: false, code: "DISPOSABLE_EMAIL", message: "Disposable and temporary email addresses are not permitted." };
  }

  // Check admin-managed whitelist
  const { data: activeDomains, error: domainErr } = await adminClient
    .from("approved_institutional_domains")
    .select("domain, institution_name, allow_personal_override")
    .eq("is_active", true);

  if (domainErr) {
    return { valid: false, code: "SERVER_ERROR", message: "Could not verify institutional domain whitelist." };
  }

  const matchedWhitelist = (activeDomains || []).find(
    (d) => domain === d.domain || domain.endsWith(`.${d.domain}`)
  );

  const isPersonal = PERSONAL_PROVIDERS.has(domain);
  if (isPersonal && !matchedWhitelist?.allow_personal_override) {
    return {
      valid: false,
      code: "PERSONAL_PROVIDER",
      message: `Personal email providers (${domain}) are not allowed unless explicitly approved by Admin.`,
    };
  }

  if (!matchedWhitelist) {
    return {
      valid: false,
      code: "UNAPPROVED_DOMAIN",
      message: `Domain "${domain}" is not on the administrator-approved institutional whitelist.`,
    };
  }

  // Server-side DNS & MX record validation
  const mxCheck = await checkMxRecords(domain);
  if (!mxCheck.valid) {
    return {
      valid: false,
      code: "INVALID_MX",
      message: mxCheck.reason || `No valid MX records found for "${domain}".`,
    };
  }

  // Database-level already-registered check
  const { data: alreadyRegistered, error: regErr } = await adminClient.rpc("is_email_registered", {
    p_email: email,
  });

  if (regErr) {
    return { valid: false, code: "SERVER_ERROR", message: "Could not check account registration status." };
  }

  if (alreadyRegistered) {
    return {
      valid: false,
      code: "ALREADY_REGISTERED",
      message: "This institutional email is already registered. Please Sign In instead.",
    };
  }

  return {
    valid: true,
    email,
    domain,
    institutionName: matchedWhitelist.institution_name,
    mxCount: mxCheck.records.length,
    message: `Verified institutional domain (${matchedWhitelist.institution_name || domain}) • ${mxCheck.records.length} MX record(s) active.`,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ success: false, message: "Server configuration missing." }, 500);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const body = await req.json();
    const action = String(body?.action || "validate");
    const rawEmail = String(body?.email || "");

    if (action === "validate") {
      const result = await validateInstitutionalEmail(adminClient, rawEmail);
      return jsonResponse({ success: result.valid, ...result }, 200);
    }

    if (action === "send_otp") {
      const validation = await validateInstitutionalEmail(adminClient, rawEmail);
      if (!validation.valid) {
        return jsonResponse({ success: false, ...validation }, 400);
      }

      const email = validation.email!;

      // Server-side rate limit: max 5 OTP sends per 15 minutes
      const rl = await enforceRateLimit(adminClient, `send_otp:${email}`, 5, 900);
      if (!rl.allowed) {
        return jsonResponse({
          success: false,
          code: "RATE_LIMITED",
          message: `Too many OTP requests. Please wait ${rl.retryAfterSeconds}s before trying again.`,
          retryAfterSeconds: rl.retryAfterSeconds,
        }, 429);
      }

      // Check 60-second resend cooldown
      const { data: latestOtp } = await adminClient
        .from("email_verification_otps")
        .select("id, resend_available_at")
        .eq("email", email)
        .eq("invalidated", false)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestOtp?.resend_available_at) {
        const cooldownLeft = Math.ceil((new Date(latestOtp.resend_available_at).getTime() - Date.now()) / 1000);
        if (cooldownLeft > 0) {
          return jsonResponse({
            success: false,
            code: "COOLDOWN_ACTIVE",
            cooldownSeconds: cooldownLeft,
            message: `Please wait ${cooldownLeft}s before requesting a new OTP.`,
          }, 429);
        }
      }

      // Invalidate any prior unverified OTP challenges for this email
      await adminClient
        .from("email_verification_otps")
        .update({ invalidated: true })
        .eq("email", email)
        .eq("invalidated", false);

      const otp = generateSecureOtp();
      const salt = generateSaltHex(16);
      const otpHash = await sha256Hex(`${salt}:${otp}:${email}`);
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      const resendAvailableAt = new Date(Date.now() + 60 * 1000).toISOString();

      const resendApiKey = Deno.env.get("RESEND_API_KEY") ?? "";
      const fromEmail = Deno.env.get("OTP_FROM_EMAIL") || "LJ Polytechnic <onboarding@resend.dev>";

      if (!resendApiKey) {
        return jsonResponse({
          success: false,
          code: "EMAIL_SERVICE_UNCONFIGURED",
          message: "Email delivery service (RESEND_API_KEY) is not configured in Supabase Edge Function Secrets.",
        }, 500);
      }

      const { error: insertErr } = await adminClient.from("email_verification_otps").insert({
        email,
        otp_hash: otpHash,
        salt,
        expires_at: expiresAt,
        resend_available_at: resendAvailableAt,
      });

      if (insertErr) {
        return jsonResponse({ success: false, message: "Failed to store OTP challenge." }, 500);
      }

      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [email],
          subject: "LJ Polytechnic Verification Code (Valid for 5 Minutes)",
          html: `
            <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
              <h2 style="color:#1e293b;margin-top:0;">LJ Polytechnic Smart Attendance Hub</h2>
              <p style="color:#475569;font-size:14px;">Use the 6-digit verification code below to verify your institutional email address:</p>
              <div style="font-size:32px;font-weight:800;letter-spacing:8px;color:#4f46e5;background:#f8fafc;padding:16px;text-align:center;border-radius:8px;margin:16px 0;">
                ${otp}
              </div>
              <p style="color:#64748b;font-size:12px;">This code expires in <strong>5 minutes</strong>. Never share this code with anyone.</p>
            </div>
          `,
        }),
      });

      if (!emailRes.ok) {
        const errText = await emailRes.text();
        return jsonResponse({
          success: false,
          message: `Failed to send OTP email: ${errText.slice(0, 160)}`,
        }, 502);
      }

      return jsonResponse({
        success: true,
        expiresInSeconds: 300,
        cooldownSeconds: 60,
        message: `6-digit verification code sent to ${email}. Valid for 5 minutes.`,
      });
    }

    if (action === "verify_otp") {
      const email = String(rawEmail || "").trim().toLowerCase();
      const otp = String(body?.otp || "").trim();

      if (!/^\d{6}$/.test(otp)) {
        return jsonResponse({ success: false, message: "Enter a valid 6-digit OTP code." }, 400);
      }

      const rl = await enforceRateLimit(adminClient, `verify_otp:${email}`, 12, 900);
      if (!rl.allowed) {
        return jsonResponse({
          success: false,
          code: "RATE_LIMITED",
          message: `Too many verification attempts. Try again in ${rl.retryAfterSeconds}s.`,
        }, 429);
      }

      const { data: challenge } = await adminClient
        .from("email_verification_otps")
        .select("*")
        .eq("email", email)
        .eq("invalidated", false)
        .is("verified_at", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!challenge) {
        return jsonResponse({
          success: false,
          message: "No active OTP found. Please request a new 6-digit verification code.",
        }, 400);
      }

      if (new Date(challenge.expires_at).getTime() < Date.now()) {
        await adminClient
          .from("email_verification_otps")
          .update({ invalidated: true })
          .eq("id", challenge.id);
        return jsonResponse({
          success: false,
          expired: true,
          message: "OTP has expired (5-minute limit). Please request a new code.",
        }, 400);
      }

      if (challenge.attempts >= 5) {
        await adminClient
          .from("email_verification_otps")
          .update({ invalidated: true })
          .eq("id", challenge.id);
        return jsonResponse({
          success: false,
          locked: true,
          message: "Maximum 5 verification attempts exceeded. Please request a new OTP.",
        }, 429);
      }

      const candidateHash = await sha256Hex(`${challenge.salt}:${otp}:${email}`);
      if (!constantTimeEqual(candidateHash, challenge.otp_hash)) {
        const nextAttempts = challenge.attempts + 1;
        const shouldLock = nextAttempts >= 5;
        await adminClient
          .from("email_verification_otps")
          .update({ attempts: nextAttempts, invalidated: shouldLock })
          .eq("id", challenge.id);

        const remaining = Math.max(0, 5 - nextAttempts);
        return jsonResponse({
          success: false,
          attemptsRemaining: remaining,
          locked: shouldLock,
          message: shouldLock
            ? "Maximum 5 attempts reached. OTP invalidated—please request a new code."
            : `Incorrect OTP. ${remaining} attempt(s) remaining.`,
        }, 400);
      }

      await adminClient
        .from("email_verification_otps")
        .update({
          verified_at: new Date().toISOString(),
          invalidated: true,
        })
        .eq("id", challenge.id);

      return jsonResponse({
        success: true,
        verified: true,
        message: "Institutional email verified successfully!",
      });
    }

    return jsonResponse({ success: false, message: "Unsupported action." }, 400);
  } catch (err) {
    return jsonResponse({
      success: false,
      message: err instanceof Error ? err.message : "Unexpected server error.",
    }, 500);
  }
});
