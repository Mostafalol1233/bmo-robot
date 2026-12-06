// One-off studio-voice generator (Fish Audio, BMO voice).
//
//   Windows PowerShell:
//     $env:FISH_API_KEY = "paste-your-key-here"   # never commit this
//     $env:FISH_VOICE_ID = "94b4570683534e37993fdffbd47d084b"  # optional, this is the default
//     node scripts/gen-voices.mjs
//
// Writes client/public/voice/<line>-<lang>.mp3 which the site plays first.
// The key is read from the environment only and is never written anywhere.
import { writeFile, mkdir, stat } from 'node:fs/promises';
import dotenv from 'dotenv';

dotenv.config({ path: new URL('../.env', import.meta.url) });

async function exists(name) {
  try {
    await stat(new URL(`../client/public/voice/${name}.mp3`, import.meta.url));
    return true;
  } catch {
    return false;
  }
}

const KEY = process.env.FISH_API_KEY;
if (!KEY) {
  console.error('Missing FISH_API_KEY env var. Set it first, e.g.:');
  console.error('  $env:FISH_API_KEY = "your-key"');
  process.exit(1);
}
const VOICE_ID = process.env.FISH_VOICE_ID || '94b4570683534e37993fdffbd47d084b';
const OUT = new URL('../client/public/voice/', import.meta.url);

const LINES = {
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

const VARIANTS = {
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

const STORY = {
  en: 'Hello guys! Welcome to my own site! I am Beemo! Do you want to know the story of this adventure? Long ago, in the magical Land of Ooo, a brave boy named Finn was all alone. He had no family. But then he met Jake, his stretchy dog brother who can stretch and stretch. Jake helps Finn every day, and I help too. I am Beemo, their little console. I beep boop and play games while they fight monsters. Then we met Princess Bubblegum, ruler of Candy Kingdom, so smart. And Marceline, who eats the color red and plays bass. But not everyone is friendly. The Ice King steals princesses. He is really lonely Simon. And Lemongrab shouts Unacceptable. But Lumpy Space Princess says Oh my glob. And Flame Princess is fire, and Lady Rainicorn speaks only Korean but Jake understands. All of them are my friends. And now this site is our new tree fort. Welcome home, friend!',
  ar: 'أهلاً يا جماعة! أهلاً بيكم في موقعي! أنا بيمو! عايزين تعرفوا حكاية المغامرة دي؟ من زمان، في أرض أوو السحرية، ولد شجاع اسمه فين كان وحيد. مكنش عنده عيلة. بس بعدين قابل جيك، أخوه الكلب المطاطي اللي بيتمدد ويتمدد. جيك بيساعد فين كل يوم، وأنا كمان بساعد. أنا بيمو، الجهاز الصغير بتاعهم. بعمل بيب بوب وبلعب ألعاب وهم بيحاربوا الوحوش. وبعدين قابلنا الأميرة باببلغم، حاكمة مملكة الحلوى الذكية أوي. ومارسيلين اللي بتاكل اللون الأحمر وبتعزف باس. بس مش كل الناس طيبين. ملك الثلج بيخطف الأميرات. هو في الحقيقة سايمون الوحيد. وليمونجراب بيصرخ غير مقبول. بس أميرة الفضاء المتكتل بتقول أوه ماي غلوب. وأميرة النار من نار، والسيدة رينيكورن بتتكلم كوري بس وجيك بيفهمها. كلهم صحابي. والموقع ده بقى بيت الشجرة الجديد بتاعنا. أهلاً بيك في بيتك يا صديقي!',
};

const CHARS = {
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

// Verified public models (GET https://api.fish.audio/model/<id>).
const CHAR_VOICE_IDS = {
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
};

async function gen(text, voiceId = VOICE_ID) {
  const res = await fetch('https://api.fish.audio/v1/tts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${KEY}`,
      'Content-Type': 'application/json',
      model: 's2.1-pro-free',
    },
    body: JSON.stringify({
      text,
      reference_id: voiceId,
      format: 'mp3',
      mp3_bitrate: 128,
      latency: 'normal',
      temperature: 0.75,
      top_p: 0.75,
      prosody: { speed: 1.12 },
    }),
  });
  if (!res.ok) throw new Error(`Fish Audio HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

await mkdir(OUT, { recursive: true });
// ONLY=char-jake-en,char-bubblegum-en limits a run to those clip names.
const ONLY = (process.env.ONLY || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
async function one(name, text, voiceId = VOICE_ID, force = false) {
  if (ONLY.length && !ONLY.includes(name)) return;
  if (!force && (await exists(name))) {
    console.log(`${name} ... exists, skip`);
    return;
  }
  process.stdout.write(`${name} ... `);
  const buf = await gen(text, voiceId);
  await writeFile(new URL(`${name}.mp3`, OUT), buf);
  console.log(`${(buf.length / 1024).toFixed(0)}kb`);
  await new Promise((r) => setTimeout(r, 800)); // be gentle with the free API
}
for (const [id, langs] of Object.entries(LINES)) {
  for (const [lang, text] of Object.entries(langs)) {
    await one(`${id}-${lang}`, text);
  }
}
// Character intros always get their own voice for English; Arabic keeps the
// bilingual BMO voice. Force overwrite so old BMO-voiced intros are replaced.
for (const [slug, langs] of Object.entries(CHARS)) {
  for (const [lang, text] of Object.entries(langs)) {
    const voice = lang === 'en' ? CHAR_VOICE_IDS[slug] : VOICE_ID;
    await one(`char-${slug}-${lang}`, text, voice, true);
  }
}
for (const [id, langs] of Object.entries(VARIANTS)) {
  for (const [lang, text] of Object.entries(langs)) {
    await one(`${id}-${lang}-b`, text);
  }
}
for (const [lang, text] of Object.entries(STORY)) {
  await one(`story-${lang}`, text);
}
console.log('done -> client/public/voice/');
