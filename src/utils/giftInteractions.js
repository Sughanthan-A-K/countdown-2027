// Interactive gift experiences & heartfelt positive 2027 letters/blessings

export const LETTER_GIFT_IDS = [20, 40, 41, 93]; // Greeting Card, Journal, Novel, Bookmark
export const MUSIC_GIFT_IDS = [19, 22, 36, 37, 63]; // Earbuds, Vinyl, Ukulele, Music Box, Speaker
export const SNOW_GLOBE_IDS = [11]; // Mini Snow Globe
export const TICKET_PASS_IDS = [75, 76, 77, 99]; // Movie Tickets, Theme Park, Cabin, Fireworks Ticket
export const WISH_STAR_IDS = [50, 98, 100]; // Compass, Clover, Golden Wish Star

export const POSITIVE_2027_LETTERS = [
  {
    title: 'Dear Friend,',
    body: 'Every quiet effort you made in 2026 has been planting seeds for something wonderful. In 2027, may unexpected doors swing open, may your mornings feel light and hopeful, and may your heart always find reasons to smile.',
    sign: 'With warmth, Santa',
  },
  {
    title: 'A Note for Your 2027,',
    body: 'You are stronger, wiser, and kinder than you realize. Leave every heavy worry behind with this December snow — 2027 is bringing calm strength, bright friendships, bold wins, and dreams that finally feel real.',
    sign: 'Keep shining',
  },
  {
    title: 'Golden Wishes Ahead,',
    body: 'Good things take time, and your best chapter is unfolding right on schedule. May 2027 bless you with good health, peaceful sleep, genuine laughter, and moments so happy you wish you could pause time.',
    sign: 'Merry Christmas & Happy 2027',
  },
  {
    title: 'Just for You,',
    body: 'Whatever you hoped for quietly this year, hold onto it with faith. The coming year carries fresh energy, gentle second chances, and joyful surprises waiting just around the corner for you.',
    sign: 'Always rooting for you',
  },
];

export const WISH_BLESSINGS_2027 = [
  '2027 brings you unstoppable peace, vibrant health, and big proud milestones!',
  'Every dream you write down this winter starts blooming in 2027!',
  'May laughter fill your rooms, luck walk beside you, and joy surprise you daily!',
  'You are walking into your brightest, calmest, and most rewarding year yet!',
];

export function getGiftInteractionKind(giftId) {
  if (LETTER_GIFT_IDS.includes(giftId)) return 'letter';
  if (SNOW_GLOBE_IDS.includes(giftId)) return 'snowglobe';
  if (MUSIC_GIFT_IDS.includes(giftId)) return 'music';
  if (TICKET_PASS_IDS.includes(giftId)) return 'ticket';
  if (WISH_STAR_IDS.includes(giftId)) return 'wish';
  return 'note';
}
