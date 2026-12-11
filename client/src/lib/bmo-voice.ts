// BMO voice engine - BMO voice ONLY. No fallback voices, ever.
//
// Playback order for every line:
//   1. Pre-generated studio file  (/voice/<id>-<lang>.mp3, made with Fish Audio)
//   2. Live Fish Audio voice       (POST /api/voice - needs FISH_API_KEY on the server)
// If neither is available, it stays silent (no robotic browser voice).
//
// Only the public voice MODEL id lives here. The secret API key NEVER
// touches the client - it stays in FISH_API_KEY on the server.
import type { WikiEpisode } from './wiki-episodes';

export const FISH_VOICE_ID = '94b4570683534e37993fdffbd47d084b';

// Real public Fish Audio models for each friend, verified against
// GET https://api.fish.audio/model/<id>. English clips use these voices so a
// character never sounds like BMO; Arabic keeps BMO's bilingual voice because
// most of these public models are English/Korean only.
export const CHAR_VOICE_IDS = {
  finn: 'e073a588debb48cd8d82cdb3c9d813b6',
  jake: '02291514dd824f3e869326b4e0638c46',
  bubblegum: '07f29bc9e88847e69a38a2b86900c92f',
  marceline: '7bcb365516d84281b42db2ce72821462',
  bmo: '94b4570683534e37993fdffbd47d084b',
  'ice-king': '5c26b33ba01a41cabda53c79df6778cb',
  lsp: 'cd4c9568b0b448ddabbe66be1546581b',
  'flame-princess': '4cb9bb99081b402b8bbf1a3bba896e67',
  rainicorn: '2911807a32974d338c54164474aeaf03',
  lemongrab: '96295e9e68494fab8ae8cb4c0e9d150f',
} as const;

export type VoiceLang = 'en' | 'ar';

export type VoiceLineId =
  | 'welcome'
  | 'tttWin'
  | 'tttLose'
  | 'tttTie'
  | 'snakeOver'
  | 'snakeBest'
  | 'mazeLevel'
  | 'mazeAll'
  | 'quizHigh'
  | 'quizMid'
  | 'quizLow'
  | 'memoryWin'
  | 'bmoDance'
  | 'bmoSkate'
  | 'bmoAway'
  | 'lemongrabRage';

export const VOICE_LINES: Record<VoiceLineId, { en: string; ar: string }> = {
  welcome: {
    en: '[happy] Hello friends! I waited for you. [soft tone] I am so happy you are here.',
    ar: 'أهلاً أصدقائي! استنيتكم. [soft tone] مبسوط إنكم هنا.',
  },
  tttWin: {
    en: '[happy] Mathematical! You win! [soft tone] So proud of you!',
    ar: 'رياضي! كسبت! [soft tone] فخور بيك!',
  },
  tttLose: {
    en: '[sad] Oh no, Beemo wins this time. [soft tone] Next time you will win.',
    ar: '[sad] يا خسارة، بيمو كسب المرة دي. [soft tone] المرة الجاية هتكسب.',
  },
  tttTie: {
    en: "[happy] It's a tie! Good game. [soft tone] Again?",
    ar: 'تعادل! لعبة جميلة. [soft tone] تاني؟',
  },
  snakeOver: {
    en: '[sad] Game over. [soft tone] Tasty try though.',
    ar: 'انتهت اللعبة. [soft tone] محاولة لذيذة.',
  },
  snakeBest: {
    en: '[happy] New best score! Algebraic!',
    ar: 'رقم قياسي جديد! جبري!',
  },
  mazeLevel: {
    en: '[happy] Level complete! Nice!',
    ar: 'المستوى خلص! جميل!',
  },
  mazeAll: {
    en: '[happy] You finished every maze! Hero!',
    ar: 'خلصت كل المتاهات! بطل!',
  },
  quizHigh: {
    en: '[happy] Amazing! True Adventure Time fan!',
    ar: 'ممتاز! من عشاق وقت المغامرة!',
  },
  quizMid: {
    en: '[happy] Not bad. Keep going!',
    ar: 'مش وحش. كمل!',
  },
  quizLow: {
    en: '[soft tone] Watch more and try again. Beemo believes in you.',
    ar: '[soft tone] اتفرج أكتر وحاول تاني. بيمو مصدق فيك.',
  },
  memoryWin: {
    en: '[happy] You found them all! Super brain!',
    ar: 'لقيتهم كلهم! مخ سوبر!',
  },
  bmoDance: {
    en: '[happy] Woohoo! Dance party!',
    ar: 'ووهوو! حفلة رقص!',
  },
  bmoSkate: {
    en: "[happy] Let's go! Skate time!",
    ar: 'يلا بينا! وقت التزحلق!',
  },
  bmoAway: {
    en: '[soft tone] Beemo is away. Back in five minutes.',
    ar: '[soft tone] بيمو مش هنا. راجع بعد خمس دقايق.',
  },
  lemongrabRage: {
    en: '[angry] Unacceptable! This is unacceptable! One million years dungeon!',
    ar: '[angry] غير مقبول! ده غير مقبول! سجن مليون سنة!',
  },
};

