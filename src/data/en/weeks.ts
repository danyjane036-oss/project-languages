/** The eight weeks of "Everyday English", and the outline of "Work English". */
export type Skill = 'words' | 'speaking' | 'writing'

export interface WeekInfo {
  n: number
  question: string // what a stranger might ask you
  topic: string
  talk: string
  essay: string
  words: string
  ready?: boolean
}

export const WEEKS: WeekInfo[] = [
  { n: 1, question: 'So, tell me about yourself.', topic: 'Introducing yourself', talk: 'Describe yourself to someone you have just met', essay: 'Can you trust a first impression?', words: 'Describing personality', ready: true },
  { n: 2, question: 'Where’s home for you?', topic: 'Your hometown and where you live now', talk: 'A place in your town you would show a visitor', essay: 'Is life better in a big city or a small town?', words: 'Homes and neighbourhoods' },
  { n: 3, question: 'What should I eat in Vietnam?', topic: 'Vietnamese food', talk: 'A dish you could eat every week', essay: 'Is cooking at home still worth the time?', words: 'Taste, texture and cooking' },
  { n: 4, question: 'What do you do for fun?', topic: 'Hobbies', talk: 'Something you would like to get better at', essay: 'Should hobbies be useful, or only fun?', words: 'Habits and free time' },
  { n: 5, question: 'Been anywhere nice lately?', topic: 'Travel', talk: 'A trip that did not go to plan', essay: 'Does tourism help or harm a place?', words: 'Journeys, and things going wrong' },
  { n: 6, question: 'What’s it like out there?', topic: 'Landscapes and nature', talk: 'A view you will never forget', essay: 'Who should pay to protect natural places?', words: 'Weather and scenery' },
  { n: 7, question: 'So what happens at Tết?', topic: 'Tết and Vietnamese culture', talk: 'A tradition you hope never disappears', essay: 'Should old customs change with the times?', words: 'Festivals, family and customs' },
  { n: 8, question: 'How do you two know each other?', topic: 'Friends and small talk', talk: 'A friend who is very different from you', essay: 'Can online friends be real friends?', words: 'Friendship and gossip' },
]

export const WORK_WEEKS = [
  { question: 'So, what do you do?', topic: 'Your role and your team' },
  { question: 'Can you walk us through it?', topic: 'Explaining your work' },
  { question: 'Could we move the deadline?', topic: 'Asking and negotiating' },
  { question: 'Did you get my email?', topic: 'Emails and messages' },
  { question: 'What’s your take?', topic: 'Meetings and opinions' },
  { question: 'Any questions?', topic: 'Presenting' },
]

export interface DayPlan {
  short: string
  title: string // on the day tab
  overview: string // in the weekly table
  parts: { min: number; label: string; skill: Skill }[]
}

const d = (short: string, title: string, overview: string, ...parts: [number, string, Skill][]): DayPlan => ({
  short,
  title,
  overview,
  parts: parts.map(([min, label, skill]) => ({ min, label, skill })),
})

/** Same rhythm every week: 60 minutes a day. */
export const DAYS: DayPlan[] = [
  d('Mon', 'Read and collect', 'Read and collect 15 phrases', [10, 'Record your “before”', 'speaking'], [30, 'Read and look up', 'words'], [20, 'Save phrases, write three lines', 'words']),
  d('Tue', 'Sound natural', 'Sound natural', [15, 'Phrases', 'words'], [25, 'Natural phrases', 'words'], [20, 'Role-play', 'speaking']),
  d('Wed', 'Quick answers', 'Answer five quick questions', [15, 'Phrases', 'words'], [45, 'Five questions, two tries each', 'speaking']),
  d('Thu', 'Words, paragraph', 'New words, then a paragraph', [15, 'Phrases', 'words'], [20, 'Words for this topic', 'words'], [25, 'Write a paragraph', 'writing']),
  d('Fri', 'Two-minute talk', 'Talk for two minutes, twice', [15, 'Phrases', 'words'], [10, 'Plan', 'speaking'], [35, 'Two takes', 'speaking']),
  d('Sat', 'Essay', 'Write a 250-word essay', [15, 'Phrases', 'words'], [45, 'Plan, write, check', 'writing']),
  d('Sun', 'Fix and review', 'Review, fix, rewrite', [15, 'Phrases', 'words'], [35, 'Fix and rewrite', 'writing'], [10, 'Compare recordings', 'speaking']),
]

export interface Choice {
  before: string
  after: string
  options: string[]
  answer: number
  why: string
}

export interface WeekLesson {
  n: number
  reading: { title: string; paragraphs: string[] } // [[phrase id|text shown]]
  phraseIds: string[] // Monday's 15
  mine: { id: string; start: string }[]
  pairs: { textbook: string; natural: string; note: string }[]
  fillers: { phrase: string; meaning: string; example: string }[]
  idiomIds: string[]
  dialogue: { title: string; partner: string; lines: { who: 'them' | 'you'; text: string }[] }
  questions: { q: string; use: string[]; sample: string }[]
  wordTheme: { title: string; ids: string[]; tip: string; examples: { claim: string; proof: string }[]; quiz: Choice[] }
  paragraph: { title: string; hint: string; checks: string[] }
  talk: { title: string; bullets: string[]; last: string; checks: string[] }
  essay: { prompt: string; plan: { name: string; words: number; tip: string }[]; useful: string[] }
  fixes: string[]
}

