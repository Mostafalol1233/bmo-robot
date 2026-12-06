// Premium Adventure Time games scraped via Firecrawl (max) from
// https://www.numuki.com/games/adventure-time/ and https://cartoongames.io/category/adventure-time
// Filtered: only main Adventure Time titles (no Cartoon Network toon cameos)
export interface WikiCharacter {
  title: string;
  extract: string;
  sourceUrl: string;
  main: string;
  gallery: string[];
}

export interface PremiumGame {
  id: string;
  title: string;
  thumb: string;
  url: string;
  source: 'numuki' | 'cartoongames';
}

export type SupportedLanguage = 'en' | 'es' | 'fr' | 'de' | 'ja' | 'ar';

export interface FsStrings {
  // Desktop
  'desktop.ready': string;
  'desktop.selectFolder': string;
  'desktop.openWindow': string;
  'desktop.portfolio': string;
  'desktop.trash': string;
  'desktop.items': string;
  'desktop.oneItem': string;
  'desktop.menu': string;
  'desktop.back': string;
  'desktop.forwardNA': string;
  'desktop.up': string;
  'desktop.closeExplorer': string;
  'desktop.backLabel': string;

  // Folders
  'folder.communities': string;
  'folder.communities.desc': string;
  'folder.videos': string;
  'folder.videos.desc': string;
  'folder.games': string;
  'folder.games.desc': string;
  'folder.images': string;
  'folder.images.desc': string;
  'folder.contact': string;
  'folder.contact.desc': string;
  'folder.tools': string;
  'folder.tools.desc': string;
  'folder.search': string;
  'folder.search.desc': string;
  'folder.library': string;
  'folder.library.desc': string;
  'folder.information': string;
  'folder.information.desc': string;
  'folder.chat': string;
  'folder.chat.desc': string;
  'folder.music': string;
  'folder.music.desc': string;

  // Search
  'search.title': string;
  'search.subtitle': string;
  'search.placeholder': string;
  'search.button': string;
  'search.hint': string;
  'search.results': string;
  'search.noResults': string;
  'search.bmo': string;
  'search.inVideos': string;
  'search.inPictures': string;
  'search.inGames': string;
  'search.inFolders': string;

  // Library
  'library.title': string;
  'library.subtitle': string;
  'library.placeholder': string;
  'library.button': string;
  'library.browse': string;
  'library.empty': string;
  'library.bmo': string;
  'library.localTitle': string;
  'library.localSub': string;

  // Videos
  'videos.title': string;
  'videos.duration': string;
  'videos.play': string;
  'videos.playButton': string;
  'videos.channel': string;
  'videos.onDevice': string;
  'videos.localTitle': string;
  'videos.localSub': string;

  // Images
  'images.title': string;
  'images.subtitle': string;
  'character.files': string;
  'character.back': string;
  'character.empty': string;
  'character.gallery': string;
  'character.available': string;
  'character.listen': string;
  'character.stop': string;
  'character.tapFact': string;
  'story.title': string;
  'story.sub': string;
  'story.play': string;
  'story.heading': string;
  'info.mathematical': string;
  'info.algebraic': string;
  'info.loading': string;
  'info.scrollHint': string;
  'info.epicFooter': string;
  'character.species': string;
  'character.home': string;
  'character.ability': string;
  'character.facts': string;

  // Chat
  'chat.title': string;
  'chat.placeholder': string;
  'chat.send': string;
  'chat.you': string;
  'chat.bmo': string;

  // Communities
  'communities.title': string;
  'contact.title': string;
  'tools.title': string;

  // Games
  'games.title': string;
  'games.select': string;
  'games.choose': string;
  'games.press': string;
  'games.memory': string;
  'games.memorySub': string;

  'memory.title': string;
  'memory.sub': string;
  'memory.moves': string;
  'memory.win': string;
  'memory.again': string;

  'quiz.title': string;
  'quiz.subtitle': string;
  'quiz.start': string;
  'quiz.who': string;
  'quiz.question': string;
  'quiz.of': string;
  'quiz.score': string;
  'quiz.streak': string;
  'quiz.result': string;
  'quiz.again': string;
  'quiz.menu': string;
  'quiz.back': string;
  'quiz.rankHigh': string;
  'quiz.rankMid': string;
  'quiz.rankLow': string;

