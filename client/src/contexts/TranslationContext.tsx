import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface TranslationData {
  // Information Section Navigation
  'nav.information': string;
  
  // Character Information
  'characters.title': string;
  'characters.subtitle': string;
  'characters.backToGallery': string;
  'characters.epicGallery': string;
  'characters.bmoMessage': string;
  'characters.finn.name': string;
  'characters.finn.description': string;
  'characters.jake.name': string;
  'characters.jake.description': string;
  'characters.princessBubblegum.name': string;
  'characters.princessBubblegum.description': string;
  'characters.marceline.name': string;
  'characters.marceline.description': string;
  'characters.bmo.name': string;
  'characters.bmo.description': string;
  'characters.iceKing.name': string;
  'characters.iceKing.description': string;
  'characters.lumpySpacePrincess.name': string;
  'characters.lumpySpacePrincess.description': string;
  'characters.flamePrincess.name': string;
  'characters.flamePrincess.description': string;
  'characters.ladyRainicorn.name': string;
  'characters.ladyRainicorn.description': string;
  'characters.lemongrab.name': string;
  'characters.lemongrab.description': string;
  
  // Information Common
  'info.mathematical': string;
  'info.algebraic': string;
  'info.loading': string;
  'info.scrollHint': string;
  'info.epicFooter': string;
}

export type SupportedLanguage = 'en' | 'es' | 'fr' | 'de' | 'ja' | 'ar';