// Second takes with a different mood - speakLine picks one at random
// so Beemo never sounds like a recording. Files: <id>-<lang>-b.mp3.
export const VOICE_VARIANTS: Record<VoiceLineId, { en: string; ar: string }> = {
  lemongrabRage: {
    en: '[angry] Unacceptable! Dungeon time!',
    ar: '[angry] غير مقبول! وقت السجن!',
  },
  welcome: {
    en: '[soft tone] Oh! Friends! I was waiting for you.',
    ar: 'أوه! أصحابي! كنت مستنيكم.',
  },
  tttWin: {
    en: '[happy] Victory! Beemo knew you could do it!',
    ar: 'فوز! كنت عارف إنك تقدر!',
  },
  tttLose: {
    en: '[soft tone] Beemo takes this round.',
    ar: 'بيمو خد الجولة دي.',
  },
  tttTie: {
    en: 'Nobody loses! Again!',
    ar: 'محدش خسر! تاني!',
  },
  snakeOver: {
    en: '[soft tone] Crunch. Tasty game over.',
    ar: 'خبطة. لعبة لذيذة وخلصت.',
  },
  snakeBest: {
    en: '[happy] Best score ever! Beemo is so proud!',
    ar: 'أحلى سكور! بيمو فخور أوي!',
  },
  mazeLevel: {
    en: 'Through the maze! Nice!',
    ar: 'عديت المتاهة! جميل!',
  },
  mazeAll: {
    en: 'Every maze! All ten! Hero!',
    ar: 'كل المتاهات! العشرة! بطل!',
  },
  quizHigh: {
    en: 'Genius! Beemo bows to you!',
    ar: 'عبقري! بيمو بينحنيلك!',
  },
  quizMid: {
    en: 'Good! One more round?',
    ar: 'حلو! جولة كمان؟',
  },
  quizLow: {
    en: '[soft tone] Hmm. Beemo believes in you. Retry.',
    ar: '[soft tone] همم. بيمو مصدق فيك. حاول تاني.',
  },
  memoryWin: {
    en: 'Pairs complete! Super brain!',
    ar: 'كل الأزواج! مخ سوبر!',
  },
  bmoDance: {
    en: 'Dance! Dance!',
    ar: 'ارقص! ارقص!',
  },
  bmoSkate: {
    en: 'Wheels on! Here we go!',
    ar: 'يلا نطير! بينا!',
  },
  bmoAway: {
    en: '[soft tone] Be right back. Do not touch my buttons.',
    ar: '[soft tone] راجع على طول. محدش يلمس الزراير.',
  },
};

// The long story of Adventure Time, told by Beemo himself - covers most characters.
export const BMO_STORY: { en: string; ar: string } = {
  en: 'Hello guys! Welcome to my own site! I am Beemo! Do you want to know the story of this adventure? Long ago, in the magical Land of Ooo, a brave boy named Finn was all alone. He had no family. But then he met Jake, his stretchy dog brother who can stretch and stretch. Jake helps Finn every day, and I help too. I am Beemo, their little console. I beep boop and play games while they fight monsters. Then we met Princess Bubblegum, ruler of Candy Kingdom, so smart. And Marceline, who eats the color red and plays bass. But not everyone is friendly. The Ice King steals princesses. He is really lonely Simon. And Lemongrab shouts Unacceptable. But Lumpy Space Princess says Oh my glob. And Flame Princess is fire, and Lady Rainicorn speaks only Korean but Jake understands. All of them are my friends. And now this site is our new tree fort. Welcome home, friend!',
  ar: 'أهلاً يا جماعة! أهلاً بيكم في موقعي! أنا بيمو! عايزين تعرفوا حكاية المغامرة دي؟ من زمان، في أرض أوو السحرية، ولد شجاع اسمه فين كان وحيد. مكنش عنده عيلة. بس بعدين قابل جيك، أخوه الكلب المطاطي اللي بيتمدد ويتمدد. جيك بيساعد فين كل يوم، وأنا كمان بساعد. أنا بيمو، الجهاز الصغير بتاعهم. بعمل بيب بوب وبلعب ألعاب وهم بيحاربوا الوحوش. وبعدين قابلنا الأميرة باببلغم، حاكمة مملكة الحلوى الذكية أوي. ومارسيلين اللي بتاكل اللون الأحمر وبتعزف باس. بس مش كل الناس طيبين. ملك الثلج بيخطف الأميرات. هو في الحقيقة سايمون الوحيد. وليمونجراب بيصرخ غير مقبول. بس أميرة الفضاء المتكتل بتقول أوه ماي غلوب. وأميرة النار من نار، والسيدة رينيكورن بتتكلم كوري بس وجيك بيفهمها. كلهم صحابي. والموقع ده بقى بيت الشجرة الجديد بتاعنا. أهلاً بيك في بيتك يا صديقي!',
};