  'snake.title': string;
  'snake.score': string;
  'snake.best': string;
  'snake.level': string;
  'snake.back': string;
  'snake.welcome': string;
  'snake.help': string;
  'snake.how': string;
  'snake.start': string;
  'snake.over': string;
  'snake.final': string;
  'snake.newbest': string;
  'snake.again': string;
  'snake.menu': string;
  'snake.paused': string;
  'snake.pausedSub': string;

  'music.title': string;
  'music.subtitle': string;
  'music.empty': string;
  'music.emptySub': string;
  'music.playlist': string;
  'music.play': string;
  'music.pause': string;
  'music.next': string;
  'music.prev': string;
  'music.volume': string;
  'music.playFirst': string;
  'music.channel': string;
  'music.onDevice': string;
  'music.playButton': string;
  'music.duration': string;
  'music.localTitle': string;
  'music.localSub': string;

  'ttt.title': string;
  'ttt.mode': string;
  'ttt.twoPlayers': string;
  'ttt.vsBot': string;
  'ttt.difficulty': string;
  'ttt.easy': string;
  'ttt.medium': string;
  'ttt.hard': string;
  'ttt.start': string;
  'ttt.ties': string;
  'ttt.turn': string;
  'ttt.wins': string;
  'ttt.tie': string;
  'ttt.reset': string;
  'ttt.resetScore': string;
  'ttt.menu': string;
  'ttt.match': string;
  'ttt.champion': string;

  'maze.title': string;
  'maze.subtitle': string;
  'maze.hint': string;
  'maze.back': string;
  'maze.levels': string;
  'maze.level': string;
  'maze.completed': string;
  'maze.progress': string;
  'maze.levelsDone': string;
  'maze.allDone': string;
  'maze.complete': string;
  'maze.time': string;
  'maze.finalTime': string;
  'maze.next': string;
  'maze.restart': string;
  'maze.congrats': string;
  'maze.all10': string;
  'maze.controls': string;
  'maze.moveKeys': string;
  'maze.moveStick': string;
  'maze.reach': string;
  'maze.speed': string;
}

