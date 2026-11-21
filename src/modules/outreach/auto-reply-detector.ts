/**
 * Comprehensive Multilingual Auto-Reply & Bot Response Detector
 * Accurately detects and filters out automated auto-responders, out-of-office notices,
 * reception acknowledgments, inactive mailboxes, and empty/junk messages
 * so they are never falsely counted as human employer replies.
 */

export interface AutoReplyDetectionResult {
  isAutomated: boolean;
  reason?: string;
  category?: "OUT_OF_OFFICE" | "AUTO_ACKNOWLEDGMENT" | "INACTIVE_MAILBOX" | "SYSTEM_BOUNCE" | "EMPTY_OR_JUNK";
}

// 1. Subject line regular expressions for automated messages across languages
const AUTO_SUBJECT_PATTERNS = [
  // English
  /\bauto(?:-|\s)?reply\b/i,
  /\bautoreply\b/i,
  /\bauto(?:-|\s)?answer\b/i,
  /\bautomated\s+(?:response|reply|notification|acknowledg?ment)\b/i,
  /\bout\s+of\s+(?:the\s+)?office\b/i,
  /\baway\s+from\s+(?:the\s+)?office\b/i,
  /\bvacation\s+responder\b/i,
  /\b(?:on\s+)?annual\s+leave\b/i,
  /\backnowledg?ment\s+of\b/i,
  /\breceipt\s+confirmation\b/i,
  /\bdelivery\s+status\s+notification\b/i,
  /\bundelivered\s+mail\b/i,
  /\bundeliverable\b/i,

  // German
  /\bautomatische\s+antwort\b/i,
  /\babwesenheitsnotiz\b/i,
  /\bauto(?:-|\s)?antwort\b/i,
  /\bautomatische\s+empfangsbest[aä]tigung\b/i,
  /\be-?mail(?:-adresse)?\s+inaktiv\b/i,
  /\bnicht\s+mehr\s+bearbeitet\b/i,
  /\burlaubsnotiz\b/i,
  /\bich\s+bin\s+abwesend\b/i,

  // French
  /\br[eé]ponse\s+automatique\b/i,
  /\babsence\s+du\s+bureau\b/i,
  /\baccus[eé]\s+de\s+r[eé]ception\b/i,
  /\ben\s+cong[eé]\b/i,

  // Spanish
  /\brespuesta\s+autom[aá]tica\b/i,
  /\bfuera\s+de\s+(?:la\s+)?oficina\b/i,
  /\bacuse\s+de\s+recibo\b/i,
  /\bde\s+vacaciones\b/i,

  // Persian & Arabic
  /پاسخ\s*خودکار/i,
  /پاسخ\s*اتوماتیک/i,
  /پیام\s*خودکار/i,
  /خارج\s*از\s*دفتر/i,
  /عدم\s*حضور/i,
  /رد\s*(?:آلي|تلقائي)/i,
  /خارج\s*المكتب/i,
  /إشعار\s*استلام/i,

  // Turkish
  /\botomatik\s+yan[iı]t\b/i,
  /\bofis\s+d[iı][sş][iı]nda\b/i,
  /\btatilde\b/i,

  // Scandinavian (Norwegian, Swedish, Danish)
  /\bautomatisk\s+svar\b/i,
  /\bautomatisk\s+tilbakemelding\b/i,
  /\bautosvar\b/i,
  /\bbortreist\b/i,
  /\bsemester\b/i,

  // Russian
  /автоматический\s+ответ/i,
  /автоответ/i,
  /вне\s+офиса/i,
  /в\s+отпуске/i,
];

// 2. Body keywords & phrases characteristic of automated responders
const AUTO_BODY_PATTERNS = [
  // Explicit auto-response announcements
  /this\s+is\s+an\s+auto(?:mated)?\s+(?:reply|response|message|answer)/i,
  /please\s+do\s+not\s+reply\s+to\s+this\s+(?:email|message|address)/i,
  /unmonitored\s+(?:inbox|mailbox|email\s+address)/i,
  /do\s+not\s+reply\s+directly\s+to\s+this/i,

  // Out of Office / Vacation notices
  /i\s+am\s+(?:currently\s+)?(?:out\s+of\s+(?:the\s+)?office|away\s+from\s+(?:my\s+)?desk|on\s+annual\s+leave|on\s+vacation)/i,
  /i\s+will\s+(?:be\s+away|have\s+limited\s+access\s+to\s+email|return\s+on)/i,
  /ich\s+bin\s+(?:bis\s+zum|derzeit)\s+(?:nicht\s+im\s+b[uü]ro|abwesend|im\s+urlaub)/i,
  /je\s+suis\s+actuellement\s+absent/i,
  /estoy\s+fuera\s+de\s+la\s+oficina/i,
  /در\s*حال\s*حاضر\s*خارج\s*از\s*دفتر/i,

  // Reception confirmations & Hours notices
  /we\s+will\s+try\s+to\s+answer\s+your\s+email\s+as\s+soon\s+as\s+possible/i,
  /thank\s+you\s+for\s+contacting\s+.*our\s+normal\s+opening\s+hours/i,
  /if\s+you\s+are\s+calling\s+out\s+of\s+hours/i,
  /vi\s+bekrefter\s+[aå]\s+ha\s+mottatt\s+din\s+henvendelse/i,
  /takk\s+for\s+at\s+du\s+har\s+kontaktet/i,
  /wir\s+haben\s+ihre\s+(?:e-?mail|nachricht)\s+erhalten/i,
  /wir\s+bem[uü]hen\s+uns,?\s+ihre\s+nachricht\s+innerhalb\s+von/i,
  /terminvereinbarungen\s+oder\s+-verschiebungen\s+k[oö]nnen\s+nicht\s+per\s+e-?mail/i,
  /online-rezeption\s+freigeschaltet/i,
  /nicht\s+mehr\s+garantiert\s+tagesaktuell\s+bearbeiten/i,
  /e-?mail-adresse\s+.*wird\s+nicht\s+mehr\s+bearbeitet/i,
  /kennen\s+sie\s+unseren\s+innovativen\s+online-service/i,
  /online-terminierung\s+[uü]ber\s+unsere\s+homepage/i,
  /nous\s+accusons\s+r[eé]ception\s+de\s+votre\s+message/i,
  /hemos\s+recibido\s+su\s+mensaje\s+correctamente/i,
  /پیام\s*شما\s*دریافت\s*(?:شد|گردید)/i,
  /با\s*تشکر\s*از\s*تماس\s*شما/i,
];