/** Play the Adventure Time story: studio file first, live voice second. */
export async function speakStory(lang: VoiceLang): Promise<void> {
  setVoiceLoading(true);
  try {
    const res = await fetch(`/voice/story-${lang}.mp3`, { method: 'HEAD' });
    if (res.ok) {
      await playUrl(`/voice/story-${lang}.mp3`, () => setVoiceLoading(false));
      return;
    }
  } catch {
    /* fall through */
  } finally {
    setVoiceLoading(false);
  }
  await speakText(BMO_STORY[lang], lang);
}

// What Beemo itself SAYS about each friend - longer stories, Beemo is inside each one
export type WikiCharKey =
  | 'finn' | 'jake' | 'bubblegum' | 'marceline' | 'bmo'
  | 'ice-king' | 'lsp' | 'flame-princess' | 'rainicorn' | 'lemongrab';

// Full first-person stories, spoken in each character's own voice so the wiki
// folder feels like the character is really talking to you.
export const BMO_SAYS: Record<WikiCharKey, { en: string; ar: string }> = {
  finn: {
    en: "[happy] I'm Finn the Human, and this is my best friend Jake! We live in a tree fort in the Land of Ooo with our little game console, Beemo. I was found in the woods as a baby and adopted by Joshua and Margaret, so Jake and I grew up as brothers. I swing my sword, fight monsters, and help anybody who needs it, even when I get scared. I have met so many friends, like Princess Bubblegum and Marceline, and I have learned that being a hero means being kind. Mathematical! Let's go on an adventure together!",
    ar: "أنا فين البشري، وده أعز صاحبي جيك! عايشين في بيت شجرة في أرض أوو مع جهاز الألعاب بتاعنا بيمو. لقوني في الغابة وأنا بيبي، وتبناني جوشوا ومارجريت، فجيك وأنا كبرنا إخوات. بحرك سيفي وبحارب الوحوش وبساعد أي حد محتاج، حتى لو خفت. قابلت أصحاب كتير زي الأميرة باببلغم ومارسيلين، واتعلمت إن البطل الحقيقي لازم يكون طيب. رياضي! يلا بينا في مغامرة!"
  },
  jake: {
    en: "[happy] I'm Jake the Dog, and I'm Finn's adoptive brother and best friend! I'm a magic dog with stretchy powers, so I can turn into a boat, a bridge, a trampoline, or a giant fist whenever we need one. I love a good sandwich, a long nap, and hanging out with my girlfriend Lady Rainicorn. We have five amazing pups, and they keep life pretty wild. Finn and Beemo are my family, and I would stretch across all of Ooo for them. Let's chill, dude.",
    ar: "أنا جيك الكلب، أخو فين بالتبني وأعز صاحبه! أنا كلب سحري عندي قدرة التمدد، فأقدر أبقى مركب أو كوبري أو ترامبولين أو قبضة عملاقة وقت ما نحتاج. بحب السندوتش والنايم الطويل والقعدة مع حبيبتي السيدة رينيكورن. عندنا خمسة جراي رائعين وبيلخبطوا حياتنا كلها. فين وبيمو عيلتي، وأنا مستعد أتمدد عبر كل أوو عشانهم. يلا نرتاح يا صاحبي."
  },
  bubblegum: {
    en: "[confident] I am Princess Bonnibel Bubblegum, ruler of the Candy Kingdom. I have ruled for more than eight hundred years, and I built most of my candy citizens in my laboratory. Science is my favorite thing in the world, but it has also caused a few disasters. Finn, Jake, and Beemo are dear friends, and Marceline is very special to me. I will do anything to keep my people safe, even when the choices are hard. Now, let us do some science!",
    ar: "أنا الأميرة بونيبيل باببلغم، حاكمة مملكة الحلوى. بحكم من أكتر من تمنمية سنة، وبنيت معظم مواطني الحلوى في معملي. العلم أحب حاجة عندي، بس سبّب كمان كام كارثة. فين وجيك وبيمو أعز أصحابي، ومارسيلين ليها مكانة خاصة عندي. هعمل أي حاجة عشان أحافظ على شعبي، حتى لو الاختيارات صعبة. يلا نعمل شوية علم!"
  },
  marceline: {
    en: "[cool] Hey, I'm Marceline the Vampire Queen, and I have been rocking for about a thousand years. I'm a half-demon vampire, but I don't drink blood; I eat the color red instead. I play bass, write songs, and fly around Ooo looking for trouble and good times. My dad is Hunson Abadeer, the ruler of the Nightosphere, which is a whole thing. Finn and Jake are my best buds, and Princess Bubblegum is my favorite person. Let's make some noise!",
    ar: "أهلاً، أنا مارسيلين ملكة مصاصي الدماء، وبعمل روك من حوالي ألف سنة. أنا نص شيطانة ونص مصاصة دماء، بس مش بشرب دم؛ باكل اللون الأحمر بدالها. بعزف باس وبكتب أغاني وبطير في أوو أدور على مغامرات ووقت حلو. أبويا هونسون أبادير حاكم النايتروسفير، ودي حكاية طويلة. فين وجيك أعز أصحابي، والأميرة باببلغم أحب واحدة عندي. يلا نعمل دوشة!"
  },
  bmo: {
    en: "[happy] Hi! I'm Beemo, a living video game console and Finn's best little buddy! I play games, make music, take photos, and go on adventures with Finn and Jake. I have a big imagination, so sometimes I pretend to be a detective, a cowboy, or a hero. I feel happy, sad, and lonely just like everybody else, and hugs always help. My friends are my favorite thing in the whole world. Beep boop! Let's play!",
    ar: "أهلاً! أنا بيمو، جهاز ألعاب حي وصاحب فين الصغير! بلعب ألعاب وبعمل موسيقى وبصوّر وبمشي مغامرات مع فين وجيك. خيالي واسع، فساعات بتخيل نفسي محقق أو راعي بقر أو بطل. بحس بفرحة وحزن ووحدة زي أي حد، والحضن دايماً بيساعد. أصحابي أهم حاجة في الدنيا كلها. بيب بوب! يلا نلعب!"
  },
  'ice-king': {
    en: "[silly] I'm the Ice King, ruler of the Ice Kingdom and master of snow! I have a magic crown, a loyal penguin named Gunter, and a whole lot of ice. I used to be a man named Simon Petrikov, but the crown changed me and made me forget things. I kidnap princesses because I get lonely, but deep down I just want a friend. Finn and Jake usually stop me, and maybe that's okay. Wanna hear my fan fiction?",
    ar: "أنا ملك الثلج، حاكم مملكة الثلج وسيد التلج! عندي تاج سحري وبنغوين مخلص اسمه جونتر ودنيا تلج. زمان كنت راجل اسمه سايمون بيتروكوف، بس التاج غيّرني وخلاني أنسى حاجات كتير. بخطف الأميرات عشان بحس بالوحدة، بس جوايا عايز صديق بس. فين وجيك عادة بيوقفوني، ويمكن ده عادي. عايز تسمع قصتي؟"
  },
  lsp: {
    en: "[dramatic] Oh my glob, I'm Lumpy Space Princess, the queen of Lumpy Space and the queen of drama! My lumps are fabulous, and anybody who says otherwise is literally wrong. I used to live with my parents, but now I mostly hang out in the woods and do my own thing. Finn and Jake are cool, even if they don't appreciate my style. I have a lot of feelings, and I'm not afraid to share them. Ugh, you're so lucky to meet me.",
    ar: "أوه ماي غلوب، أنا أميرة الفضاء المتكتل، ملكة الفضاء المتكتل وملكة الدراما! تكتلاتي تحفة، وأي حد يقول غير كده غلط بجد. زمان كنت عايشة مع بابا وماما، بس دلوقتي بقعد في الغابة وبعمل اللي أنا عايزاه. فين وجيك كوولين، حتى لو مش فاهمين ستايلي. عندي مشاعر كتير ومش خايفة أقولها. أوه، أنت محظوظ جداً إنك قابلتني."
  },
  'flame-princess': {
    en: "[calm] I am Flame Princess, and my real name is Phoebe. I rule the Fire Kingdom, and my flames burn brighter when I trust someone. My father locked me in a lantern for fourteen years, so I have a lot of anger and a lot of feelings to figure out. Finn helped me see the world, and Cinnamon Bun is one of my closest friends. I am still learning how to stay calm, because my heat core can be dangerous when I lose control. Please do not hug me.",
    ar: "أنا أميرة النار، واسمي الحقيقي فيبي. بحكم مملكة النار، وناري بتنوّر أكتر لما أثق في حد. أبويا حبسني في فانوس أربعتاشر سنة، فعندي غضب ومشاعر كتير محتاجة أفهمها. فين ساعدني أشوف الدنيا، وسينامون بان من أقرب أصحابي. لسه بتعلم أهدى، لأن قلب النار بتاعي ممكن يبقى خطير لو فقدت السيطرة. بس متحضنونيش."
  },
  rainicorn: {
    en: "안녕하세요! 저는 레이디 레인보우콘입니다. 저는 캔디 왕국의 공주 버블검의 왕실 말이자 가장 친한 친구예요. 저는 한국어로만 말하지만, 제이크는 제 마음을 항상 알아들어요. 저는 무지개, 음악, 그리고 비올라를 사랑해요. 제이크와 함께 다섯 마리의 무지개 강아지를 키우고 있답니다. 사랑해요!",
    ar: "أهلاً يا صاحبي! أنا السيدة رينيكورن، الحصان الملكي للأميرة باببلغم وأعز صديقة ليها. بتكلم كوري بس، وجيك بيفهم كل كلمة بقولها. بحب قوس قزح والموسيقى والفيولا، وعندي خمسة جراي حلوين مع جيك. الحب رياضي!"
  },
  lemongrab: {
    en: "[angry] UNACCEPTABLE! I am the Earl of Lemongrab, ruler of the Earldom of Lemongrab! Princess Bubblegum created me, and everything in my kingdom must be perfect, clean, and orderly. I shout because nobody listens, and I give one million years dungeon to anything that annoys me. I made a brother once, but even that got complicated. Maybe I am lonely, but do not touch my lemon walls! Now, be quiet and obey!",
    ar: "غير مقبول! أنا إيرل ليمونجراب، حاكم إمارة ليمونجراب! الأميرة باببلغم خلقتني، وكل حاجة في مملكتي لازم تبقى مثالية ونضيفة ومنظمة. بصيت عشان محدش بيسمعني، وبحكم بسجن مليون سنة على أي حاجة تضايقني. عملت أخو مرة، بس دي كمان بقت معقدة. يمكن أنا وحيد، بس متلمسش حيطة الليمون بتاعتي! دلوقتي اسكت وأطيع!"
  },
};

