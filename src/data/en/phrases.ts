import { themEn } from '../../lib/them'

/**
 * Everyday phrases for the English room, grouped by theme.
 * `id` is the key of the review card ("e:<id>") and must never change once published.
 * The example sentence is `before` + `gap` + `after`; `gap` is what the learner types.
 */
export interface Phrase {
  id: string
  theme: string
  phrase: string
  meaning: string
  before: string
  gap: string
  after: string
}

export type Row = [id: string, phrase: string, meaning: string, before: string, gap: string, after: string]

const THEMES: { id: string; name: string; rows: Row[] }[] = [
  {
    id: 'people',
    name: 'Meeting people',
    rows: [
      ['freeze-up', 'freeze up', 'to suddenly be unable to speak or move because you are nervous', 'I', 'freeze up', 'when I have to speak to a crowd.'],
      ['grow-up', 'grow up', 'to spend your childhood somewhere', 'I', 'grew up', 'in a house full of cousins.'],
      ['a-bit-of-a', 'a bit of a…', 'a friendly, slightly jokey way to describe yourself', 'I’m', 'a bit of a', 'bookworm.'],
      ['hopeless-at', 'hopeless at', 'very bad at something, said lightly', 'I’m', 'hopeless at', 'remembering names.'],
      ['hit-it-off', 'hit it off', 'to like each other as soon as you meet', 'We', 'hit it off', 'over a bowl of noodles.'],
      ['straight-away', 'straight away', 'immediately', 'I liked the city', 'straight away', '.'],
      ['originally-from', 'originally from', 'born in a place you no longer live in', 'She’s', 'originally from', 'Cần Thơ, but she lives here now.'],
      ['based-in', 'based in', 'living or working somewhere at the moment', 'I’m', 'based in', 'Hà Nội these days.'],
      ['for-a-living', 'for a living', 'as your job', 'So, what do you do', 'for a living', '?'],
      ['be-really-into', 'be really into', 'to like something a lot', 'I’m', 'really into', 'film cameras right now.'],
      ['take-up', 'take up', 'to start a hobby or activity', 'I', 'took up', 'yoga last year.'],
      ['not-much-of-a', 'not much of a…', 'a soft way to say something is not really you', 'I’m', 'not much of a', 'drinker.'],
      ['work-in-progress', 'a work in progress', 'something you are still improving', 'My Japanese is still', 'a work in progress', '.'],
      ['come-across-as', 'come across as', 'to seem a certain way to other people', 'He can', 'come across as', 'shy, but he isn’t.'],
      ['something-in-common', 'have something in common', 'to share an interest or experience', 'We soon found we', 'had something in common', ': coffee.'],
      ['get-by', 'get by', 'to manage with the little you have', 'My Spanish isn’t great, but I can', 'get by', '.'],
      ['settle-in', 'settle in', 'to start to feel at home in a new place', 'It took me a month to', 'settle in', '.'],
      ['people-person', 'a people person', 'someone who enjoys being with others', 'You need to be', 'a people person', 'to work in a hotel.'],
      ['break-the-ice', 'break the ice', 'to make a first conversation less awkward', 'Food is a good way to', 'break the ice', '.'],
      ['catch-up-with', 'catch up with', 'to talk to a friend and hear their news', 'On Sundays I', 'catch up with', 'old friends.'],
    ],
  },
  {
    id: 'personality',
    name: 'Personality',
    rows: [
      ['outgoing', 'outgoing', 'happy to meet and talk to new people', 'She’s so', 'outgoing', 'that she makes friends on the bus.'],
      ['laid-back', 'laid-back', 'relaxed and not easily worried', 'My dad is very', 'laid-back', '. Nothing stresses him out.'],
      ['down-to-earth', 'down-to-earth', 'practical and friendly, never showing off', 'He’s famous, but he’s really', 'down-to-earth', '.'],
      ['stubborn', 'stubborn', 'refusing to change your mind', 'I’m too', 'stubborn', 'to ask for directions.'],
      ['thoughtful', 'thoughtful', 'always thinking about what other people need', 'It was', 'thoughtful', 'of you to bring soup.'],
      ['absent-minded', 'absent-minded', 'often forgetting things because you are thinking of something else', 'I’m so', 'absent-minded', 'that I lose my keys every week.'],
      ['a-good-listener', 'a good listener', 'someone who pays attention when others talk', 'Everyone tells her their problems because she’s', 'a good listener', '.'],
      ['keep-to-myself', 'keep to myself', 'to spend time alone and not talk much to others', 'At parties I usually', 'keep to myself', '.'],
      ['speak-my-mind', 'speak my mind', 'to say exactly what you think', 'I', 'speak my mind', ', even when it’s awkward.'],
      ['easily-distracted', 'easily distracted', 'finding it hard to keep your attention on one thing', 'I’m', 'easily distracted', ', so I put my phone in another room.'],
      ['set-in-my-ways', 'set in my ways', 'not wanting to change your habits', 'I’ve had the same breakfast for ten years. I’m a bit', 'set in my ways', '.'],
      ['open-minded', 'open-minded', 'ready to listen to new ideas', 'Travelling has made me more', 'open-minded', '.'],
    ],
  },
  {
    id: 'food',
    name: 'Food',
    rows: [
      ['comfort-food', 'comfort food', 'simple food that makes you feel better', 'When I’m ill, rice porridge is my', 'comfort food', '.'],
      ['acquired-taste', 'an acquired taste', 'something you only like after a few tries', 'Shrimp paste is', 'an acquired taste', '.'],
      ['grab-a-bite', 'grab a bite', 'to eat something quickly', 'Shall we', 'grab a bite', 'before the film?'],
      ['sweet-tooth', 'have a sweet tooth', 'to love sweet things', 'I', 'have a sweet tooth', 'and always order dessert.'],
      ['go-easy-on', 'go easy on', 'to use only a little of something', 'Could you', 'go easy on', 'the chilli, please?'],
      ['leftovers', 'leftovers', 'food that is left after a meal', 'We had last night’s', 'leftovers', 'for lunch.'],
      ['packed-with-flavour', 'packed with flavour', 'having a lot of taste', 'The broth looks simple, but it’s', 'packed with flavour', '.'],
      ['a-must-try', 'a must-try', 'a dish or thing you should not miss', 'If you visit Hội An, cao lầu is', 'a must-try', '.'],
      ['hit-the-spot', 'hit the spot', 'to be exactly what you wanted to eat or drink', 'It’s so hot today. That iced coffee really', 'hit the spot', '.'],
      ['a-picky-eater', 'a picky eater', 'someone who dislikes many kinds of food', 'My nephew is', 'a picky eater', ', so we ordered plain rice.'],
      ['whip-up', 'whip up', 'to make a meal quickly and easily', 'Sit down. I’ll', 'whip up', 'some noodles.'],
      ['my-treat', 'my treat', 'I am paying for you', 'Put your wallet away. Lunch is', 'my treat', '.'],
    ],
  },
  {
    id: 'home',
    name: 'Home',
    rows: [
      ['feel-at-home', 'feel at home', 'to feel relaxed, as if you belong', 'It took me a year to', 'feel at home', 'in the city.'],
      ['run-out-of', 'run out of', 'to have none left', 'We’ve', 'run out of', 'milk again.'],
      ['tidy-up', 'tidy up', 'to put everything back in its place', 'I always', 'tidy up', 'before guests arrive.'],
      ['stones-throw', 'a stone’s throw from', 'very close to', 'My flat is', 'a stone’s throw from', 'the river.'],
      ['do-the-chores', 'do the chores', 'to do the regular jobs at home', 'My brother and I', 'do the chores', 'on Sundays.'],
      ['share-a-place', 'share a place', 'to live in the same flat or house', 'I', 'share a place', 'with two friends.'],
      ['cosy', 'cosy', 'small, warm and comfortable', 'The room is tiny, but it’s', 'cosy', '.'],
      ['a-lie-in', 'have a lie-in', 'to stay in bed later than usual', 'On Saturdays I like to', 'have a lie-in', '.'],
      ['on-its-last-legs', 'on its last legs', 'old and about to stop working', 'Our washing machine is', 'on its last legs', '.'],
      ['pop-round', 'pop round', 'to visit someone’s home for a short time', 'Why don’t you', 'pop round', 'for tea later?'],
      ['a-night-in', 'a quiet night in', 'an evening spent relaxing at home', 'I’m tired. I just want', 'a quiet night in', '.'],
      ['put-the-kettle-on', 'put the kettle on', 'to boil water for tea or coffee', 'Come in! I’ll', 'put the kettle on', '.'],
    ],
  },
  {
    id: 'feelings',
    name: 'Feelings',
    rows: [
      ['over-the-moon', 'over the moon', 'extremely happy', 'She was', 'over the moon', 'when she passed her exam.'],
      ['under-the-weather', 'under the weather', 'slightly ill', 'I’m a bit', 'under the weather', 'today, so I’ll stay in.'],
      ['get-on-my-nerves', 'get on my nerves', 'to annoy me', 'Loud phone calls on the bus really', 'get on my nerves', '.'],
      ['homesick', 'homesick', 'sad because you are far from home', 'I felt', 'homesick', 'during my first Tết abroad.'],
      ['burnt-out', 'burnt out', 'exhausted after too much work', 'After months of overtime, he was completely', 'burnt out', '.'],
      ['take-my-mind-off', 'take my mind off', 'to help me stop thinking about something', 'Cooking helps', 'take my mind off', 'work.'],
      ['mixed-feelings', 'have mixed feelings about', 'to be both happy and unhappy about something', 'I', 'have mixed feelings about', 'moving back home.'],
      ['fed-up-with', 'fed up with', 'annoyed because something has gone on too long', 'I’m', 'fed up with', 'this rain.'],
      ['get-cold-feet', 'get cold feet', 'to become too nervous to do what you planned', 'I nearly signed up for the race, but I', 'got cold feet', '.'],
      ['weight-off-my-mind', 'a weight off my mind', 'a relief, because a worry has gone', 'I’ve finally paid it back. That’s', 'a weight off my mind', '.'],
      ['look-on-the-bright-side', 'look on the bright side', 'to find something good in a bad situation', 'We missed the bus, but', 'look on the bright side', ': we can get ice cream.'],
      ['speechless', 'speechless', 'too surprised to say anything', 'The gift left me', 'speechless', '.'],
    ],
  },
  {
    id: 'nature',
    name: 'Nature',
    rows: [
      ['breathtaking', 'breathtaking', 'extremely beautiful', 'The view from the pass is', 'breathtaking', '.'],
      ['off-the-beaten-track', 'off the beaten track', 'far from where most tourists go', 'We stayed in a village that was', 'off the beaten track', '.'],
      ['get-away-from-it-all', 'get away from it all', 'to escape your busy life for a while', 'I go to the mountains to', 'get away from it all', '.'],
      ['crystal-clear', 'crystal clear', 'perfectly clear, like glass', 'The water was', 'crystal clear', 'and we could see the fish.'],
      ['as-far-as-the-eye', 'as far as the eye can see', 'all the way to the horizon', 'There are rice fields', 'as far as the eye can see', '.'],
      ['change-of-scenery', 'a change of scenery', 'a move to a different place, to feel better', 'I’d been in the city too long and needed', 'a change of scenery', '.'],
      ['pour-with-rain', 'pour with rain', 'to rain very heavily', 'It was', 'pouring with rain', 'when we landed.'],
      ['rolling-hills', 'rolling hills', 'many gentle, rounded hills', 'The road winds through', 'rolling hills', 'covered in tea.'],
      ['the-middle-of-nowhere', 'in the middle of nowhere', 'far from any town', 'The bus broke down', 'in the middle of nowhere', '.'],
      ['soak-up-the-sun', 'soak up the sun', 'to relax and enjoy the sunshine', 'We spent the afternoon on the beach,', 'soaking up the sun', '.'],
      ['clear-up', 'clear up', 'when the weather becomes better', 'Let’s wait here until it', 'clears up', '.'],
      ['unspoilt', 'unspoilt', 'still natural, not changed by building or tourism', 'It’s one of the last', 'unspoilt', 'beaches on the coast.'],
    ],
  },
  {
    id: 'travel',
    name: 'Getting around',
    rows: [
      ['stuck-in-traffic', 'stuck in traffic', 'unable to move because of all the cars', 'Sorry I’m late. I was', 'stuck in traffic', '.'],
      ['set-off', 'set off', 'to start a journey', 'We', 'set off', 'at five to see the sunrise.'],
      ['jet-lagged', 'jet-lagged', 'tired after a long flight across time zones', 'I was so', 'jet-lagged', 'that I woke up at three.'],
      ['a-direct-flight', 'a direct flight', 'a flight with no change of plane', 'Is there', 'a direct flight', 'to Huế?'],
      ['travel-light', 'travel light', 'to take very little with you', 'I always', 'travel light', 'and only take one small bag.'],
      ['play-it-by-ear', 'play it by ear', 'to decide as you go, without a plan', 'We haven’t booked anything. We’ll', 'play it by ear', '.'],
      ['get-lost', 'get lost', 'to not know where you are', 'We', 'got lost', 'in the old quarter and found a great café.'],
      ['a-tourist-trap', 'a tourist trap', 'a crowded place that charges visitors too much', 'Don’t eat on that street. It’s', 'a tourist trap', '.'],
      ['see-the-sights', 'see the sights', 'to visit the famous places', 'We only had a day to', 'see the sights', '.'],
      ['on-a-budget', 'on a budget', 'without spending much money', 'It’s an easy country to visit', 'on a budget', '.'],
      ['a-hidden-gem', 'a hidden gem', 'a great place that few people know about', 'That little noodle shop is', 'a hidden gem', '.'],
      ['drop-off', 'drop off', 'to take someone somewhere and leave them there', 'The taxi can', 'drop you off', 'at the station.'],
    ],
  },
]

// cụm từ tự thêm ở bai-tu-them/anh
THEMES.push(...themEn(THEMES.flatMap((t) => t.rows.map((r) => r[0]))))

export const phraseThemes = THEMES.map(({ id, name }) => ({ id, name }))
export const phrases: Phrase[] = THEMES.flatMap((t) =>
  t.rows.map(([id, phrase, meaning, before, gap, after]) => ({ id, theme: t.id, phrase, meaning: meaning[0].toUpperCase() + meaning.slice(1), before, gap, after })),
)
