import { NextRequest, NextResponse } from "next/server";

const DEMO_OUTPUT = {
  tiktok: [
    `POV: You've been waking up wrong your entire life. 😳

Hitting snooze is literally training your brain to start every day with failure.

Here's what I switched to: count 5-4-3-2-1 and get up the second your alarm goes off. No negotiation.

Pair that with zero phone for 30 minutes and a high protein breakfast — your mornings will never feel the same.

Save this before you forget. Follow for the full habit stack. 🙌`,

    `The morning routine nobody on TikTok is actually telling you about.

It's not a 5am wake up. It's not a cold plunge.

It's protecting your first 30 minutes from your phone. That's the whole secret.

Your brain is most focused right after waking up. Every time you check Instagram first thing, you hand that focus to someone else.

Try it for 7 days. Comment "7" if you're in. 👇`,

    `I tracked my mornings for 30 days. Here's what actually moved the needle:

✅ Count to 5 and stand up immediately — no snooze
✅ Full glass of water before anything else  
✅ No phone for 30 minutes
✅ High protein breakfast — eggs or greek yogurt
✅ Hardest task first, before email or messages

By 9am I'd already done more than most people do all day.

Which one are you adding first? 👇`,
  ],
  instagram: [
    `Your morning sets the tone for everything that follows. 🌅

5 habits I wish I'd started sooner:
→ No snooze. Count to 5 and get up.
→ Water before coffee, always.
→ Phone-free first 30 minutes.
→ High protein breakfast to stay full and focused.
→ Most important task before checking messages.

The secret isn't waking up at 5am. It's protecting your first hour from distractions.

Which habit would make the biggest difference for you? Drop it below 👇

#morningroutine #habitsthatwork #productivitytips #selfimprovement #morningmotivation`,

    `Honest question: how do you spend your first 30 minutes of the day? 👀

Because that window is the most valuable time you have.

Most of us hand it straight to Instagram without thinking.

One change: keep your phone face-down until you've eaten, moved, and done one real task.

It sounds simple. It changes everything.

Save this as a reminder 📌 #morningroutine #focusmore #digitalmindfulness`,
  ],
  twitter: `🧵 5 morning habits that cost $0 and changed everything:

1/ Stop negotiating with your alarm. The moment it goes off — count 5-4-3-2-1 and stand up. Your brain can't argue with a countdown.

2/ No phone for 30 minutes after waking. Your first 30 min is your brain at peak focus. Don't give it to someone else's content.

3/ Drink a full glass of water before coffee. You've been dehydrated for 8 hours. Fix that first.

4/ High protein breakfast. Eggs, greek yogurt, anything that keeps you full. No sugary cereal that crashes you by 10am.

5/ Do your most important task BEFORE checking any messages. By the time most people start work, you've already won the day.

Which one are you trying first? 👇`,

  email: `Subject: The 5-minute morning that changed everything

Hey [First Name],

Quick one today.

I used to dread waking up. Overwhelmed before the day even started, scrolling for 45 minutes before getting out of bed.

Then I made one tiny change: no phone for the first 30 minutes of the day.

Everything else followed from that — the water, the protein, the focus, the gratitude practice.

Here's the full stack:

• Count to 5 when your alarm goes off — then get up immediately
• No phone for 30 minutes (yes, really)
• Full glass of water before coffee
• High protein breakfast
• Your hardest task before checking any messages

Takes under 20 minutes total. Costs nothing.

Try it tomorrow and reply with how it went.

Talk soon,
[Your name]`,
};

// Simple in-memory rate limiter (resets on server restart)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60 * 60 * 1000; // 1 hour

function getClientIP(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }

  if (record.count >= RATE_LIMIT) return true;

  record.count++;
  return false;
}

function sanitizeInput(input: string, maxLength: number): string {
  return input
    .trim()
    .slice(0, maxLength)
    .replace(/<[^>]*>/g, "") // strip HTML tags
    .replace(/[^\x20-\x7E\n\r\t\u00C0-\u024F\u4E00-\u9FFF\uAC00-\uD7AF\u3040-\u309F\u30A0-\u30FF]/g, ""); // allow common unicode
}

function isValidYoutubeUrl(url: string): boolean {
  return /^https?:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]+/.test(url);
}