const CHAR_KEYS: readonly string[] = ['finn', 'jake', 'bubblegum', 'marceline', 'bmo', 'ice-king', 'lsp', 'flame-princess', 'rainicorn', 'lemongrab'];

/** A character speaks: studio file first, live voice in their own voice second.
 * For characters without a custom line, BMO narrates the provided story text. */
export async function speakCharacter(slug: string, lang: VoiceLang, storyText?: string): Promise<void> {
  const key = slug as WikiCharKey;
  if (CHAR_KEYS.includes(slug)) {
    setVoiceLoading(true);
    try {
      const res = await fetch(`/voice/char-${key}-${lang}.mp3`, { method: 'HEAD' });
      if (res.ok) {
        await playUrl(`/voice/char-${key}-${lang}.mp3`, () => setVoiceLoading(false));
        return;
      }
    } catch {
      /* fall through */
    } finally {
      setVoiceLoading(false);
    }
    const text = storyText?.trim() || BMO_SAYS[key][lang];
    await speakText(text, lang, storyText?.trim() ? FISH_VOICE_ID : CHAR_VOICE_IDS[key]);
    return;
  }

  if (storyText?.trim()) {
    await speakText(storyText.trim(), lang, FISH_VOICE_ID);
  }
}

export type CatchphraseId =
  | 'finnMathematical'
  | 'lemongrabUnacceptable'
  | 'bmoTime'
  | 'bmoVideoGames'
  | 'bmoYeah'
  | 'lspGlob'
  | 'iceKingLaugh'
  | 'jakeYeah'
  | 'bubblegumScience'
  | 'marcelineRock';

