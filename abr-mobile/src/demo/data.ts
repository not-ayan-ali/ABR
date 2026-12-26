import { Image, ImageSourcePropType } from 'react-native';
import type { Novel, TextAlignment } from '../types';
import { BOOK_CHAPTERS, SHORT_WRITINGS } from './texts';

// Sample content for the preview build. The stories are made up for this purpose.
const cover = (source: ImageSourcePropType) => Image.resolveAssetSource(source).uri;

const novel = (n: number, title: string, author: string, category: string, image: ImageSourcePropType, synopsis: string): Novel => ({
  id: `novel-${n}`,
  title,
  author,
  category,
  synopsis,
  cover_image_url: cover(image),
  age_rating: '13+',
  format: 'serial',
  status: 'published',
  created_at: `2026-12-${20 - n}T09:00:00Z`,
});

const serials = [
  novel(1, 'دھند کے اُس پار', 'نمونہ مصنف', 'Mystery', require('../../assets/demo/cover1.jpg'),
    'پہاڑی قصبے میں ہر سردی ایک رات ایسی آتی ہے جب دھند گھروں کی دہلیز تک پہنچ جاتی ہے۔ اس بار دھند چھٹی تو ڈاک خانے کی میز پر ایک خط پڑا تھا جس پر کل کی تاریخ درج تھی۔'),
  novel(2, 'چائے، بارش اور تم', 'نمونہ مصنف', 'Romance', require('../../assets/demo/cover2.jpg'),
    'ریلوے اسٹیشن کا ایک چھوٹا سا چائے خانہ، ایک لیٹ ہوتی ہوئی ٹرین، اور دو اجنبی جو ہر جمعے ایک ہی میز پر آ بیٹھتے ہیں۔'),
  novel(3, 'پرانی حویلی کا چراغ', 'نمونہ مصنف', 'Historical', require('../../assets/demo/cover3.jpg'),
    'دادی کہتی تھیں کہ حویلی کا چراغ سو برس سے نہیں بجھا۔ جس رات وہ بجھا، اسی رات زینب کو تہہ خانے کا دروازہ کھلا ملا۔'),
  novel(4, 'ستاروں کا نقشہ', 'نمونہ مصنف', 'Fantasy', require('../../assets/demo/cover4.jpg'),
    'ایک ایسی دنیا جہاں ہر بچہ اپنے ستارے کے ساتھ پیدا ہوتا ہے، اور ایک لڑکی جس کے حصے کا آسمان خالی ہے۔'),
];

const book: Novel = {
  ...novel(5, 'آخری چراغ', 'نمونہ مصنف', 'Drama', require('../../assets/demo/cover5.jpg'),
    'دریا کنارے ایک پرانا مینار، جس کا چراغ تین نسلوں سے ایک ہی گھرانا جلاتا آیا ہے۔ یہ پوری کتاب ایک ساتھ، صفحہ بہ صفحہ پڑھی جا سکتی ہے۔'),
  format: 'book',
  created_at: '2026-12-24T09:00:00Z',
};

const shorts: Novel[] = SHORT_WRITINGS.map(({ title, category, synopsis }, index) => ({
  id: `short-${index + 1}`,
  title,
  author: 'نمونہ مصنف',
  category,
  synopsis,
  cover_image_url: null,
  age_rating: null,
  format: 'short',
  status: 'published',
  created_at: `2026-12-2${3 - index}T09:00:00Z`,
}));

export const novels: Novel[] = [book, ...serials, ...shorts];

