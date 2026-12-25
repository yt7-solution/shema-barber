import type { StaticImageData } from 'next/image';
import lowFadeImg from '@/src/assets/images/style_low_fade_1798230370257.jpg';
import midFadeImg from '@/src/assets/images/style_mid_fade_1798230373092.jpg';
import skinFadeImg from '@/src/assets/images/style_skin_fade_1798230371190.jpg';
import afroShapeImg from '@/src/assets/images/style_afro_shape_1798230373981.jpg';
import wavesImg from '@/src/assets/images/style_waves_1798230372433.jpg';
import beardTrimImg from '@/src/assets/images/style_beard_trim_1798230374685.jpg';

export type BarbershopStyleId =
  | 'low-fade'
  | 'mid-fade'
  | 'skin-fade'
  | 'afro-shape'
  | 'waves'
  | 'beard-trim';

export interface BarbershopStyle {
  id: BarbershopStyleId;
  order: string;
  name: string;
  priceBirr: number;
  tag: 'ናሙና';
  durationMinutes: number;
  shortDescription: string;
  fullDescription: string;
  includes: readonly string[];
  image: StaticImageData;
  imageAlt: string;
  side: 'right' | 'left';
}

export const BARBERSHOP_STYLES: readonly BarbershopStyle[] = [
  {
    id: 'low-fade',
    order: '01',
    name: 'ሎው ፌድ',
    priceBirr: 300,
    tag: 'ናሙና',
    durationMinutes: 40,
    shortDescription: 'ከጆሮ ዝቅ ብሎ የሚጀምር ለስላሳ እና ንጹሕ ሽግግር ያለው ዘመናዊ አቆራረጥ።',
    fullDescription:
      'ከራስ ቅሉ የታችኛው ክፍል ጀምሮ በጥንቃቄ የሚዋሃድ፣ የተፈጥሮ ፀጉርን ከፍታ እና ውበት ጠብቆ የሚያሳይ የክላሲክ ሎው ፌድ አቆራረጥ። ለሥራም ሆነ ለልዩ ቀናት ምርጥ ምርጫ።',
    includes: ['የጭንቅላት ማጠብ', 'በምላጭ የተስተካከለ ላይን አፕ', 'የሞቀ ፎጣ ማጠናቀቂያ'],
    image: lowFadeImg,
    imageAlt: 'ሎው ፌድ ፀጉር አቆራረጥ ያለው ኢትዮጵያዊ ወንድ',
    side: 'right',
  },
  {
    id: 'mid-fade',
    order: '02',
    name: 'ሚድ ፌድ ከላይን አፕ',
    priceBirr: 350,
    tag: 'ናሙና',
    durationMinutes: 45,
    shortDescription: 'ከጭንቅላት መሃል ሚዛናዊ ሽግግርና በስለት የጠራ ግንባር መስመር።',
    fullDescription:
      'በሁለቱም ጎን እኩል እና ጥርት ያለ መካከለኛ ፌድ ከትክክለኛ የግንባር እና የጎን ላይን አፕ ጋር። የፊት ቅርጽዎን በሚገባ የሚያጎላ ዘመናዊ የከተማ መልክ።',
    includes: ['ትክክለኛ የመሃል ፌድ', 'በምላጭ የተቀረጸ ላይን አፕ', 'ቀላል ማሳጅና ዘይት'],
    image: midFadeImg,
    imageAlt: 'ሚድ ፌድ ከላይን አፕ ፀጉር አቆራረጥ ያለው ኢትዮጵያዊ ወንድ',
    side: 'left',
  },
  {
    id: 'skin-fade',
    order: '03',
    name: 'ስኪን ፌድ',
    priceBirr: 400,
    tag: 'ናሙና',
    durationMinutes: 50,
    shortDescription: 'ወደ ቆዳ ሙሉ በሙሉ የሚጠፋ ከፍተኛ ንጽሕና ያለው ሹል አቆራረጥ።',
    fullDescription:
      'በፎይል ሼቨርና በረቀቀ መቀስ ሽግግር ወደ ቆዳ የሚጠፋ፣ ከላይ ካለው የተፈጥሮ ኩርል ፀጉር ጋር ድንቅ ንጽጽር የሚፈጥር ፕሪሚየም ስኪን ፌድ።',
    includes: ['ፎይል ሼቨር ማጠናቀቂያ', 'የግንባርና የጆሮ መስመር', 'ለስላሳ አፍተር ሼቭ'],
    image: skinFadeImg,
    imageAlt: 'ስኪን ፌድ ፀጉር አቆራረጥ ያለው ኢትዮጵያዊ ወንድ',
    side: 'right',
  },
  {
    id: 'afro-shape',
    order: '04',
    name: 'አፍሮ ማስተካከል',
    priceBirr: 350,
    tag: 'ናሙና',
    durationMinutes: 45,
    shortDescription: 'የተፈጥሮ አፍሮ ቅርጽን ሚዛናዊ አድርጎ መቅረጽና ጠርዞቹን ማጽዳት።',
    fullDescription:
      'የኢትዮጵያዊ የተፈጥሮ ፀጉርን ብዛትና ጤና ሳይጎዳ በክብና ንጹሕ ቅርጽ የሚያስተካክል፣ የጎን ፀጉርና ጠርዞችን በጥንቃቄ የሚያጸዳ ልዩ አገልግሎት።',
    includes: ['የእርጥበት እንክብካቤ', 'በመቀስ የተመጣጠነ ቅርጽ', 'የጎን ቴፐርና መስመር'],
    image: afroShapeImg,
    imageAlt: 'አፍሮ ማስተካከል ፀጉር አቆራረጥ ያለው ኢትዮጵያዊ ወንድ',
    side: 'left',
  },
  {
    id: 'waves',
    order: '05',
    name: 'ዌቭስ',
    priceBirr: 250,
    tag: 'ናሙና',
    durationMinutes: 35,
    shortDescription: 'በጥርት የሚታዩ ሞገድ መስመሮችን ጠብቆ አጭርና አንጸባራቂ ማስተካከል።',
    fullDescription:
      'የ360 ዲግሪ ዌቭስ ቅርጽን ሳያበላሽ በአንድ እኩል ርዝመት የሚቆረጥ፣ ከታች ንጹሕ ቴፐር እና የሚያብረቀርቅ የጠርዝ መስመር ያለው ውብ ስታይል።',
    includes: ['እኩል የዌቭስ አቆራረጥ', 'የተፈጥሮ ዘይትና ብሩሽ', 'ጥርት ያለ ላይን አፕ'],
    image: wavesImg,
    imageAlt: 'ዌቭስ ፀጉር አቆራረጥ ያለው ኢትዮጵያዊ ወንድ',
    side: 'right',
  },
  {
    id: 'beard-trim',
    order: '06',
    name: 'ጢም ማስተካከል',
    priceBirr: 150,
    tag: 'ናሙና',
    durationMinutes: 25,
    shortDescription: 'በሞቀ ፎጣ እና በምላጭ የተቀረጸ ንጹሕና ሚዛናዊ ጢም ማስተካከል።',
    fullDescription:
      'ከፊትዎ ቅርጽ ጋር የሚስማማ የጢም መስመር፣ የጕንጭና የአንገት ጽዳት፣ እንዲሁም የሞቀ ፎጣና የተፈጥሮ ጢም ዘይት እንክብካቤን ያካተተ።',
    includes: ['የሞቀ ፎጣ ዝግጅት', 'የጕንጭና የአንገት መስመር', 'የጢም ዘይትና ማሳጅ'],
    image: beardTrimImg,
    imageAlt: 'ጢም ማስተካከል ያለው ኢትዮጵያዊ ወንድ',
    side: 'left',
  },
] as const;

export const CARD_SCROLL_START = 0.3;
export const CARD_SCROLL_END = 0.85;

export function getActiveFloatingStyleIndex(progress: number): number {
  if (progress < CARD_SCROLL_START || progress > CARD_SCROLL_END) {
    return -1;
  }
  const span = CARD_SCROLL_END - CARD_SCROLL_START;
  const normalized = (progress - CARD_SCROLL_START) / span;
  const idx = Math.floor(normalized * BARBERSHOP_STYLES.length);
  return Math.min(Math.max(idx, 0), BARBERSHOP_STYLES.length - 1);
}