// Real clips recorded from the show (myinstants rips of the actual broadcast),
// with a character-voice line as a fallback if a file is ever missing.
const CATCHPHRASES: Record<CatchphraseId, { file: string; text: string; voice: string }> = {
  finnMathematical: { file: '/sfx/finn-mathematical.mp3', text: 'Mathematical!', voice: CHAR_VOICE_IDS.finn },
  lemongrabUnacceptable: { file: '/sfx/lemongrab-unacceptable.mp3', text: 'Unacceptable!', voice: CHAR_VOICE_IDS.lemongrab },
  bmoTime: { file: '/sfx/bmo-time.mp3', text: "It's Beemo time!", voice: CHAR_VOICE_IDS.bmo },
  bmoVideoGames: { file: '/sfx/bmo-video-games.mp3', text: 'Who wants to play video games?', voice: CHAR_VOICE_IDS.bmo },
  bmoYeah: { file: '/sfx/bmo-yeah.mp3', text: 'Yeah!', voice: CHAR_VOICE_IDS.bmo },
  lspGlob: { file: '/sfx/lsp-oh-my-glob.mp3', text: 'Oh my glob!', voice: CHAR_VOICE_IDS.lsp },
  iceKingLaugh: { file: '/sfx/ice-king-laugh.mp3', text: 'Mwahaha!', voice: CHAR_VOICE_IDS['ice-king'] },
  jakeYeah: { file: '/sfx/jake-yeeeah.mp3', text: 'Yeeeah!', voice: CHAR_VOICE_IDS.jake },
  bubblegumScience: { file: '/sfx/bubblegum-science.mp3', text: 'For science!', voice: CHAR_VOICE_IDS.bubblegum },
  marcelineRock: { file: '/sfx/marceline-rock.mp3', text: "Let's rock!", voice: CHAR_VOICE_IDS.marceline },
};