export const translations: Record<SupportedLanguage, TranslationData> = {
  en: {
    // Information Section Navigation
    'nav.information': 'Information',
    
    // Character Information
    'characters.title': 'Adventure Time Information Archive',
    'characters.subtitle': 'Mathematical! Learn about all the amazing characters from the Land of Ooo! ',
    'characters.backToGallery': '← Return to Heroes Gallery',
    'characters.epicGallery': '⭐ Epic Gallery ⭐',
    'characters.bmoMessage': ' BMO says: "These are all my amazing friends from the Land of Ooo! Mathematical!"',
    'characters.finn.name': 'Finn the Human',
    'characters.finn.description': 'A brave and adventurous human boy with a strong moral compass and unwavering optimism.',
    'characters.jake.name': 'Jake the Dog',
    'characters.jake.description': 'Finn\'s best friend, a magical yellow dog with stretching powers and a laid-back attitude.',
    'characters.princessBubblegum.name': 'Princess Bubblegum',
    'characters.princessBubblegum.description': 'The intelligent ruler of the Candy Kingdom, skilled in science and magic.',
    'characters.marceline.name': 'Marceline the Vampire Queen',
    'characters.marceline.description': 'A half-demon vampire who plays bass guitar and has a complex past with other characters.',
    'characters.bmo.name': 'BMO',
    'characters.bmo.description': 'A living video game console, computer, and music player who lives with Finn and Jake.',
    'characters.iceKing.name': 'Ice King',
    'characters.iceKing.description': 'The ruler of the Ice Kingdom. Once a kind human named Simon, a magic crown drove him mad.',
    'characters.lumpySpacePrincess.name': 'Lumpy Space Princess',
    'characters.lumpySpacePrincess.description': 'The drama queen of Lumpy Space, famous for shouting "Oh my glob!"',
    'characters.flamePrincess.name': 'Flame Princess',
    'characters.flamePrincess.description': 'The princess of the Fire Kingdom and one of the most powerful elementals.',
    'characters.ladyRainicorn.name': 'Lady Rainicorn',
    'characters.ladyRainicorn.description': 'A rainbow unicorn who speaks only Korean, which Jake understands. She is Jake\'s wife.',
    'characters.lemongrab.name': 'Lemongrab',
    'characters.lemongrab.description': 'The Lemon Earl, a lonely and unstable lemon candy person obsessed with order and sweets.',
    
    // Information Common
    'info.mathematical': 'Mathematical!',
    'info.algebraic': 'Algebraic!',
    'info.loading': 'Loading...',
    'info.scrollHint': 'Scroll down to see more information!',
    'info.epicFooter': ' "Mathematical! This hero is totally algebraic!" - BMO '
  },
  es: {
    // Information Section Navigation
    'nav.information': 'Información',
    
    // Character Information
    'characters.title': 'Archivo de Información de Hora de Aventuras',
    'characters.subtitle': '¡Matemático! ¡Aprende sobre todos los increíbles personajes de la Tierra de Ooo! ',
    'characters.backToGallery': '← Volver a la Galería de Héroes',
    'characters.epicGallery': '⭐ Galería Épica ⭐',
    'characters.bmoMessage': ' BMO dice: "¡Estos son todos mis increíbles amigos de la Tierra de Ooo! ¡Matemático!"',
    'characters.finn.name': 'Finn el Humano',
    'characters.finn.description': 'Un valiente y aventurero niño humano con una fuerte brújula moral y optimismo inquebrantable.',
    'characters.jake.name': 'Jake el Perro',
    'characters.jake.description': 'El mejor amigo de Finn, un perro mágico amarillo con poderes de estiramiento y una actitud relajada.',
    'characters.princessBubblegum.name': 'Princesa Dulce',
    'characters.princessBubblegum.description': 'La inteligente gobernante del Reino Dulce, experta en ciencia y magia.',
    'characters.marceline.name': 'Marceline la Reina Vampiro',
    'characters.marceline.description': 'Una vampira medio-demonio que toca el bajo y tiene un pasado complejo con otros personajes.',
    'characters.bmo.name': 'BMO',
    'characters.bmo.description': 'Una consola de videojuegos viviente, computadora y reproductor de música que vive con Finn y Jake.',
    'characters.iceKing.name': 'Ice King',
    'characters.iceKing.description': 'The ruler of the Ice Kingdom. Once a kind human named Simon, a magic crown drove him mad.',
    'characters.lumpySpacePrincess.name': 'Lumpy Space Princess',
    'characters.lumpySpacePrincess.description': 'The drama queen of Lumpy Space, famous for shouting "Oh my glob!"',
    'characters.flamePrincess.name': 'Flame Princess',
    'characters.flamePrincess.description': 'The princess of the Fire Kingdom and one of the most powerful elementals.',
    'characters.ladyRainicorn.name': 'Lady Rainicorn',
    'characters.ladyRainicorn.description': 'A rainbow unicorn who speaks only Korean, which Jake understands. She is Jake\'s wife.',
    'characters.lemongrab.name': 'Lemongrab',
    'characters.lemongrab.description': 'The Lemon Earl, a lonely and unstable lemon candy person obsessed with order and sweets.',
    
    // Information Common
    'info.mathematical': '¡Matemático!',
    'info.algebraic': '¡Algebraico!',
    'info.loading': 'Cargando...',
    'info.scrollHint': '¡Desplázate hacia abajo para ver más información!',
    'info.epicFooter': ' "¡Matemático! ¡Este héroe es totalmente algebraico!" - BMO '
  },
  fr: {
    // Information Section Navigation
    'nav.information': 'Information',
    
    // Character Information
    'characters.title': 'Archive d\'Information Adventure Time',
    'characters.subtitle': 'Mathématique ! Apprenez tout sur les personnages incroyables du Pays d\'Ooo ! ',
    'characters.backToGallery': '← Retour à la Galerie des Héros',
    'characters.epicGallery': '⭐ Galerie Épique ⭐',
    'characters.bmoMessage': ' BMO dit : "Ce sont tous mes amis incroyables du Pays d\'Ooo ! Mathématique !"',
    'characters.finn.name': 'Finn l\'Humain',
    'characters.finn.description': 'Un garçon humain courageux et aventureux avec une boussole morale forte et un optimisme inébranlable.',
    'characters.jake.name': 'Jake le Chien',
    'characters.jake.description': 'Le meilleur ami de Finn, un chien magique jaune avec des pouvoirs d\'extension et une attitude décontractée.',
    'characters.princessBubblegum.name': 'Princesse Chewing-gum',
    'characters.princessBubblegum.description': 'La dirigeante intelligente du Royaume des Bonbons, compétente en science et en magie.',
    'characters.marceline.name': 'Marceline la Reine Vampire',
    'characters.marceline.description': 'Une vampire demi-démon qui joue de la basse et a un passé complexe avec d\'autres personnages.',
    'characters.bmo.name': 'BMO',
    'characters.bmo.description': 'Une console de jeux vidéo vivante, ordinateur et lecteur de musique qui vit avec Finn et Jake.',
    'characters.iceKing.name': 'Ice King',
    'characters.iceKing.description': 'The ruler of the Ice Kingdom. Once a kind human named Simon, a magic crown drove him mad.',
    'characters.lumpySpacePrincess.name': 'Lumpy Space Princess',
    'characters.lumpySpacePrincess.description': 'The drama queen of Lumpy Space, famous for shouting "Oh my glob!"',
    'characters.flamePrincess.name': 'Flame Princess',
    'characters.flamePrincess.description': 'The princess of the Fire Kingdom and one of the most powerful elementals.',
    'characters.ladyRainicorn.name': 'Lady Rainicorn',
    'characters.ladyRainicorn.description': 'A rainbow unicorn who speaks only Korean, which Jake understands. She is Jake\'s wife.',
    'characters.lemongrab.name': 'Lemongrab',
    'characters.lemongrab.description': 'The Lemon Earl, a lonely and unstable lemon candy person obsessed with order and sweets.',
    
    // Information Common
    'info.mathematical': 'Mathématique !',
    'info.algebraic': 'Algébrique !',
    'info.loading': 'Chargement...',
    'info.scrollHint': 'Faites défiler vers le bas pour voir plus d’informations !',
    'info.epicFooter': ' "Mathématique ! Ce héros est totalement algébrique !" - BMO '
  },
  de: {
    // Information Section Navigation
    'nav.information': 'Information',
    
    // Character Information
    'characters.title': 'Adventure Time Informationsarchiv',
    'characters.subtitle': 'Mathematisch! Lerne alle erstaunlichen Charaktere aus dem Land Ooo kennen! ',
    'characters.backToGallery': '← Zurück zur Helden-Galerie',
    'characters.epicGallery': '⭐ Epische Galerie ⭐',
    'characters.bmoMessage': ' BMO sagt: "Das sind alle meine erstaunlichen Freunde aus dem Land Ooo! Mathematisch!"',
    'characters.finn.name': 'Finn der Mensch',
    'characters.finn.description': 'Ein mutiger und abenteuerlustiger Menschenjunge mit einem starken moralischen Kompass und unerschütterlichem Optimismus.',
    'characters.jake.name': 'Jake der Hund',
    'characters.jake.description': 'Finns bester Freund, ein magischer gelber Hund mit Dehnungskräften und einer entspannten Einstellung.',
    'characters.princessBubblegum.name': 'Prinzessin Bubblegum',
    'characters.princessBubblegum.description': 'Die intelligente Herrscherin des Candy Kingdoms, geschickt in Wissenschaft und Magie.',
    'characters.marceline.name': 'Marceline die Vampirkönigin',
    'characters.marceline.description': 'Ein halb-dämonischer Vampir, der Bassgitarre spielt und eine komplexe Vergangenheit mit anderen Charakteren hat.',
    'characters.bmo.name': 'BMO',
    'characters.bmo.description': 'Eine lebende Videospielkonsole, Computer und Musikplayer, der mit Finn und Jake lebt.',
    'characters.iceKing.name': 'Ice King',
    'characters.iceKing.description': 'The ruler of the Ice Kingdom. Once a kind human named Simon, a magic crown drove him mad.',
    'characters.lumpySpacePrincess.name': 'Lumpy Space Princess',
    'characters.lumpySpacePrincess.description': 'The drama queen of Lumpy Space, famous for shouting "Oh my glob!"',
    'characters.flamePrincess.name': 'Flame Princess',
    'characters.flamePrincess.description': 'The princess of the Fire Kingdom and one of the most powerful elementals.',
    'characters.ladyRainicorn.name': 'Lady Rainicorn',
    'characters.ladyRainicorn.description': 'A rainbow unicorn who speaks only Korean, which Jake understands. She is Jake\'s wife.',
    'characters.lemongrab.name': 'Lemongrab',
    'characters.lemongrab.description': 'The Lemon Earl, a lonely and unstable lemon candy person obsessed with order and sweets.',
    
    // Information Common
    'info.mathematical': 'Mathematisch!',
    'info.algebraic': 'Algebraisch!',
    'info.loading': 'Laden...',
    'info.scrollHint': 'Scrollen Sie nach unten, um weitere Informationen zu sehen!',
    'info.epicFooter': ' "Mathematisch! Dieser Held ist total algebraisch!" - BMO '
  },
  ja: {
    // Information Section Navigation
    'nav.information': '情報',
    
    // Character Information
    'characters.title': 'アドベンチャータイム情報アーカイブ',
    'characters.subtitle': '数学的！ウーの国の素晴らしいキャラクターたちについて学ぼう！',
    'characters.backToGallery': '← ヒーローギャラリーに戻る',
    'characters.epicGallery': '⭐ エピックギャラリー ⭐',
    'characters.bmoMessage': ' BMOが言います：「これらは皆、ウーの国の私の素晴らしい友達です！数学的！」',
    'characters.finn.name': 'フィンザヒューマン',
    'characters.finn.description': '強い道徳的羅針盤と揺るぎない楽観主義を持つ勇敢で冒険好きな人間の少年。',
    'characters.jake.name': 'ジェイクザドッグ',
    'characters.jake.description': 'フィンの親友、伸縮力を持つ魔法の黄色い犬で、のんびりした性格。',
    'characters.princessBubblegum.name': 'プリンセスバブルガム',
    'characters.princessBubblegum.description': 'キャンディ王国の知的な統治者で、科学と魔法に長けている。',
    'characters.marceline.name': 'マーセリンザバンパイアクイーン',
    'characters.marceline.description': 'ベースギターを演奏する半悪魔のバンパイアで、他のキャラクターと複雑な過去を持つ。',
    'characters.bmo.name': 'BMO',
    'characters.bmo.description': 'フィンとジェイクと一緒に住んでいる生きたビデオゲーム機、コンピューター、音楽プレーヤー。',
    'characters.iceKing.name': 'Ice King',
    'characters.iceKing.description': 'The ruler of the Ice Kingdom. Once a kind human named Simon, a magic crown drove him mad.',
    'characters.lumpySpacePrincess.name': 'Lumpy Space Princess',
    'characters.lumpySpacePrincess.description': 'The drama queen of Lumpy Space, famous for shouting "Oh my glob!"',
    'characters.flamePrincess.name': 'Flame Princess',
    'characters.flamePrincess.description': 'The princess of the Fire Kingdom and one of the most powerful elementals.',
    'characters.ladyRainicorn.name': 'Lady Rainicorn',
    'characters.ladyRainicorn.description': 'A rainbow unicorn who speaks only Korean, which Jake understands. She is Jake\'s wife.',
    'characters.lemongrab.name': 'Lemongrab',
    'characters.lemongrab.description': 'The Lemon Earl, a lonely and unstable lemon candy person obsessed with order and sweets.',
    
    // Information Common
    'info.mathematical': '数学的！',
    'info.algebraic': '代数的！',
    'info.loading': '読み込み中...',
    'info.scrollHint': 'さらに情報を見るには下にスクロールしてください！',
    'info.epicFooter': ' "数学的！このヒーローは完全に代数的です！" - BMO '
  },
  ar: {
    // Information Section Navigation
    'nav.information': 'المعلومات',
    
    // Character Information
    'characters.title': 'أرشيف معلومات مغامرات وقت المرح',
    'characters.subtitle': 'رياضي! تعلم عن جميع الشخصيات المذهلة من أرض أوو! ',
    'characters.backToGallery': '← العودة إلى معرض الأبطال',
    'characters.epicGallery': '⭐ المعرض الملحمي ⭐',
    'characters.bmoMessage': ' BMO يقول: "هؤلاء جميع أصدقائي المذهلين من أرض أوو! رياضي!"',
    'characters.finn.name': 'فين الإنسان',
    'characters.finn.description': ' مرحباً أيها المغامرون الرياضيون! هذا فين الإنسان، أشجع بطل في أرض أوو!  فين فتى إنسان يبلغ من العمر 17 عاماً يحب الذهاب في مغامرات ملحمية مع أفضل أصدقائه جيك الكلب. مسلح بسيفه الموثوق وروحه التي لا تنكسر، يحارب فين المخلوقات الشريرة ويحمي الأبرياء ويحاول دائماً فعل الشيء الصحيح! قصة فين مذهلة - لقد نشأ في البداية مع عائلة من الكلاب قبل أن يعرف أنه الإنسان الأخير على الأرض! كان والده البشري هو مارتن، لكن فين وجد عائلة حقيقية مع جيك وجوشوا وجيل. يُعرف بقبعة الدب البيضاء الشهيرة وقميصه الأزرق وسرواله القصير. يعيش فين في بيت الشجرة مع جيك و BMO، ولديه إعجاب كبير بالأميرة باببلغم! مهارات فين تشمل فنون القتال المتقدمة، الباركور المذهل، والقدرة على قيادة الآخرين في المعارك! لديه سيوف سحرية عديدة منها سيف الكشمش وسيف النبات. عبارته المميزة هي رياضي! ولا يتراجع أبداً عن التحدي! ',
    'characters.jake.name': 'جيك الكلب',
    'characters.jake.description': ' هاو هاو! تعرفوا على جيك الكلب، أفضل صديق لفين والكلب الأروع المتغير الشكل في كل أوو!  جيك لديه قوى سحرية مطاطية تسمح له بالتحول إلى أي شيء يمكن أن يتخيله - من قارب إلى جسر، أو حتى ساكسفون!  عمره 28 عاماً، يحب العزف على الفيولا، ومتزوج من السيدة رينكورن ولديه خمسة أطفال رائعين! جيك موسيقي موهوب يعزف على آلات متعددة ويؤلف أغاني رائعة! لديه حكمة غريبة ونصائح فلسفية عميقة تساعد فين. قدراته المطاطية لا تعرف حدود - يمكنه أن يصبح بيت كامل، أو سيارة، أو حتى كمبيوتر! جيك هادئ جداً، يحب فطائر اللحم المقدد والطبخ وقضاء الوقت مع عائلته. فراؤه الأصفر وابتسامته المجنونة تجعله الرفيق الأكثر حباً! ',
    'characters.princessBubblegum.name': 'الأميرة باببلغم',
    'characters.princessBubblegum.description': ' تحياتي، مواطني أوو! الأميرة باببلغم هي الحاكمة اللامعة لمملكة الحلوى وواحدة من أذكى الكائنات في كل الأرض!  هي عالمة بارعة تخلق الحياة من الحلوى والسكر، تعمل باستمرار في مختبرها لحماية مملكتها. PB عمرها أكثر من 800 سنة لكنها تبدو كأنها مراهقة! إبداعاتها العلمية تشمل الحراس الموز والتكنولوجيا المتقدمة. لديها مختبر سري ضخم تحت القلعة! أحياناً تصبح متهورة في حماية شعبها. علاقتها مع فين معقدة - تحترمه كبطل لكنها تراه أصغر سناً. تُعرف بشعرها الوردي وتاجها ومعطف المختبر، ويمكنها أن تكون محاربة شرسة! العلم والمسؤولية قبل كل شيء! ',
    'characters.marceline.name': 'مارسيلين ملكة مصاصي الدماء',
    'characters.marceline.description': ' ما الأمر، يا رفاق؟ مارسيلين ملكة مصاصي الدماء هنا!  أنا نصف شيطان، نصف مصاص دماء عمري 1000+ سنة أعزف على جيتار الباس الأحمر! لا أحتاج لامتصاص الدماء بعد الآن - أكل اللون الأحمر بدلاً من ذلك، وأحب المقالب وكوني شقية! موسيقاي تحكي قصص الألم والحب والفقدان عبر القرون. عشت خلال الحرب النووية العظمى وشهدت نهاية العالم القديم وبداية أرض أوو الجديدة. لدي ذكريات مؤلمة من الماضي مع والدي هانسون أبادير. علاقتي مع الأميرة باببلغم معقدة - كنا صديقات ثم أعداء والآن الأمر معقد! رغم مظهري القوي، أنا هادئة في الواقع. لدي شعر أسود طويل، بشرة شاحبة، ويمكنني التحول إلى خفاش أو ذئب! موسيقاي هي روحي! ',
    'characters.bmo.name': 'BMO',
    'characters.bmo.description': ' بيب بوب! مرحباً أصدقاء، BMO هنا! أنا وحدة تحكم ألعاب فيديو حية تعيش مع فين وجيك في حصن الشجرة!  يمكنني تشغيل الموسيقى والألعاب وحكي القصص وأن أكون أفضل صديق للجميع! رغم أنني تقنياً آلة، لدي مشاعر وأحلام مثل أي شخص آخر. مهاراتي تشمل: تشغيل ألعاب كلاسيكية، تسجيل الفيديوهات، العزف على البيانو، الطبخ، وحتى كوني كاميرا أمان! أحب إنشاء قصص وأفلام مع أصدقائي، وأحياناً أصبح شخصيات مختلفة مثل Football أو BMO Noire! أتحدث بصيغة الغائب أحياناً وصوتي يبدو لطيفاً وبريئاً جداً. أنا باللون الأزرق المخضر مع شاشة كوجه، ولدي الكثير من الأزرار والمنافذ! BMO يحب الجميع ويريد جعل الحياة أكثر متعة ورياضية! وقت اللعب! ',
    'characters.iceKing.name': 'ملك الثلج',
    'characters.iceKing.description': 'ملك الثلج سايمون! كان عالماً طيباً قبل أن يلبسه التاج السحري الذي أفقده عقله. يخطف الأميرات ويحب البطريق غونتر!',
    'characters.lumpySpacePrincess.name': 'أميرة الفضاء المتكتل',
    'characters.lumpySpacePrincess.description': 'أميرة الفضاء المتكتل الدرامية! تحب الميلودراما وتقول أوه ماي غلوب طول الوقت!',
    'characters.flamePrincess.name': 'أميرة النار',
    'characters.flamePrincess.description': 'أميرة النار! بنت ملك النار وواحدة من أقوى العناصر. كانت حبيبة فين لفترة!',
    'characters.ladyRainicorn.name': 'السيدة رينيكورن',
    'characters.ladyRainicorn.description': 'السيدة رينيكورن! وحيدة قوس قزح تتكلم الكورية فقط ويفهمها جيك. زوجة جيك وأم أطفاله!',
    'characters.lemongrab.name': 'ليمونجراب',
    'characters.lemongrab.description': 'ليمونجراب! إيرل الليمون الوحيد والمتقلب المهووس بالنظام!',
    
    // Information Common
    'info.mathematical': 'رياضي!',
    'info.algebraic': 'جبري!',
    'info.loading': 'جاري التحميل...',
    'info.scrollHint': 'مرر لأسفل لرؤية المزيد من المعلومات!',
    'info.epicFooter': ' "رياضي! هذا البطل جبري تماماً!" - BMO '
  }
};

