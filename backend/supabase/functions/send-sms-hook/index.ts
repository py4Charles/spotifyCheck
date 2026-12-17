import { Webhook } from 'https://esm.sh/standardwebhooks@1.0.0';

const APP_NAME = 'Spoticheck';
const MNOTIFY_QUICK_SMS_URL = 'https://api.mnotify.com/api/sms/quick';

const MNOTIFY_API_KEY = Deno.env.get('MNOTIFY_API_KEY') ?? '';
const MNOTIFY_SENDER_ID = Deno.env.get('MNOTIFY_SENDER_ID') ?? 'Spoticheck';
const SEND_SMS_HOOK_SECRET = Deno.env.get('SEND_SMS_HOOK_SECRET') ?? '';

type HookPayload = {
  user: { phone?: string | null };
  sms: { otp: string };
};

/**
 * Supabase Auth calls this endpoint (Send SMS hook) every time a phone OTP is
 * requested. The request is signed with the hook secret configured in the
 * Supabase dashboard, so we verify it before spending mNotify credits.
 */
Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return errorResponse(405, 'Method not allowed.');
  }

  if (!MNOTIFY_API_KEY) {
    return errorResponse(500, 'MNOTIFY_API_KEY is not configured.');
  }

  if (!SEND_SMS_HOOK_SECRET) {
    return errorResponse(500, 'SEND_SMS_HOOK_SECRET is not configured.');
  }

  const payload = await req.text();
  let hook: HookPayload;

  try {
    const webhook = new Webhook(SEND_SMS_HOOK_SECRET.replace(/^v1,whsec_/, ''));
    hook = webhook.verify(payload, Object.fromEntries(req.headers)) as HookPayload;
  } catch (caught) {
    return errorResponse(401, `Invalid SMS hook signature: ${describe(caught)}`);
  }

  const phone = hook.user?.phone;
  const otp = hook.sms?.otp;

  if (!phone) {
    return errorResponse(400, 'The sign-in request did not include a phone number.');
  }

  if (!otp || !/^\d{6}$/.test(otp)) {
    return errorResponse(400, 'The sign-in request did not include a valid OTP.');
  }

  try {
    const response = await fetch(
      `${MNOTIFY_QUICK_SMS_URL}?key=${encodeURIComponent(MNOTIFY_API_KEY)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          recipient: [toMnotifyRecipient(phone)],
          sender: MNOTIFY_SENDER_ID,
          message: `${otp} is your ${APP_NAME} sign-in code. It expires in 10 minutes. Never share it.`,
          is_schedule: false,
          schedule_date: '',
          sms_type: 'otp',
        }),
        signal: AbortSignal.timeout(4000),
      },
    );

    const result = await response.json().catch(() => null);

    if (!response.ok || result?.status !== 'success') {
      // mNotify reports sender/quota problems as { error: "..." } rather than
      // { message: "..." }; surface whichever key it used.
      const detail =
        result?.message ?? result?.error ?? (await safeText(response));
      return errorResponse(
        502,
        `mNotify rejected the SMS (HTTP ${response.status}): ${detail || 'unknown error'}`,
      );
    }

    return new Response(JSON.stringify({}), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (caught) {
    return errorResponse(502, `Could not reach mNotify: ${describe(caught)}`);
  }
});

/** mNotify expects Ghanaian numbers in local `0XXXXXXXXX` form. */
function toMnotifyRecipient(phone: string): string {
  const digits = phone.replace(/\D/g, '');

  if (digits.startsWith('233') && digits.length === 12) {
    return `0${digits.slice(3)}`;
  }

  return digits;
}

function errorResponse(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: { http_code: status, message } }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function describe(caught: unknown): string {
  return caught instanceof Error ? caught.message : String(caught);
}

async function safeText(response: Response): Promise<string> {
  try {
    return await response.text();
  } catch {
    return '';
  }
}