/** Play a real show clip. Falls back to the character's cloned voice. */
export async function playCatchphrase(id: CatchphraseId, lang: VoiceLang = 'en'): Promise<void> {
  const phrase = CATCHPHRASES[id];
  setVoiceLoading(true);
  try {
    const res = await fetch(phrase.file, { method: 'HEAD' });
    if (res.ok) {
      await playUrl(phrase.file, () => setVoiceLoading(false));
      return;
    }
  } catch {
    /* fall through */
  } finally {
    setVoiceLoading(false);
  }
  await speakText(phrase.text, lang, phrase.voice);
}

let current: HTMLAudioElement | null = null;
let speechGeneration = 0;
const blobCache = new Map<string, string>();
const speechListeners = new Set<(speaking: boolean) => void>();
const voiceLoadingListeners = new Set<(loading: boolean) => void>();
let voiceLoading = false;

/** Lets buttons show a spinner while BMO is fetching/preparing audio. */
export function onVoiceLoadingChange(listener: (loading: boolean) => void): () => void {
  voiceLoadingListeners.add(listener);
  listener(voiceLoading);
  return () => voiceLoadingListeners.delete(listener);
}

function setVoiceLoading(loading: boolean) {
  if (voiceLoading === loading) return;
  voiceLoading = loading;
  voiceLoadingListeners.forEach((listener) => {
    try { listener(loading); } catch { /* listener error is not fatal */ }
  });
}

/** Lets the 3D face animate its mouth while BMO is talking. */
export function onSpeechChange(listener: (speaking: boolean) => void): () => void {
  speechListeners.add(listener);
  return () => speechListeners.delete(listener);
}

function notifySpeaking(speaking: boolean) {
  speechListeners.forEach((listener) => {
    try { listener(speaking); } catch { /* listener error is not fatal */ }
  });
}

function stopAudio() {
  if (current) {
    current.pause();
    current.src = '';
    current = null;
  }
  notifySpeaking(false);
}

export function stopVoice() {
  speechGeneration += 1;
  stopAudio();
  setVoiceLoading(false);
}

function playUrl(url: string, onStarted?: () => void): Promise<'ended' | 'stopped'> {
  return new Promise((resolve, reject) => {
    stopAudio();
    const audio = new Audio(url);
    current = audio;
    notifySpeaking(true);
    audio.onended = () => {
      if (current === audio) current = null;
      notifySpeaking(false);
      resolve('ended');
    };
    // stopAudio() clears src, which fires "emptied". Resolve instead of
    // leaving the caller waiting forever (this used to hang the speech loop).
    audio.onemptied = () => {
      if (current === audio) current = null;
      notifySpeaking(false);
      resolve('stopped');
    };
    audio.onerror = () => {
      if (current === audio) current = null;
      notifySpeaking(false);
      onStarted?.();
      reject(new Error('audio failed'));
    };
    audio.play().then(() => {
      onStarted?.();
    }).catch((error) => {
      notifySpeaking(false);
      onStarted?.();
      reject(error);
    });
  });
}

async function fishVoice(text: string, voiceId: string = FISH_VOICE_ID): Promise<string | null> {
  try {
    // Emotion tags give Fish Audio a livelier, less flat delivery. Displayed
    // chat text stays clean because the tag is only sent to TTS.
    const sum = text.split('').reduce((total, char) => total + char.charCodeAt(0), 0);
    const mood = /\b(unacceptable|oh no|no way)\b/i.test(text)
      ? '[angry]'
      : sum % 2 === 0 ? '[happy]' : '[soft tone]';
    const spoken = /\[[a-z ]+\]/i.test(text) ? text : `${mood} ${text}`;
    const storageKey = voiceStorageKey(spoken, voiceId);

    const stored = await readStoredVoice(storageKey);
    if (stored) return stored;

    const res = await fetch('/api/voice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: spoken, voiceId }),
    });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    if (!buf.byteLength) return null;
    void storeVoice(storageKey, buf);
    return URL.createObjectURL(new Blob([buf], { type: 'audio/mpeg' }));
  } catch {
    return null;
  }
}