export async function POST(req: NextRequest) {
  try {
    // Rate limiting
    const ip = getClientIP(req);
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "Too many requests. Please wait an hour and try again." },
        { status: 429 }
      );
    }

    // Parse and validate input
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const { url, manualTranscript, style, audience } = body;

    // Sanitize inputs
    const cleanUrl = url ? sanitizeInput(String(url), 200) : "";
    const cleanTranscript = manualTranscript ? sanitizeInput(String(manualTranscript), 8000) : "";
    const cleanStyle = ["hook-first", "educational", "storytelling"].includes(style) ? style : "hook-first";
    const cleanAudience = ["gen-z", "entrepreneurs", "fitness", "finance", "lifestyle"].includes(audience) ? audience : "gen-z";

    if (!cleanTranscript && !cleanUrl) {
      return NextResponse.json(
        { error: "Please provide a YouTube URL or paste a transcript." },
        { status: 400 }
      );
    }

    if (cleanUrl && !isValidYoutubeUrl(cleanUrl)) {
      return NextResponse.json({ error: "Invalid YouTube URL." }, { status: 400 });
    }

    const key = (process.env.ANTHROPIC_API_KEY || "").trim();
    const isDemoMode = !key || key === "your_anthropic_api_key_here";

    if (isDemoMode) {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      return NextResponse.json({
        output: DEMO_OUTPUT,
        transcript: (cleanTranscript || cleanUrl).slice(0, 500),
        demo: true,
      });
    }

    const Anthropic = (await import("@anthropic-ai/sdk")).default;
    const client = new Anthropic({ apiKey: key });

    let transcript = cleanTranscript;

    if (!transcript && cleanUrl) {
      try {
        const { YoutubeTranscript } = await import("youtube-transcript");
        const raw = await YoutubeTranscript.fetchTranscript(cleanUrl);
        transcript = raw.map((t: { text: string }) => t.text).join(" ").slice(0, 4000);
      } catch {
        return NextResponse.json(
          { error: "Could not fetch transcript. Please paste it manually instead." },
          { status: 400 }
        );
      }
    }

    const styleGuides: Record<string, string> = {
      "hook-first": "Open with a pattern-interrupt hook under 10 words. Examples: 'POV: you've been doing this wrong', 'Nobody talks about this:'. Deliver value immediately.",
      educational: "Open with a shocking or counterintuitive fact. Structure: surprising claim → simple explanation → memorable takeaway.",
      storytelling: "Open mid-story with tension: 'I was about to quit when...'. Build to an insight, then land the lesson.",
    };

    const audienceGuides: Record<string, string> = {
      "gen-z": "Gen Z (18-25). Casual language, short punchy sentences, self-aware tone.",
      entrepreneurs: "Entrepreneurs and founders. Direct, results-focused, money and growth oriented.",
      fitness: "Fitness and wellness. Motivational but realistic, transformation focused.",
      finance: "Personal finance. Specific numbers, money habits, financial freedom focused.",
      lifestyle: "Lifestyle and aesthetic. Warm, inspiring, routines and self-improvement.",
    };

    const prompt = `You are a viral content strategist who repurposes long-form content into multi-platform social content.

VIDEO CONTENT:
${transcript}

STYLE: ${styleGuides[cleanStyle]}
AUDIENCE: ${audienceGuides[cleanAudience]}

Generate all of the following. Use specific details from the video — never be generic.

TIKTOK_1
[50-120 word TikTok script with strong opening hook and CTA]
END_TIKTOK_1

TIKTOK_2
[Different angle, different hook style]
END_TIKTOK_2

TIKTOK_3
[Third completely different angle]
END_TIKTOK_3

INSTAGRAM_1
[Instagram caption 80-150 words with line breaks, emojis, and 5-7 hashtags]
END_INSTAGRAM_1

INSTAGRAM_2
[Second Instagram caption with different angle]
END_INSTAGRAM_2

TWITTER
[Tweet thread — 5-7 tweets numbered 1/ 2/ 3/ etc, each under 280 chars]
END_TWITTER

EMAIL
[Email with Subject: line, greeting, 150-200 word body, sign-off. Conversational tone.]
END_EMAIL`;

    const message = await client.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 3000,
      messages: [{ role: "user", content: prompt }],
    });

    const text = message.content[0].type === "text" ? message.content[0].text : "";

    function extract(tag: string) {
      const match = text.match(new RegExp(`${tag}\\n([\\s\\S]*?)END_${tag}`));
      return match ? match[1].trim() : "";
    }

    const output = {
      tiktok: [extract("TIKTOK_1"), extract("TIKTOK_2"), extract("TIKTOK_3")].filter(Boolean),
      instagram: [extract("INSTAGRAM_1"), extract("INSTAGRAM_2")].filter(Boolean),
      twitter: extract("TWITTER"),
      email: extract("EMAIL"),
    };

    if (!output.tiktok.length) {
      return NextResponse.json({ error: "Failed to generate content. Please try again." }, { status: 500 });
    }

    return NextResponse.json({ output, transcript: transcript.slice(0, 500) });

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Something went wrong";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
