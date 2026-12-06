import { TbWorld } from 'react-icons/tb';
import { useTranslation, SupportedLanguage } from '@/contexts/TranslationContext';

// Only English + Arabic are offered - everything else falls back to English.
const AVAILABLE: { id: SupportedLanguage; label: string }[] = [
  { id: 'en', label: 'EN' },
  { id: 'ar', label: 'AR' },
];

export default function LanguageSwitcher() {
  const { language, setLanguage } = useTranslation();
  const active = AVAILABLE.some((item) => item.id === language) ? language : 'en';

  return (
    <div
      className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/40 p-1"
      data-testid="language-switcher"
      role="group"
      aria-label="Language"
      dir="ltr"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/70" aria-hidden="true">
        <TbWorld size={15} />
      </span>
      {AVAILABLE.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => setLanguage(item.id)}
          aria-pressed={active === item.id}
          className={`min-h-[36px] min-w-[44px] rounded-full px-3 text-[11px] font-black tracking-wider transition-colors ${
            active === item.id
              ? 'bg-[#2dd4bf] text-[#03211e] shadow-[0_0_14px_rgba(45,212,191,0.45)]'
              : 'text-white/70 hover:bg-white/10 hover:text-white'
          }`}
          data-testid={`language-${item.id}`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