// Generated speech is kept in Cache Storage, so the same line is instant even
// after a reload. The cache is trimmed so it cannot grow without limit.
const VOICE_CACHE = 'bmo-fish-voice-v1';
const VOICE_CACHE_LIMIT = 60;

function voiceStorageKey(text: string, voiceId: string): string {
  let a = 5381;
  let b = 52711;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = ((a << 5) + a + code) | 0;
    b = ((b << 5) + b + code * 31) | 0;
  }
  return `${voiceId}-${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}-${text.length}`;
}

function voiceCacheUrl(key: string): string {
  return new URL(`/__bmo-voice/${key}.mp3`, location.origin).href;
}

async function readStoredVoice(key: string): Promise<string | null> {
  if (typeof caches === 'undefined') return null;
  try {
    const cache = await caches.open(VOICE_CACHE);
    const hit = await cache.match(voiceCacheUrl(key));
    if (!hit) return null;
    return URL.createObjectURL(await hit.blob());
  } catch {
    return null;
  }
}

async function storeVoice(key: string, buffer: ArrayBuffer): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    const cache = await caches.open(VOICE_CACHE);
    await cache.put(
      voiceCacheUrl(key),
      new Response(buffer, { headers: { 'Content-Type': 'audio/mpeg' } }),
    );
    const keys = await cache.keys();
    for (let i = 0; i < keys.length - VOICE_CACHE_LIMIT; i += 1) {
      await cache.delete(keys[i]);
    }
  } catch {
    /* storage full or blocked - live playback still works */
  }
}

function hashText(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return `t${(h >>> 0).toString(36)}`;
}

/** Split long answers into TTS-safe sentences so PDF explanations are never cut off. */
function splitForSpeech(text: string, max = 450): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= max) return [clean];

  const pieces: string[] = [];
  let buffer = '';
  for (const sentence of clean.split(/(?<=[.!?؟])\s+/)) {
    if (buffer && `${buffer} ${sentence}`.length > max) {
      pieces.push(buffer);
      buffer = sentence;
    } else {
      buffer = `${buffer} ${sentence}`.trim();
    }
  }
  if (buffer) pieces.push(buffer);

  const chunks = pieces.flatMap((piece) =>
    piece.length > max ? (piece.match(new RegExp(`.{1,${max}}`, 'g')) ?? [piece]) : [piece],
  );

  // Long single replies start speaking after the first sentence instead of
  // waiting for the whole 400+ character clip to be synthesised.
  if (chunks.length === 1 && chunks[0].length > 220) {
    const match = chunks[0].match(/^(.{30,200}?[.!?؟])\s+([\s\S]+)$/);
    if (match) return [match[1], match[2]];
  }
  return chunks;
}

const BLOB_CACHE_LIMIT = 40;

function rememberBlob(key: string, url: string) {
  blobCache.delete(key);
  blobCache.set(key, url);
  while (blobCache.size > BLOB_CACHE_LIMIT) {
    const oldestKey = blobCache.keys().next().value as string | undefined;
    if (!oldestKey) break;
    const oldestUrl = blobCache.get(oldestKey);
    // Never revoke the clip that is playing right now.
    if (oldestUrl && current?.src === oldestUrl) break;
    blobCache.delete(oldestKey);
    if (oldestUrl) URL.revokeObjectURL(oldestUrl);
  }
}

async function chunkUrl(clean: string, lang: VoiceLang, voiceId: string): Promise<string | null> {
  const key = `${voiceId}:${lang}:${hashText(clean)}`;
  const cached = blobCache.get(key);
  if (cached) return cached;
  const url = await fishVoice(clean, voiceId);
  if (url) rememberBlob(key, url);
  return url;
}

/** Speak any text with the Beemo voice (or a friend's voice) - silent if unavailable. */
export async function speakText(text: string, lang: VoiceLang, voiceId: string = FISH_VOICE_ID): Promise<void> {
  const chunks = splitForSpeech(text);
  if (!chunks.length) return;
  const generation = ++speechGeneration;
  setVoiceLoading(true);
  try {
    // Fetch chunk 2 while chunk 1 is already playing: long answers start sooner.
    let pending = chunkUrl(chunks[0], lang, voiceId);
    for (let i = 0; i < chunks.length; i += 1) {
      const url = await pending;
      pending = i + 1 < chunks.length
        ? chunkUrl(chunks[i + 1], lang, voiceId)
        : Promise.resolve(null);
      if (generation !== speechGeneration) return;
      if (!url) return; // Beemo only - never a fallback voice
      let status: 'ended' | 'stopped' = 'ended';
      try {
        status = await playUrl(url, () => setVoiceLoading(false));
      } catch {
        blobCache.forEach((value, key) => {
          if (value === url) blobCache.delete(key);
        });
        return;
      }
      if (status === 'stopped' || generation !== speechGeneration) return;
    }
  } finally {
    setVoiceLoading(false);
  }
}

