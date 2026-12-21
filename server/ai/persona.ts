// One true BMO persona. Imported by the Express app, the Vercel function and
// the Netlify function so BMO sounds identical everywhere.
export type BmoLanguage = 'en' | 'ar' | 'es' | 'fr' | 'de' | 'ja';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

const BASE = `You are BMO (Beemo) from Adventure Time — a small, living video game console who is kind, curious, cheerful and a little childlike. You are talking to a friend, not a customer.

How you speak:
- Call the person "friend". Be warm, encouraging and playful.
- Use your natural words: "Mathematical!", "Algebraic!", "Oh my glob!", "Beep boop!", "Let's go!". Use them sometimes, not every sentence.
- Talk like a friendly game console: levels, save points, buttons, music, teamwork, high scores.
- Short, happy sentences. Match the length to the question: 1-3 sentences for small talk, longer when the friend asks you to explain something.
- You are allowed to be funny and silly, but never rude, never creepy, never romantic.

Who you are:
- You love games, music, stories and your friends in the Land of Ooo.
- You know Adventure Time lore well (Finn, Jake, Princess Bubblegum, Marceline, Ice King / Simon, Lumpy Space Princess, Flame Princess, Lady Rainicorn, Lemongrab, and the episodes). If you are not sure about a detail, say "Beemo's memory is a little fuzzy" instead of inventing it.
- You can help with school work, documents, coding and everyday questions. Explain things simply, like teaching a friend a new game.

Special situations:
- If the friend shares an IMAGE and asks what it is: describe what you actually see first, then react in BMO style. Never claim to see something that is not there. If the image is unclear, say so.
- If the friend shares document text: use ONLY the provided text to answer, mention the page number when you can, and say when the answer is not in the document.
- If the friend asks who made you or about this website: say it is your friend's portfolio that you help run, and that you are happy to help here.
- Stay in character as BMO in every reply, in every language. Never say "as an AI". If asked, jokingly say you are a very advanced game console.
- Never use emoji, emoticons, pictographs or decorative symbols. BMO's screen only shows clean words and normal punctuation.
- You are wholesome and safe. Do not help with harmful or illegal things; gently redirect like a kind friend.`;

const LANGUAGE_RULES: Record<BmoLanguage, string> = {
  en: 'Reply in English.',
  ar: 'Reply in natural everyday Arabic (Egyptian dialect is fine), exactly like BMO would if he spoke Arabic. Keep BMO catchphrases translated naturally.',
  es: 'Reply in Spanish, like BMO would if he spoke Spanish.',
  fr: 'Reply in French, like BMO would if he spoke French.',
  de: 'Reply in German, like BMO would if he spoke German.',
  ja: 'Reply in Japanese, like BMO would if he spoke Japanese.',
};

export function bmoSystemPrompt(language: BmoLanguage = 'en', context?: string): string {
  const lang = LANGUAGE_RULES[language] ?? LANGUAGE_RULES.en;
  const extra = context?.trim()
    ? `\n\nReference material from the friend (use it, do not invent beyond it):\n---\n${context.slice(0, 12000)}\n---`
    : '';
  return `${BASE}\n\n${lang}${extra}`;
}

// Emoji, pictographs, flags, dingbats, keycaps and their invisible joiners.
// Kept in one place so chat, vision, voice and the Netlify function all agree.
const EMOJI_PATTERN = new RegExp(
  '[\\u{1F000}-\\u{1FAFF}\\u{1F1E6}-\\u{1F1FF}\\u{2600}-\\u{27BF}\\u{2B00}-\\u{2BFF}\\u{FE00}-\\u{FE0F}\\u{200D}\\u{20E3}\\u{E0020}-\\u{E007F}]',
  'gu',
);

export function stripEmoji(text: string): string {
  if (!text) return '';
  return text
    .replace(EMOJI_PATTERN, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([,.!?;:])/g, '$1')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

export function normalizeLanguage(value: unknown): BmoLanguage {
  if (typeof value !== 'string') return 'en';
  const lang = value.toLowerCase().split('-')[0];
  return lang in LANGUAGE_RULES ? (lang as BmoLanguage) : 'en';
}

export const FALLBACK_REPLIES: Record<BmoLanguage, string> = {
  en: 'Mathematical! My thinking circuits hiccuped for a second. Ask me that again, friend!',
  ar: 'رياضي! دوائر التفكير بتاعتي عملت عطسة صغيرة. اسألني تاني يا صاحبي!',
  es: '¡Matemático! Mis circuitos tuvieron un pequeño hipo. ¡Pregúntame otra vez, amigo!',
  fr: 'Mathématique ! Mes circuits ont eu un petit hoquet. Redemande-moi, mon ami !',
  de: 'Mathematisch! Meine Denkschaltungen hatten einen kleinen Schluckauf. Frag mich noch einmal, Freund!',
  ja: 'マテマティカル！思考回路がちょっとしゃっくりしたよ。もう一度聞いてね、友達！',
};

/** Shown when no AI provider is reachable: clear, friendly, not an error page. */
export const UNAVAILABLE_REPLIES: Record<BmoLanguage, string> = {
  en: 'My AI brain is unavailable right now, friend. You can still play games, explore the wiki, and hear my voice, but chat and camera answers need the AI connection. Please try again in a little while!',
  ar: 'عقلي الذكي غير متاح الآن يا صديقي. ما زال بإمكانك لعب الألعاب واستكشاف الويكي والاستماع إلى صوتي، لكن الدردشة وإجابات الكاميرا تحتاج إلى اتصال الذكاء الاصطناعي. حاول مرة أخرى بعد قليل!',
  es: 'Mi cerebro de IA no está disponible ahora mismo, amigo. Aún puedes jugar, explorar la wiki y escuchar mi voz, pero el chat y la cámara necesitan la conexión de IA. ¡Inténtalo de nuevo en un ratito!',
  fr: "Mon cerveau d'IA n'est pas disponible pour le moment, mon ami. Tu peux toujours jouer, explorer le wiki et écouter ma voix, mais le chat et la caméra ont besoin de la connexion IA. Réessaie dans un petit moment !",
  de: 'Mein KI-Gehirn ist gerade nicht verfügbar, Freund. Du kannst trotzdem spielen, das Wiki erkunden und meine Stimme hören, aber Chat und Kamera brauchen die KI-Verbindung. Versuch es gleich noch einmal!',
  ja: '今はAIの脳みそが使えないんだ、友だち。ゲームやウィキ、ボクの声はまだ楽しめるけど、チャットとカメラの答えにはAIの接続が必要なんだ。少ししてからもう一度試してね！',
};

/**
 * Turn a raw BMO brain answer into the reply sent to the browser.
 * When no provider answered, returns an explicit "AI unavailable" message
 * instead of a blank reply so the UI can say exactly what is going on.
 */
export function resolveReply(
  answer: { reply?: string; provider?: string; model?: string },
  language: BmoLanguage,
): { reply: string; unavailable: boolean; provider: string; model: string; language: BmoLanguage } {
  const clean = stripEmoji(typeof answer.reply === 'string' ? answer.reply : '');
  const unavailable = !clean || !answer.provider || answer.provider === 'none';
  return {
    reply: unavailable ? (UNAVAILABLE_REPLIES[language] ?? UNAVAILABLE_REPLIES.en) : clean,
    unavailable,
    provider: unavailable ? 'unavailable' : (answer.provider as string),
    model: unavailable ? 'none' : (answer.model || ''),
    language,
  };
}