export const LESSONS: Record<number, WeekLesson> = {
  1: {
    n: 1,
    reading: {
      title: 'The question everyone asks first',
      paragraphs: [
        'Every time I travel, someone asks me the same thing: “So, tell me about yourself.” For years I would [[freeze-up|freeze up]] and list my name, my age and my job, as if I were filling in a form.',
        'Then a woman on a night train showed me a better way. She didn’t start with her job at all. “I’m Ruth,” she said. “I [[grow-up|grew up]] in a fishing village, I’m [[a-bit-of-a|a bit of a]] coffee snob, and I’m [[hopeless-at|hopeless at]] directions.” In ten seconds she had given me three things to ask about. We [[hit-it-off|hit it off]] [[straight-away|straight away]].',
        'So I changed my answer. Now it goes something like this. “I’m Mai. I’m [[originally-from|originally from]] Huế, but I’ve been [[based-in|based in]] Đà Nẵng for six years. I work in a hotel, so I meet people [[for-a-living|for a living]]. I’m [[be-really-into|really into]] street food, and I’ve just [[take-up|taken up]] swimming. I’m [[not-much-of-a|not much of a]] morning person, though, so that’s still [[work-in-progress|a work in progress]].”',
        'It isn’t a perfect speech, and it doesn’t need to be. You don’t have to [[come-across-as|come across as]] impressive. Share one small, true thing, then ask, “How about you?” Most of the time you’ll find you [[something-in-common|have something in common]].',
      ],
    },
    phraseIds: ['freeze-up', 'grow-up', 'a-bit-of-a', 'hopeless-at', 'hit-it-off', 'straight-away', 'originally-from', 'based-in', 'for-a-living', 'be-really-into', 'take-up', 'not-much-of-a', 'work-in-progress', 'come-across-as', 'something-in-common'],
    mine: [
      { id: 'a', start: 'I’m a bit of a' },
      { id: 'b', start: 'I’m not much of a' },
      { id: 'c', start: 'I’ve just taken up' },
    ],
    pairs: [
      { textbook: 'My name is Mai. Nice to meet you.', natural: 'Hi, I’m Mai. Good to meet you.', note: '“My name is” is correct, but it sounds formal in casual chat.' },
      { textbook: 'What is your job?', natural: 'So, what do you do?', note: '“So” makes a new question feel friendly.' },
      { textbook: 'I like cooking very much.', natural: 'I’m really into cooking.', note: 'You can also say “I love cooking.”' },
      { textbook: 'I don’t like getting up early.', natural: 'I’m not much of a morning person.', note: 'Turn a dislike into something about you.' },
      { textbook: 'Can you repeat that, please?', natural: 'Sorry, I didn’t catch that.', note: 'It sounds as if you missed it, not as if they said it badly.' },
      { textbook: 'My hobby is taking photos.', natural: 'I take a lot of photos.', note: 'People rarely use the word “hobby” about themselves.' },
    ],
    fillers: [
      { phrase: 'Well, …', meaning: 'starts an answer while you think', example: 'Well, it’s a long story.' },
      { phrase: 'I mean, …', meaning: 'explains or corrects what you just said', example: 'It’s cheap. I mean, cheap for a big city.' },
      { phrase: 'kind of', meaning: 'makes a statement softer', example: 'I’m kind of shy at first.' },
      { phrase: 'Actually, …', meaning: 'adds something the other person may not expect', example: 'Actually, I’ve never tried it.' },
    ],
    idiomIds: ['get-by', 'settle-in', 'people-person', 'break-the-ice', 'catch-up-with'],
    dialogue: {
      title: 'Breakfast at a hostel',
      partner: 'Tom',
      lines: [
        { who: 'them', text: 'Morning! Is anyone sitting here?' },
        { who: 'you', text: 'No, go ahead. I’m Mai, by the way.' },
        { who: 'them', text: 'Tom. Good to meet you. So, where are you from?' },
        { who: 'you', text: 'I’m from Vietnam. Originally from Huế, but I’m based in Đà Nẵng now.' },
        { who: 'them', text: 'Oh nice, I’ve heard the beaches are amazing. What do you do there?' },
        { who: 'you', text: 'I work in a hotel, so I meet people for a living. How about you?' },
        { who: 'them', text: 'I’m a nurse. I’m taking a few months off to travel.' },
        { who: 'you', text: 'Good for you! Well, if you ever make it to Vietnam, I can tell you where to eat.' },
      ],
    },
    questions: [
      { q: 'Where are you from?', use: ['originally from', 'grow up', 'these days'], sample: 'I’m originally from Huế, which is a quiet old city in the middle of Vietnam. I grew up there, but these days I live in Đà Nẵng. It’s only a couple of hours away, so I still go home for my mum’s cooking.' },
      { q: 'Do you work, or are you a student?', use: ['for a living', 'I’ve been … for', 'to be honest'], sample: 'I work. I’ve been in hotels for about six years now. To be honest, I took the first job by accident, but I like it because no two days are the same.' },
      { q: 'What do you like about where you live?', use: ['what I like most is', 'easy to get around', 'within walking distance'], sample: 'What I like most is that everything’s close. The beach is within walking distance, and the city’s easy to get around by motorbike. On a good day I can swim before work.' },
      { q: 'How do you usually spend your weekends?', use: ['it depends', 'catch up with', 'not much of a'], sample: 'It depends on my shifts. If I’m free, I catch up with friends over coffee, and that can last three hours. I’m not much of a party person, so I’m usually home by ten.' },
      { q: 'What would your friends say about you?', use: ['come across as', 'once you get to know me', 'a bit of a'], sample: 'They’d probably say I come across as quiet. Once you get to know me, though, I talk a lot. And they’d say I’m a bit of a planner, because I’m always the one booking the tickets.' },
    ],
    wordTheme: {
      title: 'Words for people',
      ids: ['outgoing', 'laid-back', 'down-to-earth', 'stubborn', 'thoughtful', 'absent-minded', 'a-good-listener', 'keep-to-myself', 'speak-my-mind', 'easily-distracted', 'set-in-my-ways', 'open-minded'],
      tip: 'A personality word on its own is easy to forget. Say it, then prove it with something you really do.',
      examples: [
        { claim: 'I’m pretty stubborn.', proof: 'I once walked an hour in the rain because I refused to take a taxi.' },
        { claim: 'My mum is very thoughtful.', proof: 'She posts me dried fruit every time the weather changes.' },
        { claim: 'I’m a bit absent-minded.', proof: 'I’ve left three umbrellas on the same bus.' },
      ],
      quiz: [
        { before: 'He never worries, even before exams. He’s very', after: '.', options: ['stubborn', 'laid-back', 'outgoing'], answer: 1, why: 'Laid-back people do not get stressed easily.' },
        { before: 'She put salt in her coffee again. She’s so', after: '.', options: ['absent-minded', 'open-minded', 'thoughtful'], answer: 0, why: 'Her mind was somewhere else.' },
        { before: 'If I think it’s a bad idea, I’ll tell you. I always', after: '.', options: ['keep to myself', 'speak my mind', 'break the ice'], answer: 1, why: 'You say exactly what you think.' },
        { before: 'You remembered I don’t eat meat! That’s really', after: 'of you.', options: ['outgoing', 'down-to-earth', 'thoughtful'], answer: 2, why: 'You thought about what the other person needs.' },
        { before: 'He owns the company, but he eats lunch with everyone. He’s very', after: '.', options: ['down-to-earth', 'set in his ways', 'easily distracted'], answer: 0, why: 'He does not act as if he is more important.' },
        { before: 'Grandpa won’t try the new café. He’s', after: '.', options: ['a good listener', 'open-minded', 'set in his ways'], answer: 2, why: 'He does not want to change his habits.' },
      ],
    },
    paragraph: {
      title: 'Write a paragraph about yourself',
      hint: 'Aim for 80 to 100 words. Pick two personality words and prove each one.',
      checks: ['I used two personality words and gave proof for each', 'I used at least three phrases from Monday', 'I read it out loud once', 'It sounds like me, not like a form'],
    },
    talk: {
      title: 'Describe yourself to someone you have just met.',
      bullets: ['where you are from and where you live now', 'what you do', 'what you are into at the moment'],
      last: 'and explain what people often get wrong about you at first.',
      checks: ['I kept talking for two minutes', 'I gave details, not a list', 'I used three of this week’s phrases', 'I finished my past verbs: worked, lived, moved'],
    },
    essay: {
      prompt: 'Some people believe a first impression tells you most of what you need to know about a person. Others say it takes much longer to really know someone. Discuss both views and give your own opinion.',
      plan: [
        { name: 'Introduction', words: 40, tip: 'Present both sides in your own words. Say which one you lean towards.' },
        { name: 'First view', words: 80, tip: 'Why some people trust a first impression. Give a real example.' },
        { name: 'Second view, and yours', words: 90, tip: 'Why it can take longer. Say why this convinces you more, or less.' },
        { name: 'Conclusion', words: 40, tip: 'Your answer in two sentences. No new ideas.' },
      ],
      useful: ['at first glance', 'jump to conclusions', 'get to know', 'over time', 'there is some truth in'],
    },
    fixes: [
      'Does every he, she or it have an -s on the verb?',
      'Is there a, an or the where a noun needs one?',
      'Does the tense stay the same unless the time changes?',
      'Does each paragraph have one main idea?',
      'Did I use the same word three times? Swap one.',
      'Is my own opinion clear in the introduction and the conclusion?',
    ],
  },
}