// 3. System delivery and bounce senders
const BOUNCE_SENDER_PATTERNS = [
  /mailer-daemon@/i,
  /postmaster@/i,
  /mail-delivery@/i,
  /no-?reply@/i,
  /donotreply@/i,
  /auto-?reply@/i,
  /notification@/i,
  /delivery-status/i,
];

export function detectAutomatedResponse(params: {
  from?: string | null;
  fromName?: string | null;
  subject?: string | null;
  body?: string | null;
  headers?: Record<string, any>;
}): AutoReplyDetectionResult {
  const fromAddr = (params.from || "").trim().toLowerCase();
  const fromName = (params.fromName || "").trim().toLowerCase();
  const subject = (params.subject || "").trim();
  const body = (params.body || "").trim();
  const headers = params.headers || {};

  // Check 1: Empty or trivial body (less than 4 characters)
  if (!body || body.length < 4) {
    return {
      isAutomated: true,
      reason: "متن پیام خالی یا فاقد محتوای معنادار است",
      category: "EMPTY_OR_JUNK",
    };
  }

  // Check 2: RFC Email Headers for Automated Replies
  const autoSubmitted = String(headers["auto-submitted"] || "").toLowerCase();
  if (autoSubmitted && autoSubmitted !== "no") {
    return {
      isAutomated: true,
      reason: `هدر ایمیل نشان‌دهنده ارسال خودکار است (Auto-Submitted: ${autoSubmitted})`,
      category: "OUT_OF_OFFICE",
    };
  }

  const xAutoReply = String(headers["x-autoreply"] || "").toLowerCase();
  if (xAutoReply === "yes" || xAutoReply === "true") {
    return {
      isAutomated: true,
      reason: "هدر ایمیل دارای X-Autoreply: yes است",
      category: "OUT_OF_OFFICE",
    };
  }

  const precedence = String(headers["precedence"] || "").toLowerCase();
  if (precedence === "auto_reply" || precedence === "bulk" || precedence === "junk") {
    return {
      isAutomated: true,
      reason: `هدر Precedence نشان‌دهنده پیام خودکار است (${precedence})`,
      category: "AUTO_ACKNOWLEDGMENT",
    };
  }

  // Check 3: Delivery Subsystem / System Bounces
  for (const pattern of BOUNCE_SENDER_PATTERNS) {
    if (pattern.test(fromAddr)) {
      return {
        isAutomated: true,
        reason: `آدرس فرستنده متعلق به ربات سیستمی است (${fromAddr})`,
        category: "SYSTEM_BOUNCE",
      };
    }
  }

  // Check 4: Subject Line Patterns
  for (const pattern of AUTO_SUBJECT_PATTERNS) {
    if (pattern.test(subject)) {
      return {
        isAutomated: true,
        reason: `موضوع پیام نشان‌دهنده پاسخ خودکار است: "${subject}"`,
        category: "OUT_OF_OFFICE",
      };
    }
  }

  // Check 5: Body Keyword Patterns
  for (const pattern of AUTO_BODY_PATTERNS) {
    if (pattern.test(body)) {
      return {
        isAutomated: true,
        reason: "متن پیام شامل عبارات استاندارد منشی خودکار یا پیام دریافت است",
        category: "AUTO_ACKNOWLEDGMENT",
      };
    }
  }

  // Check 6: Inactive mailbox notice
  if (
    /inaktiv/i.test(subject) ||
    /nicht\s+mehr\s+bearbeitet/i.test(body) ||
    /this\s+mailbox\s+is\s+no\s+longer\s+monitored/i.test(body)
  ) {
    return {
      isAutomated: true,
      reason: "صندوق ایمیل مخاطب غیرفعال است (Inactive mailbox)",
      category: "INACTIVE_MAILBOX",
    };
  }

  // Passed all automated checks: Genuine human reply
  return {
    isAutomated: false,
  };
}

export default detectAutomatedResponse;