export const FS_EN: FsStrings = {
  // Desktop
  'desktop.ready': 'BMO DESKTOP · READY',
  'desktop.selectFolder': 'SELECT A FOLDER',
  'desktop.openWindow': 'OPEN WINDOW',
  'desktop.portfolio': 'PORTFOLIO DESKTOP',
  'desktop.trash': 'TRASH',
  'desktop.items': 'items',
  'desktop.oneItem': '1 item',
  'desktop.menu': 'Menu',
  'desktop.back': 'Back',
  'desktop.forwardNA': 'Forward (not available)',
  'desktop.up': 'Up',
  'desktop.closeExplorer': 'Close File Explorer and return to 3D BMO',
  'desktop.backLabel': 'EXIT',

  // Folder names
  'folder.communities': 'Communities',
  'folder.communities.desc': 'Social and community links',
  'folder.videos': 'Videos',
  'folder.videos.desc': 'Project videos and tutorials',
  'folder.games': 'Games',
  'folder.games.desc': 'Adventure Time games',
  'folder.images': 'Pictures',
  'folder.images.desc': 'Adventure Time character pictures',
  'folder.contact': 'Contact',
  'folder.contact.desc': 'Get in touch',
  'folder.tools': 'My Tools',
  'folder.tools.desc': 'Development tools and resources',
  'folder.search': 'Search',
  'folder.search.desc': 'Search everything inside BMO',
  'folder.library': 'Video Library',
  'folder.library.desc': 'Watch BMO videos',
  'folder.information': 'Information',
  'folder.information.desc': 'Learn about Adventure Time characters',
  'folder.chat': 'Smart Chat',
  'folder.chat.desc': 'Talk with smart BMO',
  'folder.music': 'Music',
  'folder.music.desc': 'BMO\'s favorite tunes',

  // Search
  'search.title': 'BMO Search',
  'search.subtitle': 'Mathematical! Let BMO find things inside this system!',
  'search.placeholder': 'What are you looking for, friend?',
  'search.button': 'Search',
  'search.hint': 'Popular right now:',
  'search.results': 'Results',
  'search.noResults': 'BMO found nothing with that name. Try another word!',
  'search.bmo': 'BMO says: "Everything you need lives right here inside me!"',
  'search.inVideos': 'Videos',
  'search.inPictures': 'Pictures',
  'search.inGames': 'Games',
  'search.inFolders': 'Folders',

  // Library
  'library.title': 'BMO Video Library',
  'library.subtitle': 'Time to watch some mathematical videos!',
  'library.placeholder': 'Search videos by name...',
  'library.button': 'Find',
  'library.browse': 'All videos on this device',
  'library.empty': 'No video matches that name.',
  'library.bmo': 'BMO says: "Let us watch something great together!"',
  'library.localTitle': 'Videos play right here',
  'library.localSub': 'Saved on this site · fast and reliable',

  // Videos
  'videos.title': 'Videos',
  'videos.duration': 'Length',
  'videos.play': 'Play video',
  'videos.playButton': 'Play',
  'videos.localTitle': 'Adventure Time clips',
  'videos.localSub': 'Streamed from YouTube inside BMO · no external tab needed',

  // Images
  'images.title': 'Character Gallery',
  'images.subtitle': 'Adventure Time characters from your pictures',
  'character.files': 'Files',
  'character.back': 'Back to gallery',
  'character.empty': 'No pictures found',
  'character.gallery': 'Gallery',
  'character.available': 'pictures available from the Adventure Time collection',
  'character.listen': 'Listen',
  'character.stop': 'Stop',
  'character.tapFact': 'Tap any line to hear BMO say it',
  'story.title': 'Adventure Time Information Archive',
  'story.sub': 'Mathematical! Learn about all the amazing characters from the Land of Ooo!',
  'info.mathematical': 'Mathematical!',
  'info.algebraic': 'Algebraic!',
  'info.loading': 'Loading...',
  'info.scrollHint': 'Scroll down to see more information!',
  'info.epicFooter': 'BMO says: "Mathematical! This hero is totally algebraic!"',

  // Character
  'character.species': 'Species',
  'character.home': 'Home',
  'character.ability': 'Power',
  'character.facts': 'BMO files',

  // Chat
  'chat.title': 'AI Talk with BMO',
  'chat.placeholder': 'Ask BMO anything...',
  'chat.send': 'Send',
  'chat.you': 'You:',
  'chat.bmo': 'BMO:',

  // Communities
  'communities.title': 'Communities & Social',
  'contact.title': 'Contact Information',
  'tools.title': 'Development Toolkit',

  // Games
  'games.title': 'ADVENTURE ARCADE',
  'games.select': 'SELECT GAME',
  'games.choose': 'CHOOSE YOUR ADVENTURE',
  'games.press': 'PRESS [SELECT] TO CONTINUE',

  'memory.title': 'MEMORY MATCH',
  'memory.sub': 'Find the matching pairs!',
  'memory.moves': 'Moves',
  'memory.win': 'Mathematical! You found them all',
  'memory.again': 'Play again',

  'quiz.title': 'BMO Character Quiz',
  'quiz.subtitle': 'Who is this character? BMO will test you!',
  'quiz.start': 'Start game',
  'quiz.who': 'Who is this?',
  'quiz.question': 'Question',
  'quiz.of': 'of',
  'quiz.score': 'Score',
  'quiz.streak': 'Streak',
  'quiz.result': 'Game over!',
  'quiz.again': 'Play again',
  'quiz.menu': 'Main menu',
  'quiz.back': 'Back',
  'quiz.rankHigh': 'Amazing! You really know Adventure Time!',
  'quiz.rankMid': 'Not bad! Watch more Adventure Time!',
  'quiz.rankLow': 'You need to watch more Adventure Time!',

  'snake.title': 'Adventure Time Snake',
  'snake.score': 'Score',
  'snake.best': 'Best',
  'snake.level': 'Level',
  'snake.back': 'Back to Games',
  'snake.welcome': 'Welcome to Candy Kingdom Snake!',
  'snake.help': 'Help Finn collect candy while avoiding the walls and himself!',
  'snake.how': 'How to Play:',
  'snake.start': 'Start Adventure!',
  'snake.over': 'Game Over!',
  'snake.final': 'Final Score',
  'snake.newbest': 'NEW BEST SCORE!',
  'snake.again': 'Play Again',
  'snake.menu': 'Main Menu',
  'snake.paused': 'Game Paused',
  'snake.pausedSub': 'Press Space or tap Pause to continue',

  'music.title': 'BMO Music Player',
  'music.subtitle': "Beemo's favorite tunes - all in one place!",
  'music.empty': 'No song selected',
  'music.emptySub': 'Pick a song from the playlist to start listening!',
  'music.playlist': 'Playlist',
  'music.play': 'Play',
  'music.pause': 'Pause',
  'music.next': 'Next',
  'music.prev': 'Previous',
  'music.volume': 'Volume',
  'music.playFirst': 'Play First Song',
  'music.channel': 'BMO Channel',
  'music.onDevice': 'On this device',
  'music.playButton': 'Play',
  'music.duration': 'Length',
  'music.localTitle': 'Videos play right here',
  'music.localSub': 'Saved on this site · fast and reliable',

  'ttt.title': 'Tic Tac Toe',
  'ttt.mode': 'Game Mode',
  'ttt.twoPlayers': '2 Players',
  'ttt.vsBot': 'VS Bot',
  'ttt.difficulty': 'Difficulty',
  'ttt.easy': 'Easy',
  'ttt.medium': 'Medium',
  'ttt.hard': 'Hard',
  'ttt.start': 'Start Game',
  'ttt.ties': 'Ties',
  'ttt.turn': 'Turn',
  'ttt.wins': 'Wins!',
  'ttt.tie': "It's a Tie!",
  'ttt.reset': 'Reset Game',
  'ttt.resetScore': 'Reset Score',
  'ttt.menu': 'Menu',
  'ttt.match': 'Match: first to',
  'ttt.champion': 'Match Champion!',

  'maze.title': 'Maze Adventure',
  'maze.subtitle': 'Help Finn navigate through 10 challenging mazes!',
  'maze.hint': 'Use arrow keys or WASD on desktop, joystick on mobile',
  'maze.back': 'Back',
  'maze.levels': 'Levels',
  'maze.level': 'Level',
  'maze.completed': 'Completed',
  'maze.progress': 'Progress',
  'maze.levelsDone': 'levels completed',
  'maze.allDone': 'All levels completed!',
  'maze.complete': 'Complete!',
  'maze.time': 'Time',
  'maze.finalTime': 'Final Time',
  'maze.next': 'Next Level',
  'maze.restart': 'Restart',
  'maze.congrats': 'Congratulations!',
  'maze.all10': 'You completed all 10 levels!',
  'maze.controls': 'Controls',
  'maze.moveKeys': 'Arrow Keys / WASD to move',
  'maze.moveStick': 'Use joystick to move',
  'maze.reach': 'Reach the target to complete!',
  'maze.speed': 'Enemies get faster every level!',

  // Added for the full BMO desktop
  'videos.channel': 'Channel',
  'videos.onDevice': 'Open on this device',
  'story.play': 'Play the story',
  'story.heading': 'How our adventure began',
  'games.memory': 'Memory',
  'games.memorySub': 'Match the pairs, friend!',
};

