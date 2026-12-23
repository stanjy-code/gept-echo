import { Article, GeptLevel } from '../types';
import { EXTRA_ARTICLES } from './extraArticles';

const CORE_ARTICLES: Article[] = [
  // ==========================================
  // GEPT 中級 (Intermediate / B1)
  // ==========================================
  {
    id: 'int-night-markets',
    level: 'intermediate',
    title: 'How Night Markets Shape Everyday Life in Taiwan',
    titleZh: '夜市如何形塑台灣的日常生活',
    category: '文化與生活',
    estimatedSeconds: 122,
    paragraphs: [
      [
        'As the sun sets across Taiwan, quiet streets quickly transform into lively night markets filled with warm lights and familiar aromas.',
        'For local residents, these evening markets are far more than places to grab a quick dinner after work or school.',
        'They serve as open-air living rooms where families, students, and neighbors gather to relax, share food, and catch up on the day.',
      ],
      [
        'One of the biggest appeals of a night market is the incredible variety available within a few hundred meters.',
        'In a single walk, visitors can taste crispy fried chicken, sweet potato balls, herbal soups, and freshly shaken bubble tea.',
        'Many stall owners have spent decades perfecting just one signature dish, passing their recipes down from grandparents to younger generations.',
      ],
      [
        'Beyond food, night markets also reflect how Taiwanese communities adapt to modern habits.',
        'Today, even traditional fruit stands and noodle carts display QR codes so customers can pay smoothly with their smartphones.',
        'Several popular markets have also introduced reusable bowls and sorting stations to reduce single-use plastic waste.',
      ],
      [
        'For travelers visiting from abroad, exploring a night market offers an honest look at local hospitality.',
        'Vendors often greet guests with generous samples and friendly smiles, even when language barriers make long conversations difficult.',
        'Whether you arrive hungry for a full meal or simply want to enjoy the energetic atmosphere, a walk through a night market remains one of the most memorable parts of life in Taiwan.',
      ],
    ],
    glossary: {
      transform: {
        word: 'transform',
        phonetic: '/trænsˈfɔːrm/',
        partOfSpeech: 'v.',
        meaningZh: '轉變、徹底改變',
        meaningEn: 'To make a thorough or dramatic change in form or appearance.',
        example: 'Quiet streets quickly transform into lively night markets.',
      },
      aromas: {
        word: 'aroma',
        phonetic: '/əˈroʊmə/',
        partOfSpeech: 'n.',
        meaningZh: '香氣、香味',
        meaningEn: 'A distinctive, typically pleasant smell, especially from food or coffee.',
        example: 'The aroma of freshly brewed tea filled the kitchen.',
      },
      appeals: {
        word: 'appeal',
        phonetic: '/əˈpiːl/',
        partOfSpeech: 'n.',
        meaningZh: '吸引力、魅力',
        meaningEn: 'The quality of being attractive or interesting.',
        example: 'One of the biggest appeals is the incredible variety.',
      },
      signature: {
        word: 'signature',
        phonetic: '/ˈsɪɡnətʃər/',
        partOfSpeech: 'adj.',
        meaningZh: '招牌的、具代表性的',
        meaningEn: 'Serving to identify or distinguish a particular person or restaurant.',
        example: 'They spent decades perfecting just one signature dish.',
      },
      adapt: {
        word: 'adapt',
        phonetic: '/əˈdæpt/',
        partOfSpeech: 'v.',
        meaningZh: '適應、調整',
        meaningEn: 'To become adjusted to new conditions or habits.',
        example: 'Local communities quickly adapt to modern payment habits.',
      },
      reusable: {
        word: 'reusable',
        phonetic: '/ˌriːˈjuːzəbl/',
        partOfSpeech: 'adj.',
        meaningZh: '可重複使用的',
        meaningEn: 'Able to be used again or more than once.',
        example: 'Markets introduced reusable bowls to cut plastic waste.',
      },
      hospitality: {
        word: 'hospitality',
        phonetic: '/ˌhɑːspɪˈtæləti/',
        partOfSpeech: 'n.',
        meaningZh: '好客、熱情款待',
        meaningEn: 'The friendly and generous reception and entertainment of guests.',
        example: 'Exploring a night market shows genuine local hospitality.',
      },
      barriers: {
        word: 'barrier',
        phonetic: '/ˈbæriər/',
        partOfSpeech: 'n.',
        meaningZh: '障礙、隔閡',
        meaningEn: 'A circumstance or obstacle that keeps people or things apart.',
        example: 'Friendly smiles help overcome language barriers.',
      },
    },
  },
  {
    id: 'int-morning-walks',
    level: 'intermediate',
    title: 'Why a Twenty-Minute Morning Walk Changes Your Day',
    titleZh: '為什麼早晨散步二十分鐘能改變你的一天',
    category: '健康與習慣',
    estimatedSeconds: 120,
    paragraphs: [
      [
        'Many people reach for their smartphones the moment they wake up, scrolling through messages and news before even getting out of bed.',
        'While checking updates feels productive, starting the morning in a rush often leaves our minds scattered and anxious.',
        'Health researchers increasingly recommend a much simpler alternative: stepping outside for a twenty-minute walk shortly after sunrise.',
      ],
      [
        'Exposure to natural morning sunlight sends a clear signal to your brain that the day has begun.',
        'This gentle light helps regulate your internal body clock, making you feel more awake during office hours and helping you fall asleep faster at night.',
        'Unlike intense workouts that require special equipment or gym memberships, walking is free, low-impact, and accessible to almost everyone.',
      ],
      [
        'A brief morning walk also creates rare quiet space for creative thinking.',
        'Without a screen demanding your attention, your mind can naturally sort through tasks, plan priorities, and solve small problems.',
        'Some people enjoy listening to light podcasts or English stories while walking, turning exercise into an effortless daily learning routine.',
      ],
      [
        'Building this habit does not require dramatic willpower.',
        'Start by placing your walking shoes near the front door the night before, and aim for just three mornings a week.',
        'After a month, most walkers notice steadier energy, clearer focus, and a calmer mood that carries well into the afternoon.',
      ],
    ],
    glossary: {
      productive: {
        word: 'productive',
        phonetic: '/prəˈdʌktɪv/',
        partOfSpeech: 'adj.',
        meaningZh: '有效率的、有產出的',
        meaningEn: 'Achieving or producing a significant amount or result.',
      },
      scattered: {
        word: 'scattered',
        phonetic: '/ˈskætərd/',
        partOfSpeech: 'adj.',
        meaningZh: '分散的、凌亂不集中的',
        meaningEn: 'Disorganized or lacking focus in thought.',
      },
      alternative: {
        word: 'alternative',
        phonetic: '/ɔːlˈtɜːrnətɪv/',
        partOfSpeech: 'n.',
        meaningZh: '替代方案、另一種選擇',
        meaningEn: 'One of two or more available possibilities.',
      },
      exposure: {
        word: 'exposure',
        phonetic: '/ɪkˈspoʊʒər/',
        partOfSpeech: 'n.',
        meaningZh: '接觸、暴露於',
        meaningEn: 'The state of being exposed to contact with something, such as sunlight.',
      },
      regulate: {
        word: 'regulate',
        phonetic: '/ˈreɡjuleɪt/',
        partOfSpeech: 'v.',
        meaningZh: '調節、控制',
        meaningEn: 'To control or maintain the rate or speed of a biological process.',
      },
      priorities: {
        word: 'priority',
        phonetic: '/praɪˈɔːrəti/',
        partOfSpeech: 'n.',
        meaningZh: '優先事項',
        meaningEn: 'A thing that is regarded as more important than another.',
      },
      effortless: {
        word: 'effortless',
        phonetic: '/ˈefərtləs/',
        partOfSpeech: 'adj.',
        meaningZh: '不費力的、輕鬆自然的',
        meaningEn: 'Requiring no physical or mental exertion.',
      },
      willpower: {
        word: 'willpower',
        phonetic: '/ˈwɪlpaʊər/',
        partOfSpeech: 'n.',
        meaningZh: '意志力',
        meaningEn: 'Control exerted to do something or restrain impulses.',
      },
    },
  },
  {
    id: 'int-smart-commuting',
    level: 'intermediate',
    title: 'Small Etiquette Habits That Make Commuting Better',
    titleZh: '讓通勤更舒適的日常禮儀習慣',
    category: '社會與通勤',
    estimatedSeconds: 118,
    paragraphs: [
      [
        'Every weekday morning, millions of commuters share buses, subways, and trains on their way to work or class.',
        'Because rush-hour carriages can get crowded within seconds, small everyday habits make a surprising difference in how stressful the ride feels.',
        'Being aware of the people around us turns a cramped trip into a much smoother shared experience.',
      ],
      [
        'One simple practice is taking off a large backpack and holding it in front of you or resting it near your feet.',
        'A bulky bag on your back takes up the space of another passenger and can easily bump into someone when the train slows down.',
        'Similarly, stepping aside by the doors allows passengers to exit first before new riders board, keeping station stops quick and orderly.',
      ],
      [
        'Sound awareness matters just as much in enclosed public spaces.',
        'Using headphones when watching short videos or listening to music respects fellow riders who may be reading, resting, or preparing for a morning meeting.',
        'If an urgent phone call comes in, speaking in a low voice and keeping the conversation brief shows thoughtful consideration.',
      ],
      [
        'Public transit works best when everyone treats it as a shared community space rather than a race for seats.',
        'Offering a spot to an elderly rider, a pregnant woman, or someone carrying heavy groceries takes only a moment.',
        'When polite habits become second nature, the daily commute feels less tiring for everyone on board.',
      ],
    ],
    glossary: {
      commuters: {
        word: 'commuter',
        phonetic: '/kəˈmjuːtər/',
        partOfSpeech: 'n.',
        meaningZh: '通勤族',
        meaningEn: 'A person who travels some distance to work on a regular basis.',
      },
      cramped: {
        word: 'cramped',
        phonetic: '/kræmpt/',
        partOfSpeech: 'adj.',
        meaningZh: '擁擠狹窄的',
        meaningEn: 'Uncomfortably small or restricted in space.',
      },
      bulky: {
        word: 'bulky',
        phonetic: '/ˈbʌlki/',
        partOfSpeech: 'adj.',
        meaningZh: '體積龐大的、笨重的',
        meaningEn: 'Taking up much space, typically inconveniently.',
      },
      orderly: {
        word: 'orderly',
        phonetic: '/ˈɔːrdərli/',
        partOfSpeech: 'adj.',
        meaningZh: '有秩序的、井然有序的',
        meaningEn: 'Neatly and methodically arranged; well-behaved.',
      },
      enclosed: {
        word: 'enclosed',
        phonetic: '/ɪnˈkloʊzd/',
        partOfSpeech: 'adj.',
        meaningZh: '密閉的、封閉的',
        meaningEn: 'Surrounded or closed off on all sides.',
      },
      consideration: {
        word: 'consideration',
        phonetic: '/kənˌsɪdəˈreɪʃn/',
        partOfSpeech: 'n.',
        meaningZh: '體貼、設想周到',
        meaningEn: 'Thoughtfulness and sensitivity toward others.',
      },
      transit: {
        word: 'transit',
        phonetic: '/ˈtrænzɪt/',
        partOfSpeech: 'n.',
        meaningZh: '大眾運輸、交通',
        meaningEn: 'The carrying of people or things from one place to another.',
      },
    },
  },
  {
    id: 'int-cafe-learning',
    level: 'intermediate',
    title: 'Why So Many People Study Better in Coffee Shops',
    titleZh: '為什麼許多人在咖啡廳讀書效率更高',
    category: '學習與職場',
    estimatedSeconds: 121,
    paragraphs: [
      [
        'Walk into almost any neighborhood cafe on a weekday afternoon, and you will see rows of laptops, open notebooks, and quiet students wearing headphones.',
        'At first glance, choosing a busy shop over a silent bedroom seems strange.',
        'Yet psychologists have found that the gentle background hum of a cafe can actually boost concentration and creativity.',
      ],
      [
        'Complete silence often makes tiny distractions feel louder, such as a ticking clock or random notifications on your desk.',
        'In contrast, moderate ambient noise—like the soft sound of espresso machines and distant chatter—gives the brain just enough stimulation to stay engaged.',
        'Researchers refer to this sweet spot as the coffee shop effect, noting that it works best for writing, brainstorming, and language practice.',
      ],
      [
        'Another reason cafes help people stay focused is the subtle power of social accountability.',
        'When you see others around you typing reports or reading textbooks, you feel naturally motivated to stick with your own goals.',
        'It is much harder to lie down for a two-hour nap when you are sitting upright at a wooden table in public.',
      ],
      [
        'Of course, working in a cafe is not ideal for every task, especially confidential meetings or noisy group calls.',
        'Still, changing your study environment once or twice a week can refresh your energy and break up repetitive routines.',
        'Sometimes a fresh cup of tea and a new seat by the window are all it takes to finish a project you have been putting off.',
      ],
    ],
    glossary: {
      concentration: {
        word: 'concentration',
        phonetic: '/ˌkɑːnsnˈtreɪʃn/',
        partOfSpeech: 'n.',
        meaningZh: '專注力、全神貫注',
        meaningEn: 'The action or power of focusing one’s attention or mental effort.',
      },
      ambient: {
        word: 'ambient',
        phonetic: '/ˈæmbiənt/',
        partOfSpeech: 'adj.',
        meaningZh: '周遭環境的、背景的',
        meaningEn: 'Relating to the immediate surroundings of something.',
      },
      stimulation: {
        word: 'stimulation',
        phonetic: '/ˌstɪmjəˈleɪʃn/',
        partOfSpeech: 'n.',
        meaningZh: '刺激、激勵',
        meaningEn: 'Encouragement of something to make it develop or become more active.',
      },
      subtle: {
        word: 'subtle',
        phonetic: '/ˈsʌtl/',
        partOfSpeech: 'adj.',
        meaningZh: '微妙的、不易察覺的',
        meaningEn: 'So delicate or precise as to be difficult to analyze or describe.',
      },
      accountability: {
        word: 'accountability',
        phonetic: '/əˌkaʊntəˈbɪləti/',
        partOfSpeech: 'n.',
        meaningZh: '責任感、自我督促',
        meaningEn: 'The fact or condition of being responsible for one’s actions.',
      },
      confidential: {
        word: 'confidential',
        phonetic: '/ˌkɑːnfɪˈdenʃl/',
        partOfSpeech: 'adj.',
        meaningZh: '機密的、保密的',
        meaningEn: 'Intended to be kept secret.',
      },
      repetitive: {
        word: 'repetitive',
        phonetic: '/rɪˈpetətɪv/',
        partOfSpeech: 'adj.',
        meaningZh: '重複枯燥的',
        meaningEn: 'Containing or characterized by repetition, especially in a tiresome way.',
      },
    },
  },

  // ==========================================
  // GEPT 中級進階 (Intermediate+ / B1+ 銜接)
  // ==========================================
  {
    id: 'uint-digital-detox',
    level: 'upper-intermediate',
    title: 'Why Weekend Digital Detoxes Are Catching On',
    titleZh: '為什麼「週末數位排毒」越來越受歡迎',
    category: '生活與科技',
    estimatedSeconds: 108,
    paragraphs: [
      [
        'Throughout the workweek, most adults rely on smartphones and laptops for nearly every task, from answering urgent emails to checking traffic before heading home.',
        'By Friday evening, however, many people realize their eyes feel tired and their minds are still buzzing with unread messages.',
        'To reset before Monday arrives, a growing number of office workers are trying a weekend digital detox—intentionally stepping away from screens for twenty-four hours.',
      ],
      [
        'Unlike strict rules that demand deleting all social media accounts, a practical detox focuses on setting clear, manageable boundaries.',
        'Some participants switch their phones to grayscale mode so colorful app icons look less tempting, while others leave their devices charging in another room during meals.',
        'Even notifying close friends and family in advance removes the guilt of replying slowly to casual chat messages.',
      ],
      [
        'The first few offline hours often feel surprisingly uncomfortable, revealing how automatically our hands reach for a screen during quiet moments.',
        'Once that initial urge fades, though, people notice that a single Saturday afternoon suddenly stretches much longer than usual.',
        'Without constant notifications interrupting the flow, simple activities like cooking a slow dinner, reading a paperback novel, or biking along a riverbank become deeply refreshing.',
      ],
      [
        'Digital wellness coaches emphasize that the goal is not to reject technology, which remains deeply helpful in daily life.',
        'Instead, taking a brief break each week reminds us that we can control our devices rather than letting alerts control our schedule.',
        'When Monday morning returns, most people feel sharper, calmer, and far more intentional about how they spend their screen time.',
      ],
    ],
    glossary: {
      detox: {
        word: 'detox',
        phonetic: '/ˈdiːtɑːks/',
        partOfSpeech: 'n.',
        meaningZh: '排毒、暫時戒斷（如數位排毒）',
        meaningEn: 'A period of abstaining from unhealthy habits or excessive screen use.',
      },
      boundaries: {
        word: 'boundary',
        phonetic: '/ˈbaʊndri/',
        partOfSpeech: 'n.',
        meaningZh: '界線、原則範圍',
        meaningEn: 'A clear limit that defines healthy personal habits or behavior.',
      },
      grayscale: {
        word: 'grayscale',
        phonetic: '/ˈɡreɪskeɪl/',
        partOfSpeech: 'n.',
        meaningZh: '灰階模式（黑白畫面）',
        meaningEn: 'A display mode using only shades of gray without color.',
      },
      tempting: {
        word: 'tempting',
        phonetic: '/ˈtemptɪŋ/',
        partOfSpeech: 'adj.',
        meaningZh: '誘人的、吸引人想點的',
        meaningEn: 'Appealing to or attracting someone, even if not advisable.',
      },
      urge: {
        word: 'urge',
        phonetic: '/ɜːrdʒ/',
        partOfSpeech: 'n.',
        meaningZh: '衝動、強烈的念頭',
        meaningEn: 'A strong desire or impulse to do something.',
      },
      refreshing: {
        word: 'refreshing',
        phonetic: '/rɪˈfreʃɪŋ/',
        partOfSpeech: 'adj.',
        meaningZh: '令人耳目一新的、提神紓壓的',
        meaningEn: 'Serving to restore energy or bring welcome relief.',
      },
      intentional: {
        word: 'intentional',
        phonetic: '/ɪnˈtenʃənl/',
        partOfSpeech: 'adj.',
        meaningZh: '有意識的、刻意安排的',
        meaningEn: 'Done on purpose and with clear awareness.',
      },
    },
  },
  {
    id: 'uint-taiwan-railways',
    level: 'upper-intermediate',
    title: 'Slow Travel Along Taiwan’s Scenic Railway Lines',
    titleZh: '搭火車慢遊台灣的風景鐵道線',
    category: '旅遊與文化',
    estimatedSeconds: 106,
    paragraphs: [
      [
        'While high-speed trains make it effortless to cross western Taiwan in under two hours, an increasing number of travelers are intentionally choosing slower local railways.',
        'Instead of rushing from one famous landmark to another, slow rail travel treats the journey itself as the main highlight of the trip.',
        'Looking out a wide train window as terraced rice fields give way to dramatic Pacific cliffs offers a peaceful rhythm that highways rarely match.',
      ],
      [
        'Along the eastern coast and mountain branch lines, small wooden stations preserve decades of local history.',
        'Passengers can step off at quiet towns once built around coal mining or timber industries, browse family-run bakeries, and sample classic railway lunchboxes packed with braised pork and pickled vegetables.',
        'Because local trains run on reliable schedules, visitors can explore several neighboring villages in a single day without worrying about parking or traffic jams.',
      ],
      [
        'This unhurried style of tourism also benefits rural communities that often miss out on major tour buses.',
        'Independent guesthouses, craft studios, and seasonal fruit orchards rely heavily on curious travelers who stay overnight and chat with local hosts.',
        'Many counties have even redesigned older train carriages with large viewing seats and warm wood interiors to celebrate regional scenery.',
      ],
      [
        'In a fast-paced society where vacations sometimes feel like crowded checklists, boarding a local train invites you to slow down.',
        'You may cover fewer kilometers on the map, yet you return home with richer stories and a deeper appreciation for the landscapes passing right outside your window.',
      ],
    ],
    glossary: {
      scenic: {
        word: 'scenic',
        phonetic: '/ˈsiːnɪk/',
        partOfSpeech: 'adj.',
        meaningZh: '風景優美的、景觀的',
        meaningEn: 'Providing or relating to views of impressive natural scenery.',
      },
      landmark: {
        word: 'landmark',
        phonetic: '/ˈlændmɑːrk/',
        partOfSpeech: 'n.',
        meaningZh: '地標、著名景點',
        meaningEn: 'An easily recognizable object or feature of a landscape or town.',
      },
      preserve: {
        word: 'preserve',
        phonetic: '/prɪˈzɜːrv/',
        partOfSpeech: 'v.',
        meaningZh: '保存、維護',
        meaningEn: 'To maintain something in its original or existing state.',
      },
      braised: {
        word: 'braised',
        phonetic: '/breɪzd/',
        partOfSpeech: 'adj.',
        meaningZh: '滷製的、慢燉的',
        meaningEn: 'Cooked slowly in a covered pot with a small amount of seasoned liquid.',
      },
      unhurried: {
        word: 'unhurried',
        phonetic: '/ʌnˈhɜːrid/',
        partOfSpeech: 'adj.',
        meaningZh: '不急不徐的、從容悠閒的',
        meaningEn: 'Moving or acting without haste; relaxed and calm.',
      },
      orchards: {
        word: 'orchard',
        phonetic: '/ˈɔːrtʃərd/',
        partOfSpeech: 'n.',
        meaningZh: '果園',
        meaningEn: 'A piece of enclosed land planted with fruit trees.',
      },
      appreciation: {
        word: 'appreciation',
        phonetic: '/əˌpriːʃiˈeɪʃn/',
        partOfSpeech: 'n.',
        meaningZh: '欣賞、深刻體會',
        meaningEn: 'Recognition and enjoyment of the good qualities of someone or something.',
      },
    },
  },
  {
    id: 'uint-online-meetings',
    level: 'upper-intermediate',
    title: 'Communicating Clearly in International Online Meetings',
    titleZh: '如何在跨國線上會議中清楚表達',
    category: '職場與溝通',
    estimatedSeconds: 109,
    paragraphs: [
      [
        'Joining a video call with colleagues from three different time zones has become a routine part of modern office life.',
        'Yet even professionals with solid grammar and strong reading skills often feel nervous when it is their turn to speak live on camera.',
        'Good news from workplace communication coaches: being an effective international speaker has far less to do with sounding like a native speaker than with being clear and structured.',
      ],
      [
        'One reliable technique is leading with your main point before explaining all the background details.',
        'Simple signposting phrases—such as "I have two quick updates" or "From a budget perspective, I recommend option B"—help listeners follow your logic right away.',
        'Speaking slightly slower than you think necessary and pausing briefly after key figures also gives teammates across unstable internet connections time to absorb your message.',
      ],
      [
        'Active listening plays an equally important role during cross-cultural discussions.',
        'If a colleague uses an unfamiliar idiom or speaks with a fast regional accent, politely asking for clarification shows professionalism rather than weakness.',
        'Typing a brief summary of agreed deadlines into the meeting chat before hanging up prevents costly misunderstandings later in the week.',
      ],
      [
        'Confidence in English meetings grows steadily through small, repeatable habits rather than overnight perfection.',
        'Preparing three bullet points ahead of time and practicing them aloud once before logging in can turn an intimidating call into a smooth, productive conversation.',
      ],
    ],
    glossary: {
      structured: {
        word: 'structured',
        phonetic: '/ˈstrʌktʃərd/',
        partOfSpeech: 'adj.',
        meaningZh: '有條理的、架構清晰的',
        meaningEn: 'Arranged clearly according to a logical plan or framework.',
      },
      signposting: {
        word: 'signposting',
        phonetic: '/ˈsaɪnpoʊstɪŋ/',
        partOfSpeech: 'n.',
        meaningZh: '語篇引導詞（提示聽眾重點與結構的用語）',
        meaningEn: 'Using clear transition phrases to guide listeners through a talk or presentation.',
      },
      perspective: {
        word: 'perspective',
        phonetic: '/pərˈspektɪv/',
        partOfSpeech: 'n.',
        meaningZh: '觀點、角度',
        meaningEn: 'A particular attitude toward or way of regarding something.',
      },
      absorb: {
        word: 'absorb',
        phonetic: '/əbˈzɔːrb/',
        partOfSpeech: 'v.',
        meaningZh: '吸收、消化理解',
        meaningEn: 'To take in and fully understand new information.',
      },
      clarification: {
        word: 'clarification',
        phonetic: '/ˌklærəfəˈkeɪʃn/',
        partOfSpeech: 'n.',
        meaningZh: '澄清、進一步說明',
        meaningEn: 'The action of making a statement or situation less confused and more clear.',
      },
      intimidating: {
        word: 'intimidating',
        phonetic: '/ɪnˈtɪmɪdeɪtɪŋ/',
        partOfSpeech: 'adj.',
        meaningZh: '令人畏懼的、有壓力的',
        meaningEn: 'Having a frightening or nerve-wracking effect.',
      },
    },
  },
  {
    id: 'uint-sleep-myths',
    level: 'upper-intermediate',
    title: 'Common Sleep Myths That Quietly Drain Your Energy',
    titleZh: '悄悄消耗精力的常見睡眠迷思',
    category: '健康與科學',
    estimatedSeconds: 107,
    paragraphs: [
      [
        'Almost everyone agrees that getting enough rest is essential for memory, mood, and long-term health, yet surprisingly many everyday beliefs about sleep turn out to be misleading.',
        'Because busy schedules make full eight-hour nights feel rare, people often rely on quick fixes that actually leave them feeling even groggier the next day.',
        'Understanding a few basic findings from modern sleep science can make a noticeable difference in your daily energy.',
      ],
      [
        'One widespread myth is that staying up late all week does not matter as long as you sleep until noon on Saturday and Sunday.',
        'In reality, dramatically shifting your bedtime on weekends confuses your internal clock in a way researchers call social jet lag.',
        'When Sunday night arrives, your body is no longer sleepy at your usual hour, setting up another exhausted Monday morning.',
      ],
      [
        'Another common habit is lying awake in bed for hours hoping sleep will eventually arrive.',
        'Sleep specialists explain that tossing and turning teaches your brain to associate the mattress with frustration and worry rather than rest.',
        'If you cannot drift off after twenty minutes, getting up to read a calm book under dim light until you feel drowsy works far better than staring at the ceiling.',
      ],
      [
        'Finally, remember that caffeine lingers in the bloodstream much longer than most coffee drinkers expect.',
        'Even an afternoon latte at four o’clock can quietly reduce deep sleep quality hours later.',
        'By keeping a steady wake-up time and winding down gently each evening, restful sleep becomes a natural habit instead of a nightly struggle.',
      ],
    ],
    glossary: {
      misleading: {
        word: 'misleading',
        phonetic: '/ˌmɪsˈliːdɪŋ/',
        partOfSpeech: 'adj.',
        meaningZh: '誤導人的、不準確的',
        meaningEn: 'Giving the wrong idea or impression.',
      },
      groggier: {
        word: 'groggy',
        phonetic: '/ˈɡrɑːɡi/',
        partOfSpeech: 'adj.',
        meaningZh: '昏昏沉沉的、睡眼惺忪的',
        meaningEn: 'Dazed, weak, or unsteady, especially from poor sleep.',
      },
      widespread: {
        word: 'widespread',
        phonetic: '/ˈwaɪdspred/',
        partOfSpeech: 'adj.',
        meaningZh: '普遍流傳的、廣泛的',
        meaningEn: 'Found or distributed over a large area or number of people.',
      },
      frustration: {
        word: 'frustration',
        phonetic: '/frʌˈstreɪʃn/',
        partOfSpeech: 'n.',
        meaningZh: '挫折感、煩躁無奈',
        meaningEn: 'The feeling of being upset or annoyed because you cannot achieve something.',
      },
      drowsy: {
        word: 'drowsy',
        phonetic: '/ˈdraʊzi/',
        partOfSpeech: 'adj.',
        meaningZh: '昏昏欲睡的、想睡的',
        meaningEn: 'Sleepy and lethargic; half asleep.',
      },
      lingers: {
        word: 'linger',
        phonetic: '/ˈlɪŋɡər/',
        partOfSpeech: 'v.',
        meaningZh: '殘留、停留不去',
        meaningEn: 'To stay in a place or remain active longer than expected.',
      },
    },
  },

  // ==========================================
  // GEPT 中高級 (High-Intermediate / B2)
  // ==========================================
  {
    id: 'hi-hybrid-work',
    level: 'high-intermediate',
    title: 'Rethinking Productivity in the Era of Hybrid Work',
    titleZh: '混合辦公時代下重新思考工作效率',
    category: '職場與趨勢',
    estimatedSeconds: 126,
    paragraphs: [
      [
        'Over the past several years, hybrid work has evolved from an emergency measure into a defining feature of modern corporate culture.',
        'Splitting the week between home offices and shared workspaces promises the best of both worlds: deep individual focus alongside spontaneous team collaboration.',
        'However, many organizations are discovering that simply allowing remote days does not automatically produce happier or more effective teams.',
      ],
      [
        'The real challenge lies in how managers measure contribution when employees are no longer sitting within eyesight.',
        'In traditional offices, staying late at a desk was frequently mistaken for high performance, a habit often called presenteeism.',
        'In a hybrid model, companies that continue to reward constant online visibility instead of clear outcomes risk exhausting their staff through endless video calls and instant messages.',
      ],
      [
        'Successful hybrid teams tend to establish explicit norms about communication and meeting schedules.',
        'They reserve in-person days for brainstorming, mentoring junior colleagues, and resolving complex cross-departmental issues that benefit from face-to-face nuance.',
        'Meanwhile, remote days are intentionally protected for independent analysis, writing, and strategic planning without unnecessary interruptions.',
      ],
      [
        'Ultimately, the shift toward flexible work is less about real estate and more about institutional trust.',
        'When leaders define transparent goals and give employees autonomy over how they manage their energy, both retention and innovation improve.',
        'Rather than asking how many days workers must swipe into a building, forward-looking organizations are asking how to design workspaces people genuinely want to visit.',
      ],
    ],
    glossary: {
      spontaneous: {
        word: 'spontaneous',
        phonetic: '/spɑːnˈteɪniəs/',
        partOfSpeech: 'adj.',
        meaningZh: '自發性的、即興自然的',
        meaningEn: 'Performed or occurring as a result of a sudden natural impulse.',
      },
      presenteeism: {
        word: 'presenteeism',
        phonetic: '/ˌprezənˈtiːɪzəm/',
        partOfSpeech: 'n.',
        meaningZh: '假性出勤（為表現認真而硬撐在座位上）',
        meaningEn: 'The practice of being present at work for more hours than required, often without real productivity.',
      },
      explicit: {
        word: 'explicit',
        phonetic: '/ɪkˈsplɪsɪt/',
        partOfSpeech: 'adj.',
        meaningZh: '明確的、清楚明訂的',
        meaningEn: 'Stated clearly and in detail, leaving no room for confusion.',
      },
      nuance: {
        word: 'nuance',
        phonetic: '/ˈnuːɑːns/',
        partOfSpeech: 'n.',
        meaningZh: '細微差別、微妙之處',
        meaningEn: 'A subtle difference in or shade of meaning, expression, or sound.',
      },
      autonomy: {
        word: 'autonomy',
        phonetic: '/ɔːˈtɑːnəmi/',
        partOfSpeech: 'n.',
        meaningZh: '自主權、獨立決定權',
        meaningEn: 'The right or condition of self-government or freedom to make decisions.',
      },
      retention: {
        word: 'retention',
        phonetic: '/rɪˈtenʃn/',
        partOfSpeech: 'n.',
        meaningZh: '人才留任率、保留',
        meaningEn: 'The continued possession, use, or keeping of employees or customers.',
      },
      transparent: {
        word: 'transparent',
        phonetic: '/trænsˈpærənt/',
        partOfSpeech: 'adj.',
        meaningZh: '透明公開的、清晰的',
        meaningEn: 'Easy to perceive or detect; open and honest.',
      },
    },
  },
  {
    id: 'hi-urban-heat',
    level: 'high-intermediate',
    title: 'Designing Cooler Cities for a Warming Climate',
    titleZh: '為暖化氣候設計更涼爽的城市',
    category: '環境與城市規劃',
    estimatedSeconds: 128,
    paragraphs: [
      [
        'Anyone who has stepped onto an asphalt street during a subtropical summer knows how dramatically cities trap heat.',
        'Because concrete buildings, dark rooftops, and dense traffic absorb solar radiation all afternoon, metropolitan areas often stay several degrees warmer than nearby countryside.',
        'As heatwaves become longer and more intense, urban planners are treating shade and airflow as essential public infrastructure rather than decorative luxuries.',
      ],
      [
        'One of the most cost-effective interventions begins directly overhead.',
        'By planting continuous corridors of native trees along sidewalks and bike lanes, cities can lower surface temperatures dramatically while encouraging residents to walk instead of driving.',
        'In districts where street space is tight, vertical gardens and reflective cool-roof coatings help bounce sunlight away before it heats the interior of apartment blocks.',
      ],
      [
        'Forward-thinking municipalities are also rediscovering the value of water and natural ventilation.',
        'Restoring covered urban streams and creating permeable sponge parks allows rainwater to soak into the ground, reducing both flash floods and dry heat.',
        'Architects now model wind corridors carefully before approving high-rise developments so sea breezes can travel deeper into crowded neighborhoods.',
      ],
      [
        'Addressing urban heat is not merely an environmental ambition; it is a pressing public health priority.',
        'Extreme temperatures place the heaviest burden on outdoor workers, elderly residents, and low-income families with limited access to air conditioning.',
        'By weaving nature back into the built environment, modern cities can become safer, greener, and far more resilient in the decades ahead.',
      ],
    ],
    glossary: {
      asphalt: {
        word: 'asphalt',
        phonetic: '/ˈæsfɔːlt/',
        partOfSpeech: 'n.',
        meaningZh: '瀝青、柏油',
        meaningEn: 'A dark bituminous pitch mixed with sand or gravel used for road surfacing.',
      },
      metropolitan: {
        word: 'metropolitan',
        phonetic: '/ˌmetrəˈpɑːlɪtən/',
        partOfSpeech: 'adj.',
        meaningZh: '大都會的、大城市的',
        meaningEn: 'Relating to or denoting a metropolis or large city.',
      },
      interventions: {
        word: 'intervention',
        phonetic: '/ˌɪntərˈvenʃn/',
        partOfSpeech: 'n.',
        meaningZh: '介入措施、干預方案',
        meaningEn: 'Action taken to improve a situation, especially a public or environmental issue.',
      },
      municipalities: {
        word: 'municipality',
        phonetic: '/mjuːˌnɪsɪˈpæləti/',
        partOfSpeech: 'n.',
        meaningZh: '市政府、自治市',
        meaningEn: 'A city or town that has corporate status and local government.',
      },
      permeable: {
        word: 'permeable',
        phonetic: '/ˈpɜːrmiəbl/',
        partOfSpeech: 'adj.',
        meaningZh: '透水的、可滲透的',
        meaningEn: 'Allowing liquids or gases to pass through it.',
      },
      ventilation: {
        word: 'ventilation',
        phonetic: '/ˌventɪˈleɪʃn/',
        partOfSpeech: 'n.',
        meaningZh: '通風、空氣流通',
        meaningEn: 'The provision of fresh air to a room, building, or urban area.',
      },
      resilient: {
        word: 'resilient',
        phonetic: '/rɪˈzɪliənt/',
        partOfSpeech: 'adj.',
        meaningZh: '具韌性的、能迅速復原的',
        meaningEn: 'Able to withstand or recover quickly from difficult conditions.',
      },
    },
  },
  {
    id: 'hi-attention-economy',
    level: 'high-intermediate',
    title: 'Reclaiming Deep Focus in the Age of Short Videos',
    titleZh: '在短影音時代找回深度專注力',
    category: '科技與心理',
    estimatedSeconds: 125,
    paragraphs: [
      [
        'Every time we unlock our phones, sophisticated recommendation algorithms compete fiercely for our next thirty seconds.',
        'Short-form videos, infinite feeds, and instant alerts are deliberately engineered to deliver tiny bursts of novelty without requiring sustained mental effort.',
        'While these platforms offer genuine entertainment and quick tutorials, many users report a creeping sense that reading a long book or finishing a complex report feels harder than it used to.',
      ],
      [
        'Neuroscientists point out that our brains are highly adaptable, which means our habits gradually reshape how we process information.',
        'When we constantly switch between brief clips and chat notifications, we train ourselves to crave rapid stimulation and grow impatient with slower, deeper work.',
        'Each interruption carries a hidden cognitive cost: even after returning to a task, part of our working memory remains stuck on the previous screen.',
      ],
      [
        'Fortunately, protecting your attention does not mean abandoning modern technology altogether.',
        'Behavioral experts suggest introducing small amounts of friction into distracting habits, such as moving social apps off the home screen or turning off non-essential badges.',
        'Equally helpful is scheduling uninterrupted blocks of forty-five minutes dedicated to a single meaningful activity, whether studying a language or drafting a proposal.',
      ],
      [
        'Over time, practicing sustained focus feels remarkably similar to building physical stamina at a gym.',
        'The first ten minutes may feel restless, yet pushing past that urge to check your phone unlocks a deeply satisfying state of flow.',
        'In a digital landscape designed to fragment our minds, choosing where to place our attention has become one of the most valuable skills of modern life.',
      ],
    ],
    glossary: {
      algorithms: {
        word: 'algorithm',
        phonetic: '/ˈælɡərɪðəm/',
        partOfSpeech: 'n.',
        meaningZh: '演算法',
        meaningEn: 'A process or set of rules followed in calculations or recommendation systems.',
      },
      deliberately: {
        word: 'deliberately',
        phonetic: '/dɪˈlɪbərətli/',
        partOfSpeech: 'adv.',
        meaningZh: '刻意地、蓄意地',
        meaningEn: 'Consciously and intentionally; on purpose.',
      },
      novelty: {
        word: 'novelty',
        phonetic: '/ˈnɑːvlti/',
        partOfSpeech: 'n.',
        meaningZh: '新鮮感、新奇事物',
        meaningEn: 'The quality of being new, original, or unusual.',
      },
      cognitive: {
        word: 'cognitive',
        phonetic: '/ˈkɑːɡnətɪv/',
        partOfSpeech: 'adj.',
        meaningZh: '認知的、心智處理的',
        meaningEn: 'Relating to the mental action or process of acquiring knowledge.',
      },
      friction: {
        word: 'friction',
        phonetic: '/ˈfrɪkʃn/',
        partOfSpeech: 'n.',
        meaningZh: '阻力、刻意增加的門檻',
        meaningEn: 'Resistance or a small obstacle that slows down an automatic habit.',
      },
      stamina: {
        word: 'stamina',
        phonetic: '/ˈstæmɪnə/',
        partOfSpeech: 'n.',
        meaningZh: '耐力、持久力',
        meaningEn: 'The ability to sustain prolonged physical or mental effort.',
      },
      fragment: {
        word: 'fragment',
        phonetic: '/ˈfræɡment/',
        partOfSpeech: 'v.',
        meaningZh: '使碎片化、切割分散',
        meaningEn: 'To break or cause to break into small separate parts.',
      },
    },
  },
  {
    id: 'hi-circular-fashion',
    level: 'high-intermediate',
    title: 'Can Secondhand Platforms Outgrow Fast Fashion?',
    titleZh: '二手平台能否超越快時尚的浪潮？',
    category: '經濟與永續',
    estimatedSeconds: 124,
    paragraphs: [
      [
        'For more than two decades, fast fashion trained shoppers to treat clothing as inexpensive and disposable.',
        'Weekly micro-trends encouraged consumers to buy garments worn only a handful of times before being pushed to the back of the closet.',
        'Today, however, rising environmental awareness and tighter household budgets are fueling a remarkable boom in secondhand fashion and clothing repair.',
      ],
      [
        'Digital resale marketplaces have removed much of the stigma that once surrounded pre-owned apparel.',
        'With clear photography, verified authenticity checks, and convenient shipping, buying a gently used jacket online feels almost identical to ordering from a major retail brand.',
        'Younger consumers in particular view vintage hunting not as a financial compromise, but as a creative way to express personal style without supporting overproduction.',
      ],
      [
        'Yet sustainability researchers caution that secondhand shopping alone cannot solve the industry’s waste crisis.',
        'If reselling old items simply gives shoppers an excuse to purchase twice as many brand-new garments, total textile output continues to climb.',
        'True circular fashion also requires manufacturers to use durable fibers, design clothes that are easy to mend, and take responsibility for recycling worn-out fabrics.',
      ],
      [
        'Even major luxury houses and sportswear giants have begun experimenting with buyback programs and in-store tailoring services.',
        'While these initiatives remain a small fraction of overall revenue, they signal a meaningful cultural shift in how we define value.',
        'In the long run, the most sustainable item in anyone’s wardrobe is still the well-made piece you love enough to wear for years.',
      ],
    ],
    glossary: {
      disposable: {
        word: 'disposable',
        phonetic: '/dɪˈspoʊzəbl/',
        partOfSpeech: 'adj.',
        meaningZh: '用完即丟的、一次性的',
        meaningEn: 'Intended to be thrown away after use.',
      },
      stigma: {
        word: 'stigma',
        phonetic: '/ˈstɪɡmə/',
        partOfSpeech: 'n.',
        meaningZh: '污名、負面標籤',
        meaningEn: 'A mark of disgrace or negative perception associated with a particular practice.',
      },
      authenticity: {
        word: 'authenticity',
        phonetic: '/ˌɔːθenˈtɪsəti/',
        partOfSpeech: 'n.',
        meaningZh: '真實性、正品驗證',
        meaningEn: 'The quality of being genuine or authentic.',
      },
      compromise: {
        word: 'compromise',
        phonetic: '/ˈkɑːmprəmaɪz/',
        partOfSpeech: 'n.',
        meaningZh: '妥協、退而求其次',
        meaningEn: 'An acceptance of standards that are lower than desirable.',
      },
      overproduction: {
        word: 'overproduction',
        phonetic: '/ˌoʊvərprəˈdʌkʃn/',
        partOfSpeech: 'n.',
        meaningZh: '過度生產',
        meaningEn: 'The accumulation of unsalable inventories due to producing too much.',
      },
      durable: {
        word: 'durable',
        phonetic: '/ˈdʊrəbl/',
        partOfSpeech: 'adj.',
        meaningZh: '耐用的、持久的',
        meaningEn: 'Able to withstand wear, pressure, or damage over a long time.',
      },
      initiatives: {
        word: 'initiative',
        phonetic: '/ɪˈnɪʃətɪv/',
        partOfSpeech: 'n.',
        meaningZh: '新措施、倡議計畫',
        meaningEn: 'A fresh plan or strategy intended to solve a problem.',
      },
    },
  },

];

