import type { ImageKey } from '../config/images';

export type CardLayout = 'hero' | 'collage' | 'portrait' | 'framed' | 'cake' | 'finale';

export interface Polaroid {
  image: ImageKey;
  caption: string;
}

export interface CardTheme {
  /** Full background gradient for the card */
  bg: string;
  /** Accent colour (gold / rose) */
  accent: string;
  /** Ink colour for text */
  ink: string;
}

export interface BirthdayCardData {
  id: number;
  /** Two-digit card number, e.g. "01" */
  number: string;
  layout: CardLayout;
  theme: CardTheme;
  heading: string;
  paragraphs: string[];
  image: ImageKey;
  imageAlt: string;
  /** Script-style closing line */
  footnote?: string;
  /** Small instruction shown on the first card */
  instruction?: string;
  /** Only for the polaroid collage card */
  polaroids?: Polaroid[];
}

/**
 * All six birthday cards — messages, photos and themes live here
 * so they can be edited in one place.
 */
export const birthdayCards: BirthdayCardData[] = [
  {
    id: 1,
    number: '01',
    layout: 'hero',
    theme: {
      bg: 'linear-gradient(155deg, #F6DCE5 0%, #FBEFE9 55%, #FFF9F2 100%)',
      accent: '#D6B477',
      ink: '#59445F',
    },
    heading: 'Happy Birthday, Neetu! ❤️',
    paragraphs: [
      "Aaj ka din thoda extra special hai, because it's all about you!",
      'May your smile always shine, your dreams keep growing, and life surprise you with countless beautiful moments.',
      'You deserve all the happiness in the world. Keep being the wonderful person you are!',
    ],
    image: 'traditional',
    imageAlt: 'Neetu in a beautiful red saree',
    footnote: 'Hamesha muskurate raho ✨',
    instruction: 'Swipe to discover your birthday surprises',
  },
  {
    id: 2,
    number: '02',
    layout: 'collage',
    theme: {
      bg: 'linear-gradient(160deg, #E9E1F5 0%, #F4EFFA 50%, #FFF9F2 100%)',
      accent: '#C47B9C',
      ink: '#59445F',
    },
    heading: "There's Something Special About You ✨",
    paragraphs: [
      "Kuch log naturally hi special hote hain, and you're one of them.",
      'Your smile, your way of talking, your little expressions and the way you make ordinary moments beautiful.',
      'Never change that beautiful part of yourself. The world needs more people like you.',
    ],
    image: 'casual',
    imageAlt: 'Neetu smiling casually',
    polaroids: [
      { image: 'casual', caption: 'just being you 💗' },
      { image: 'cool', caption: 'effortless cool 😎' },
      { image: 'evening', caption: 'golden evenings ✨' },
    ],
    footnote: '— exactly the way you are',
  },
  {
    id: 3,
    number: '03',
    layout: 'portrait',
    theme: {
      bg: 'linear-gradient(150deg, #FFF9F2 0%, #FDF3EC 55%, #F6DCE5 100%)',
      accent: '#C47B9C',
      ink: '#59445F',
    },
    heading: 'You Are Truly One of a Kind.',
    paragraphs: [
      'I hope you always realise how amazing you are.',
      'Tumhari kindness, tumhara confidence, tumhari smile aur tumhara beautiful heart… these little things make you who you are.',
      'Always believe in yourself, because you are capable of achieving so much more than you imagine.',
    ],
    image: 'portrait',
    imageAlt: 'Neetu relaxing at a café',
    footnote: 'Believe in you, always.',
  },
  {
    id: 4,
    number: '04',
    layout: 'framed',
    theme: {
      bg: 'linear-gradient(160deg, #E9E1F5 0%, #F6E9F1 55%, #F6DCE5 100%)',
      accent: '#D6B477',
      ink: '#59445F',
    },
    heading: 'A Million Little Wishes For You 🌷',
    paragraphs: [
      'I wish you a life full of happiness that never fades, success that makes you proud, peace that keeps your heart calm, people who genuinely value you, and opportunities that take you closer to your dreams.',
      'May every new chapter of your life be more beautiful than the last.',
    ],
    image: 'dreamy',
    imageAlt: 'Neetu in a pink saree under fairy lights',
    footnote: 'One wish at a time 🌷',
  },
  {
    id: 5,
    number: '05',
    layout: 'cake',
    theme: {
      bg: 'linear-gradient(155deg, #F6DCE5 0%, #FBEDE4 50%, #FFF6EC 100%)',
      accent: '#D6B477',
      ink: '#59445F',
    },
    heading: 'Make A Wish, Birthday Girl! 🎂',
    paragraphs: [
      'Aaj saari wishes sirf tumhare naam!',
      'Keep dreaming big, keep laughing loudly, keep enjoying the little things, and never let life take away your beautiful spark.',
      "Here's to new adventures, unforgettable moments and another amazing year of being YOU!",
    ],
    image: 'cake',
    imageAlt: 'Neetu with her birthday cake',
    footnote: 'Make it a good one ✨',
  },
  {
    id: 6,
    number: '06',
    layout: 'finale',
    theme: {
      bg: 'linear-gradient(155deg, #FFF9F2 0%, #F9EDF3 55%, #F6DCE5 100%)',
      accent: '#D6B477',
      ink: '#59445F',
    },
    heading: 'Always Stay This Wonderful, Neetu! 💗',
    paragraphs: [
      'Life mein kitne bhi changes aayein, I hope you never stop smiling and never stop believing in yourself.',
      "You're not just someone I know, you're someone I genuinely wish the best for, always.",
      'Thank you for being you. Stay happy, stay blessed and keep shining.',
      'Once again, happiest birthday, Neetu!',
      'With lots of good wishes and a little extra care. ❤️',
    ],
    image: 'smile',
    imageAlt: 'Neetu smiling',
  },
];

export const totalCards = birthdayCards.length;