export const FS_AR: Partial<FsStrings> = {
  'desktop.ready': 'سطح مكتب BMO · جاهز',
  'desktop.selectFolder': 'اختر مجلداً',
  'desktop.openWindow': 'نافذة مفتوحة',
  'desktop.portfolio': 'سطح مكتب الأعمال',
  'desktop.trash': 'سلة',
  'desktop.items': 'عناصر',
  'desktop.oneItem': 'عنصر واحد',
  'desktop.menu': 'القائمة',
  'desktop.back': 'رجوع',
  'desktop.forwardNA': 'التقدم غير متاح',
  'desktop.up': 'أعلى',
  'desktop.closeExplorer': 'إغلاق مستكشف الملفات والعودة إلى BMO ثلاثي الأبعاد',
  'desktop.backLabel': 'خروج',

  'folder.communities': 'المجتمعات',
  'folder.communities.desc': 'روابط التواصل الاجتماعي والمجتمعات',
  'folder.videos': 'فيديوهات',
  'folder.videos.desc': 'فيديوهات المشروع والدروس التعليمية',
  'folder.games': 'ألعاب',
  'folder.games.desc': 'ألعاب مغامرات وقت المرح',
  'folder.images': 'صور',
  'folder.images.desc': 'صور شخصيات مغامرات وقت المرح',
  'folder.contact': 'تواصل',
  'folder.contact.desc': 'تواصل معنا',
  'folder.tools': 'أدواتي',
  'folder.tools.desc': 'أدوات التطوير والموارد',
  'folder.search': 'بحث',
  'folder.search.desc': 'ابحث في كل شيء داخل BMO',
  'folder.library': 'مكتبة الفيديو',
  'folder.library.desc': 'شاهد فيديوهات BMO',
  'folder.information': 'المعلومات',
  'folder.information.desc': 'تعرف على شخصيات مغامرات وقت المرح',
  'folder.chat': 'حديث ذكي',
  'folder.chat.desc': 'تحدث مع BMO الذكي',
  'folder.music': 'الموسيقى',
  'folder.music.desc': 'أغاني بيمو المفضلة',

  'search.title': 'بحث BMO',
  'search.subtitle': 'رياضي! دع BMO يجد لك الأشياء داخل هذا النظام!',
  'search.placeholder': 'عن ماذا تبحث يا صديقي؟',
  'search.button': 'ابحث',
  'search.hint': 'شائع الآن:',
  'search.results': 'النتائج',
  'search.noResults': 'لم يجد BMO شيئاً بهذا الاسم. جرب كلمة أخرى!',
  'search.bmo': 'BMO يقول: "كل ما تحتاجه موجود هنا بداخلي!"',
  'search.inVideos': 'فيديوهات',
  'search.inPictures': 'صور',
  'search.inGames': 'ألعاب',
  'search.inFolders': 'مجلدات',

  'library.title': 'مكتبة فيديو BMO',
  'library.subtitle': 'حان وقت مشاهدة فيديوهات رياضية!',
  'library.placeholder': 'ابحث عن فيديو بالاسم...',
  'library.button': 'جد',
  'library.browse': 'كل الفيديوهات على هذا الجهاز',
  'library.empty': 'لا يوجد فيديو بهذا الاسم.',
  'library.bmo': 'BMO يقول: "هيا نشاهد شيئاً رائعاً معاً!"',
  'library.localTitle': 'الفيديوهات تُشغَّل هنا مباشرة',
  'library.localSub': 'محفوظة على الموقع · تشغيل سريع وموثوق',

  'videos.title': 'فيديوهات',
  'videos.duration': 'المدة',
  'videos.play': 'تشغيل الفيديو',
  'videos.playButton': 'تشغيل',
  'videos.channel': 'قناة BMO',
  'videos.onDevice': 'على هذا الجهاز',
  'videos.localTitle': 'مقاطع وقت المغامرة',
  'videos.localSub': 'تُعرض من يوتيوب داخل BMO · بدون فتح نافذة خارجية',

  'images.title': 'معرض الشخصيات',
  'images.subtitle': 'شخصيات مغامرات وقت المرح من صورك',
  'character.files': 'ملفات',
  'character.back': 'عودة للمعرض',
  'character.empty': 'لم يتم العثور على صور',
  'character.gallery': 'معرض',
  'character.available': 'صورة متاحة من مجموعة مغامرات وقت المرح',
  'character.listen': 'استمع',
  'character.stop': 'قف',
  'character.tapFact': 'دوس على أي سطر عشان تسمع BMO بيقوله',
  'story.title': 'حكاية وقت المغامرة',
  'story.sub': 'BMO بيحكيها بنفسه - دوس عشان تسمع',
  'story.play': 'اسمع الحكاية',
  'story.heading': 'إزاي بدأت مغامرتنا',
  'character.species': 'النوع',
  'character.home': 'السكن',
  'character.ability': 'القوة',
  'character.facts': 'ملفات BMO',

  'chat.title': 'تحدث مع BMO الذكي',
  'chat.placeholder': 'اسأل BMO عن أي شيء...',
  'chat.send': 'إرسال',
  'chat.you': 'أنت:',
  'chat.bmo': 'BMO:',

  'communities.title': 'المجتمعات والتواصل',
  'contact.title': 'معلومات التواصل',
  'tools.title': 'عدة التطوير',

  'games.title': 'صالة المغامرات',
  'games.select': 'اختر لعبة',
  'games.choose': 'اختر مغامرتك',
  'games.press': 'اضغط [اختيار] للمتابعة',
  'games.memory': 'لعبة الذاكرة',
  'games.memorySub': 'جد الأزواج المتشابهة',

  'memory.title': 'لعبة الذاكرة',
  'memory.sub': 'جد الأزواج المتشابهة!',
  'memory.moves': 'محاولات',
  'memory.win': 'رياضي! وجدتها كلها',
  'memory.again': 'العب مجدداً',

  'quiz.title': 'اختبار شخصيات BMO',
  'quiz.subtitle': 'من هذه الشخصية؟ BMO سيختبرك!',
  'quiz.start': 'ابدأ اللعبة',
  'quiz.who': 'من هذا؟',
  'quiz.question': 'السؤال',
  'quiz.of': 'من',
  'quiz.score': 'النقاط',
  'quiz.streak': 'سلسلة',
  'quiz.result': 'انتهت اللعبة!',
  'quiz.again': 'العب تاني',
  'quiz.menu': 'القائمة الرئيسية',
  'quiz.back': 'رجوع',
  'quiz.rankHigh': 'ممتاز! انت عارف مغامرات وقت المرح كويس!',
  'quiz.rankMid': 'مش وحش! تحتاج تتفرج أكتر!',
  'quiz.rankLow': 'تحتاج تتفرج على مغامرات وقت المرح أكتر!',

  'snake.title': 'ثعبان وقت المغامرة',
  'snake.score': 'النقاط',
  'snake.best': 'الأفضل',
  'snake.level': 'المستوى',
  'snake.back': 'عودة للألعاب',
  'snake.welcome': 'أهلاً بك في ثعبان مملكة الحلوى!',
  'snake.help': 'ساعد فين يجمع الحلوى ويتجنب الحيطان ونفسه!',
  'snake.how': 'طريقة اللعب:',
  'snake.start': 'ابدأ المغامرة!',
  'snake.over': 'انتهت اللعبة!',
  'snake.final': 'النتيجة النهائية',
  'snake.newbest': 'رقم قياسي جديد!',
  'snake.again': 'العب مجدداً',
  'snake.menu': 'القائمة الرئيسية',
  'snake.paused': 'اللعبة متوقفة',
  'snake.pausedSub': 'اضغط مسافة أو زر الإيقاف للمتابعة',

  'music.title': 'موسيقى بيمو',
  'music.subtitle': 'أغاني بيمو المفضلة - كلها في مكان واحد!',
  'music.empty': 'لم يتم اختيار أغنية',
  'music.emptySub': 'اختر أغنية من القائمة للبدء!',
  'music.playlist': 'قائمة التشغيل',
  'music.play': 'تشغيل',
  'music.pause': 'إيقاف',
  'music.next': 'التالي',
  'music.prev': 'السابق',
  'music.volume': 'الصوت',
  'music.playFirst': 'ابدأ اللعبة',
  'music.channel': 'قناة BMO',
  'music.onDevice': 'على هذا الجهاز',
  'music.playButton': 'تشغيل',
  'music.duration': 'المدة',
  'music.localTitle': 'الفيديوهات تُشغَّل هنا مباشرة',
  'music.localSub': 'محفوظة على الموقع · تشغيل سريع وموثوق',

  'ttt.title': 'لعبة إكس أو',
  'ttt.mode': 'وضع اللعب',
  'ttt.twoPlayers': 'لاعبان',
  'ttt.vsBot': 'ضد الكمبيوتر',
  'ttt.difficulty': 'الصعوبة',
  'ttt.easy': 'سهلة',
  'ttt.medium': 'متوسطة',
  'ttt.hard': 'صعبة',
  'ttt.start': 'ابدأ اللعب',
  'ttt.ties': 'تعادل',
  'ttt.turn': 'الدور',
  'ttt.wins': 'يفوز!',
  'ttt.tie': 'تعادل!',
  'ttt.reset': 'لعبة جديدة',
  'ttt.resetScore': 'تصفير النقاط',
  'ttt.menu': 'القائمة',
  'ttt.match': 'المباراة: أول من يصل',
  'ttt.champion': 'بطل المباراة!',

  'maze.title': 'مغامرة المتاهة',
  'maze.subtitle': 'ساعد فين يعدي 10 متاهات صعبة!',
  'maze.hint': 'استخدم الأسهم أو WASD على الكمبيوتر، والعصا على الموبايل',
  'maze.back': 'رجوع',
  'maze.levels': 'المستويات',
  'maze.level': 'المستوى',
  'maze.completed': 'مكتمل',
  'maze.progress': 'التقدم',
  'maze.levelsDone': 'مستويات مكتملة',
  'maze.allDone': 'خلصت كل المستويات!',
  'maze.complete': 'مكتمل!',
  'maze.time': 'الوقت',
  'maze.finalTime': 'ال时间最终',
  'maze.next': 'المستوى التالي',
  'maze.restart': 'إعادة',
  'maze.congrats': 'مبروك!',
  'maze.all10': 'خلصت الـ 10 مستويات!',
  'maze.controls': 'التحكم',
  'maze.moveKeys': 'الأسهم / WASD للحركة',
  'maze.moveStick': 'استخدم العصا للحركة',
  'maze.reach': 'اوصل للهدف عشان تكسب!',
  'maze.speed': 'الأعداء بيسبقوا كل مستوى!',
};