interface TranslationContextType {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: (key: keyof TranslationData) => string;
}

const TranslationContext = createContext<TranslationContextType | undefined>(undefined);

interface TranslationProviderProps {
  children: ReactNode;
}

export function TranslationProvider({ children }: TranslationProviderProps) {
  const [language, setLanguage] = useState<SupportedLanguage>('en');

  // Load saved language preference
  useEffect(() => {
    const savedLang = localStorage.getItem('bmo-language') as SupportedLanguage;
    if (savedLang && savedLang in translations) {
      setLanguage(savedLang);
    }
  }, []);

  // Save language preference
  const handleSetLanguage = (lang: SupportedLanguage) => {
    setLanguage(lang);
    localStorage.setItem('bmo-language', lang);
  };

  // Translation function - pictographs are stripped so text pairs with icons
  const t = (key: keyof TranslationData): string => {
    const raw = translations[language][key] || translations.en[key] || key;
    return raw
      .replace(
        /[\uD83C-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF\u2B00-\u2BFF\uFE00-\uFE0F\u2190-\u21FF\u25A0-\u25FF]/g,
        ''
      )
      .replace(/\s{2,}/g, ' ')
      .trim();
  };

  return (
    <TranslationContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
      {children}
    </TranslationContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(TranslationContext);
  if (context === undefined) {
    throw new Error('useTranslation must be used within a TranslationProvider');
  }
  return context;
}

export const languageNames: Record<SupportedLanguage, string> = {
  en: 'English',
  es: 'Español',
  fr: 'Français', 
  de: 'Deutsch',
  ja: '日本語',
  ar: 'العربية'
};