const LONG_BODY = [
  'صبح ابھی پوری طرح نہیں جاگی تھی۔ کھڑکی کے شیشے پر اوس کی باریک لکیریں تھیں اور گلی میں صرف دودھ والے کی سائیکل کی گھنٹی سنائی دے رہی تھی۔ حمزہ نے کمبل ایک طرف کیا اور دیر تک چھت کو دیکھتا رہا، جیسے رات کا ادھورا خواب وہیں کہیں لٹکا ہوا ہو۔',
  'نیچے باورچی خانے سے امی کی آواز آئی۔ ’’چائے ٹھنڈی ہو رہی ہے۔‘‘ یہ جملہ وہ برسوں سے ہر صبح سنتا آیا تھا، مگر آج اس میں کوئی اور بات بھی تھی، کوئی ایسی بات جو کہی نہیں گئی تھی۔',
  'میز پر چائے کے ساتھ ایک لفافہ رکھا تھا۔ کاغذ پرانا تھا، کنارے زرد پڑ چکے تھے، اور لکھائی ایسی جیسے کسی نے بہت آہستہ آہستہ، ایک ایک حرف سوچ کر لکھا ہو۔ اوپر اس کا نام تھا۔',
  '’’یہ کب آیا؟‘‘ اس نے پوچھا۔',
  'امی نے جواب دینے میں ذرا دیر کی۔ ’’آیا نہیں،‘‘ وہ بولیں، ’’ملا ہے۔ تمہارے ابا کی الماری سے۔‘‘',
  'حمزہ نے لفافہ اٹھایا۔ وہ توقع سے زیادہ بھاری تھا۔ اندر کاغذ کے ساتھ کوئی سخت چیز بھی تھی، شاید کوئی چابی۔ باہر دھند گلی کے موڑ تک آ گئی تھی اور سامنے والے گھر کی بتی ایک دھندلا سا نقطہ رہ گئی تھی۔',
  'اس نے لفافہ کھولا۔ خط صرف تین سطروں کا تھا، مگر تیسری سطر پڑھ کر اس کے ہاتھ رک گئے۔ وہ دوبارہ پہلی سطر پر گیا، پھر تیسری پر۔ الفاظ وہی تھے۔',
  '’’کیا لکھا ہے؟‘‘ امی نے پوچھا۔ ان کی آواز میں سوال کم اور اندیشہ زیادہ تھا۔',
  'اس نے خط تہہ کر کے جیب میں رکھ لیا۔ ’’کچھ نہیں،‘‘ اس نے کہا۔ یہ اس کی زندگی کا پہلا بڑا جھوٹ تھا، اور اسے معلوم تھا کہ آخری نہیں ہوگا۔',
  'جب وہ گھر سے نکلا تو دھند اتنی گہری تھی کہ اپنے ہی قدم کسی اور کے لگتے تھے۔ چابی اس کی مٹھی میں تھی۔ اسے ابھی یہ نہیں معلوم تھا کہ وہ کس دروازے کی ہے، مگر یہ ضرور معلوم تھا کہ کوئی اس دروازے کے پیچھے اس کا انتظار کر رہا ہے۔',
].join('\n');

const SHORT_BODY = 'یہ ایک مختصر قسط ہے جو پوری ایک ہی اسکرین پر آ جاتی ہے۔ ایسی قسط کھلتے ہی ’’پڑھ لیا‘‘ شمار ہوتی ہے۔';

const episodeOf = (parent: Novel, order: number, title: string, body: string, align: TextAlignment) => ({
  id: `${parent.id}-episode-${order}`,
  novel_id: parent.id,
  title,
  order,
  body,
  text_align: align,
  status: 'published',
  published_at: `2026-12-0${order}T09:00:00Z`,
});

const serialEpisodes = serials.flatMap((parent, index) =>
  [1, 2, 3, 4]
    .slice(0, 4 - (index % 2))
    .map((order) => episodeOf(parent, order, `قسط نمبر ${order}`, order === 3 ? SHORT_BODY : LONG_BODY, 'right'))
);

export const episodes = [
  ...serialEpisodes,
  ...BOOK_CHAPTERS.map(({ title, body }, index) => episodeOf(book, index + 1, title, body, 'right')),
  ...SHORT_WRITINGS.map(({ title, body, align }, index) => episodeOf(shorts[index], 1, title, body, align)),
];

export const notifications = [
  { id: 'notice-1', trigger_type: 'new_novel', related_novel_id: 'novel-5', related_episode_id: null, created_at: '2026-12-24T09:00:00Z' },
  { id: 'notice-2', trigger_type: 'new_novel', related_novel_id: 'short-1', related_episode_id: null, created_at: '2026-12-23T09:00:00Z' },
  { id: 'notice-3', trigger_type: 'new_episode', related_novel_id: 'novel-1', related_episode_id: 'novel-1-episode-4', created_at: '2026-12-21T09:00:00Z' },
  { id: 'notice-4', trigger_type: 'new_novel', related_novel_id: 'novel-1', related_episode_id: null, created_at: '2026-12-19T09:00:00Z' },
];

/** Imaginary other readers of each novel. */
export const otherReaders: Record<string, number> = { 'novel-1': 212, 'novel-2': 648, 'novel-3': 175, 'novel-4': 96 };

/** Ratings from imaginary other readers, as [sum, count]. */
export const otherRatings: Record<string, [number, number]> = {
  'novel-1': [565, 120],
  'novel-2': [214, 46],
  'novel-3': [82, 18],
};