// Character extras are defined below with the shared helpers.
export interface CharExtra {
  species: string;
  home: string;
  ability: string;
  facts: string[];
}

// Extended character file - English + Arabic.
export const CHAR_EXTRA: Record<string, { en: CharExtra; ar: CharExtra }> = {
  finn: {
    en: {
      species: 'Human',
      home: 'Tree Fort',
      ability: 'Sword fighting',
      facts: [
        'The last known human in the Land of Ooo.',
        'Wears a legendary white bear hat everywhere.',
        'Shouts "Mathematical!" before every adventure.',
      ],
    },
    ar: {
      species: 'إنسان',
      home: 'بيت الشجرة',
      ability: 'المبارزة بالسيف',
      facts: [
        'آخر إنسان معروف في أرض أوو.',
        'يرتدي قبعة الدب البيضاء الشهيرة في كل مكان.',
        'يصرخ "رياضي!" قبل كل مغامرة.',
      ],
    },
  },
  jake: {
    en: {
      species: 'Magical dog',
      home: 'Tree Fort',
      ability: 'Stretching powers',
      facts: [
        'Can stretch and morph into almost anything.',
        'Plays the viola and loves bacon pancakes.',
        'Married to Lady Rainicorn with five pups.',
      ],
    },
    ar: {
      species: 'كلب سحري',
      home: 'بيت الشجرة',
      ability: 'قوى التمدد',
      facts: [
        'يستطيع التمدد والتحول إلى أي شيء تقريباً.',
        'يعزف على الفيولا ويحب فطائر اللحم.',
        'متزوج من السيدة رينكورن ولديه خمسة جراء.',
      ],
    },
  },
  'princess-bubblegum': {
    en: {
      species: 'Candy elemental',
      home: 'Candy Kingdom',
      ability: 'Genius science',
      facts: [
        'Rules the Candy Kingdom she built herself.',
        'Over 800 years old but looks like a teen.',
        'Runs a giant secret lab under the castle.',
      ],
    },
    ar: {
      species: 'عنصر حلوى',
      home: 'مملكة الحلوى',
      ability: 'عبقرية علمية',
      facts: [
        'تحكم مملكة الحلوى التي بنتها بنفسها.',
        'عمرها أكثر من 800 سنة لكنها تبدو مراهقة.',
        'تدير مختبراً سرياً ضخماً تحت القلعة.',
      ],
    },
  },
  marceline: {
    en: {
      species: 'Vampire demon',
      home: 'Cave house',
      ability: 'Music and flight',
      facts: [
        'Over 1000 years old and plays bass guitar.',
        'Eats the color red instead of blood.',
        'Survived the ancient Mushroom War.',
      ],
    },
    ar: {
      species: 'مصاصة دماء شيطانة',
      home: 'بيت الكهف',
      ability: 'الموسيقى والطيران',
      facts: [
        'عمرها أكثر من 1000 سنة وتعزف جيتار الباس.',
        'تأكل اللون الأحمر بدل الدماء.',
        'نجت من حرب الفطر القديمة.',
      ],
    },
  },
  bmo: {
    en: {
      species: 'Living console',
      home: 'Tree Fort',
      ability: 'Games and music',
      facts: [
        'A video game console that is also a friend.',
        'Directs and stars in its own secret movies.',
        'Speaks about itself in the third person.',
      ],
    },
    ar: {
      species: 'جهاز ألعاب حي',
      home: 'بيت الشجرة',
      ability: 'الألعاب والموسيقى',
      facts: [
        'جهاز ألعاب فيديو وهو أيضاً صديق.',
        'يخرج ويمثل في أفلامه السرية الخاصة.',
        'يتحدث عن نفسه بصيغة الغائب.',
      ],
    },
  },
  'ice-king': {
    en: {
      species: 'Cursed human',
      home: 'Ice Kingdom',
      ability: 'Ice magic',
      facts: [
        'Once a kind scholar named Simon Petrikov.',
        'A magic crown stole his memories.',
        'Loves his penguin Gunter more than anything.',
      ],
    },
    ar: {
      species: 'إنسان ملعون',
      home: 'مملكة الثلج',
      ability: 'سحر الثلج',
      facts: [
        'كان عالماً طيباً اسمه سايمون بتريكوف.',
        'تاج سحري سرق ذكرياته.',
        'بيحب البطريق غونتر أكتر من أي حاجة.',
      ],
    },
  },
  lsp: {
    en: {
      species: 'Lumpy Space teen',
      home: 'Lumpy Space',
      ability: 'Drama queen',
      facts: [
        'Famous for shouting "Oh my glob!"',
        'Rules over all of Lumpy Space.',
        'Her lumps are beautiful where she comes from.',
      ],
    },
    ar: {
      species: 'مراهقة فضائية متكتلة',
      home: 'الفضاء المتكتل',
      ability: 'ملكة الدراما',
      facts: [
        'مشهورة بصرخة أوه ماي غلوب!',
        'بتحكم الفضاء المتكتل كله.',
        'التكتلات دي علامة جمال عندهم.',
      ],
    },
  },
  'flame-princess': {
    en: {
      species: 'Fire elemental',
      home: 'Fire Kingdom',
      ability: 'Fire powers',
      facts: [
        'Daughter of the evil Flame King.',
        'Dated Finn for a while.',
        'Burns hotter when her emotions run wild.',
      ],
    },
    ar: {
      species: 'عنصر ناري',
      home: 'مملكة النار',
      ability: 'قوى النار',
      facts: [
        'بنت ملك النار الشرير.',
        'كانت حبيبة فين لفترة.',
        'بتولع أكتر لما مشاعرها تشتد.',
      ],
    },
  },
  rainicorn: {
    en: {
      species: 'Rainbow unicorn',
      home: 'Crystal Dimension',
      ability: 'Flight and color beams',
      facts: [
        'Speaks only Korean.',
        "Jake's wife and mother of his five pups.",
        'Can change her body color at will.',
      ],
    },
    ar: {
      species: 'وحيدة قوس قزح',
      home: 'بعد الكريستال',
      ability: 'الطيران وأشعة الألوان',
      facts: [
        'بتتكلم كوري بس.',
        'مرات جيك وأم عياله الخمسة.',
        'بتقدر تغير لون جسمها بمزاجها.',
      ],
    },
  },
  lemongrab: {
    en: {
      species: 'Lemon candy',
      home: 'Lemon Castle',
      ability: 'Sour power',
      facts: [
        'Created by Princess Bubblegum from lemon candy.',
        'Obsessed with order and sweets.',
        'His catchphrase is "Unacceptable!"',
      ],
    },
    ar: {
      species: 'حلوى ليمون',
      home: 'قلعة الليمون',
      ability: 'قوة حامضة',
      facts: [
        'صنعته الأميرة باببلغم من حلوى الليمون.',
        'مهووس بالنظام والحلوى.',
        'جملته الشهيرة "غير مقبول!"',
      ],
    },
  },
};

export function getCharExtra(slug: string, lang: SupportedLanguage): CharExtra {
  const entry = CHAR_EXTRA[slug];
  if (!entry) return { species: '', home: '', ability: '', facts: [] };
  return lang === 'ar' ? entry.ar : entry.en;
}

export function getFsStrings(lang: SupportedLanguage): FsStrings {
  if (lang === 'ar') return { ...FS_EN, ...FS_AR };
  return FS_EN;
}

export function stripEmojis(text: string): string {
  return text
    .replace(
      /[\uD83C-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF\u2B00-\u2BFF\uFE00-\uFE0F\u2190-\u21FF\u25A0-\u25FF]/g,
      ''
    )
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export const languageNames: Record<SupportedLanguage, string> = {
  en: 'English',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  ja: '日本語',
  ar: 'العربية'
};