export const ARTICLES: Article[] = [...CORE_ARTICLES, ...EXTRA_ARTICLES];

export function getArticlesByLevel(level: GeptLevel): Article[] {
  return ARTICLES.filter((a) => a.level === level);
}

export function getWordCount(article: Article): number {
  return article.paragraphs
    .flat()
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export function getArticlePlainText(article: Article): string {
  return article.paragraphs.map((p) => p.join(' ')).join('\n\n');
}

export function createCustomArticle(
  title: string,
  rawText: string,
  level: GeptLevel
): Article {
  const rawParagraphs = rawText
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const paragraphs = (rawParagraphs.length > 0 ? rawParagraphs : [rawText.trim()])
    .map((p) => {
      const sentences = p
        .replace(/\s+/g, ' ')
        .match(/[^.!?]+[.!?]+["”’']?|[^.!?]+$/g);
      return (sentences ?? [p]).map((s) => s.trim()).filter(Boolean);
    })
    .filter((p) => p.length > 0);

  const wordCount = paragraphs
    .flat()
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;

  return {
    id: `custom-${Date.now()}`,
    level,
    title: title.trim() || 'Custom Practice Passage',
    titleZh: '自訂練習文章',
    category: '自訂文章',
    estimatedSeconds: Math.max(20, Math.round((wordCount / 138) * 60)),
    paragraphs,
    glossary: {},
    isCustom: true,
  };
}