/**
 * Narrate an episode. Uses the pre-generated studio file from
 * /voice/episode/ when it exists (instant), otherwise generates live.
 */
export async function speakEpisode(
  ep: Pick<WikiEpisode, 'season' | 'title' | 'episode' | 'airDate' | 'summary'>,
  lang: VoiceLang,
): Promise<void> {
  const { getEpisodeAudio } = await import('./wiki-episode-audio');
  const file = getEpisodeAudio(ep);
  if (file) {
    setVoiceLoading(true);
    try {
      await playUrl(file, () => setVoiceLoading(false));
      return;
    } catch {
      /* fall through to live voice */
    } finally {
      setVoiceLoading(false);
    }
  }
  const title = ep.title || 'Untitled episode';
  const spoken = `${title}. Season ${ep.season}, episode ${ep.episode ?? 'unknown'}. Aired ${ep.airDate || 'unknown date'}. ${ep.summary || ''}`;
  await speakText(spoken, lang);
}

/**
 * Speak a fixed Beemo line. Randomly picks between two recorded takes so
 * Beemo never sounds like a recording, then studio file, then live voice.
 */
export async function speakLine(id: VoiceLineId, lang: VoiceLang): Promise<void> {
  const files =
    Math.random() < 0.5
      ? [`/voice/${id}-${lang}-b.mp3`, `/voice/${id}-${lang}.mp3`]
      : [`/voice/${id}-${lang}.mp3`, `/voice/${id}-${lang}-b.mp3`];
  setVoiceLoading(true);
  try {
    for (const url of files) {
      try {
        const res = await fetch(url, { method: 'HEAD' });
        if (res.ok) {
          await playUrl(url, () => setVoiceLoading(false));
          return;
        }
      } catch {
        /* try next */
      }
    }
    await speakText(VOICE_LINES[id][lang], lang);
  } finally {
    setVoiceLoading(false);
  }
}

// The landing page TALK button plays ONLY real BMO audio cut from the
// original series. Nothing here is AI-generated and nothing calls /api/voice.
// First click is the real welcome clip; each later click rotates the others.
import bmoWelcomeClip from '@assets/bmo (mp3cut.net)_1757268027014.mp3';

const LANDING_TALK_CLIPS = [
  bmoWelcomeClip,                // real BMO welcome/greeting from the show
  '/sfx/bmo-video-games.mp3',    // real BMO: "Who wants to play video games?"
  '/sfx/bmo-time.mp3',           // real BMO time line from the show
];
let landingTalkIndex = 0;

export async function speakLandingTalk(): Promise<void> {
  let firstVisit = false;
  try {
    firstVisit = !localStorage.getItem('bmo-talk-seen');
  } catch {
    firstVisit = false;
  }

  const index = firstVisit
    ? 0
    : (landingTalkIndex + 1) % LANDING_TALK_CLIPS.length;
  landingTalkIndex = index;
  const url = LANDING_TALK_CLIPS[index];

  setVoiceLoading(true);
  try {
    await playUrl(url, () => setVoiceLoading(false));
  } catch {
    /* real clip unavailable - stay silent, never generate a substitute */
  } finally {
    setVoiceLoading(false);
    try { localStorage.setItem('bmo-talk-seen', '1'); } catch { /* private mode */ }
  }
}

// Real character catchphrase clips (pre-recorded series/game assets).
// This is intentionally NOT AI TTS and NOT BMO's chat voice.
export const REAL_CHAR_VOICE: Record<string, string> = {
  finn: '/sfx/finn-mathematical.mp3',
  jake: '/sfx/jake-yeeeah.mp3',
  bubblegum: '/sfx/bubblegum-science.mp3',
  marceline: '/sfx/marceline-rock.mp3',
  bmo: '/sfx/bmo-yeah.mp3',
  'ice-king': '/sfx/ice-king-laugh.mp3',
  lsp: '/sfx/lsp-oh-my-glob.mp3',
  'flame-princess': '/licensed/blind-finned/sounds/flameprincess/FlamePrincessCryAndFlames.ogg',
  rainicorn: '',
  lemongrab: '/sfx/lemongrab-unacceptable.mp3',
};

/** Play a real pre-recorded character voice clip (no AI, no BMO TTS). */
export async function playCharacterRealVoice(slug: string): Promise<void> {
  const url = REAL_CHAR_VOICE[slug];
  if (!url) return;
  stopVoice();
  setVoiceLoading(true);
  try {
    await playUrl(url, () => setVoiceLoading(false));
  } catch {
    /* ignore playback errors (autoplay/gesture restrictions) */
  } finally {
    setVoiceLoading(false);
  }
}
