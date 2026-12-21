// Friendly, localized message shown whenever BMO's AI brain cannot be reached.
// Mirrors server/ai/persona.ts UNAVAILABLE_REPLIES so the UI never shows a
// blank reply or a generic "something went wrong" when AI is offline.
import type { SupportedLanguage } from '@/contexts/TranslationContext';

const UNAVAILABLE: Record<SupportedLanguage, string> = {
  en: 'My AI brain is unavailable right now, friend. You can still play games, explore the wiki, and hear my voice, but chat and camera answers need the AI connection. Please try again in a little while!',
  ar: 'عقلي الذكي غير متاح الآن يا صديقي. ما زال بإمكانك لعب الألعاب واستكشاف الويكي والاستماع إلى صوتي، لكن الدردشة وإجابات الكاميرا تحتاج إلى اتصال الذكاء الاصطناعي. حاول مرة أخرى بعد قليل!',
  es: 'Mi cerebro de IA no está disponible ahora mismo, amigo. Aún puedes jugar, explorar la wiki y escuchar mi voz, pero el chat y la cámara necesitan la conexión de IA. ¡Inténtalo de nuevo en un ratito!',
  fr: "Mon cerveau d'IA n'est pas disponible pour le moment, mon ami. Tu peux toujours jouer, explorer le wiki et écouter ma voix, mais le chat et la caméra ont besoin de la connexion IA. Réessaie dans un petit moment !",
  de: 'Mein KI-Gehirn ist gerade nicht verfügbar, Freund. Du kannst trotzdem spielen, das Wiki erkunden und meine Stimme hören, aber Chat und Kamera brauchen die KI-Verbindung. Versuch es gleich noch einmal!',
  ja: '今はAIの脳みそが使えないんだ、友だち。ゲームやウィキ、ボクの声はまだ楽しめるけど、チャットとカメラの答えにはAIの接続が必要なんだ。少ししてからもう一度試してね！',
};

export function aiUnavailableMessage(language: string): string {
  const lang = (language || 'en').toLowerCase().split('-')[0] as SupportedLanguage;
  return UNAVAILABLE[lang] ?? UNAVAILABLE.en;
}

export const AI_UNAVAILABLE_STATUS = 'AI unavailable';
