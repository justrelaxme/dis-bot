import {
  collapseRepeatedChars,
  deLeet,
  flipKeyboardLayout,
  isFuzzyTextClose,
  resolveMusicEntitiesYandex,
  transliterateLatToRu,
  transliterateRuToLat,
} from './games/smart-search.js';
import { KRILLION_PROMPTS_BY_ID } from './krillion-data.js';
import { matchesPromptConstraint } from './krillion-procedural.js';

export interface WikiVerificationResult {
  readonly verified: boolean;
  readonly canonical: string;
  readonly summary: string;
  readonly tier: 'deep_cut' | 'krillion';
}

export interface WikiCategoryRule {
  /** Ключевые слова (в нижнем регистре, с ё->е), хотя бы одно должно встретиться в заголовке/сниппете. */
  readonly keywords: readonly string[];
  /** Контекстная подсказка для повторного поиска (например, чтобы «Иж» сразу нашёл «Иж (автомобили)»). */
  readonly searchHint: string;
  /** Если задано — хотя бы одно из этих слов также обязательно должно присутствовать (защита от ложных срабатываний). */
  readonly mustAlsoContain?: readonly string[];
  /** Слова-исключения в заголовке (если нет явного совпадения с доменом). */
  readonly excludeTitleKeywords?: readonly string[];
  /** Разрешить fallback в английскую Википедию (актуально для игр, IT, брендов, музыки). */
  readonly allowEnFallback?: boolean;
  /** Английская поисковая подсказка для EN Wikipedia. */
  readonly enSearchHint?: string;
}

const WIKI_TIMEOUT_MS = 2000;
const WIKI_CACHE_TTL_MS = 24 * 60 * 60_000;
const WIKI_CACHE_MAX_ENTRIES = 2000;
const MUSIC_WIKI_RULE_IDS = new Set(['rapper-artist', 'rock-band', 'composer']);

interface CacheEntry {
  readonly value: WikiVerificationResult | null;
  readonly expiresAtMs: number;
}

const wikiCache = new Map<string, CacheEntry>();

export function clearWikiCache(): void {
  wikiCache.clear();
}

const GENERIC_STOPWORDS = new Set([
  'да', 'нет', 'ок', 'тест', 'test', 'qwerty', 'asdf', 'игра', 'фильм', 'город', 'страна',
  'машина', 'автомобиль', 'человек', 'река', 'море', 'гора', 'сыр', 'фрукт', 'овощ', 'слово',
  'музыка', 'песня', 'группа', 'герой', 'персонаж', 'предмет', 'животное', 'птица', 'рыба',
  'дерево', 'растение', 'насекомое', 'оружие', 'спорт', 'валюта', 'бренд', 'фирма', 'не знаю',
  'хз', 'абракадабра', 'несуществующий', 'несуществующая', 'ничего', 'пропуск', 'none', 'null',
]);

/** Правила подтверждения через Википедию для каждого ID темы Krillion. */
export const WIKI_CATEGORY_RULES: Readonly<Record<string, WikiCategoryRule>> = {
  // ── Классика: География ──
  'eu-country': {
    keywords: ['государство', 'страна', 'республика', 'королевство', 'княжество', 'country', 'sovereign state'],
    mustAlsoContain: ['европ', 'europe'],
    searchHint: 'государство Европа',
  },
  'asia-country': {
    keywords: ['государство', 'страна', 'республика', 'королевство', 'султанат', 'эмират', 'country', 'sovereign state'],
    mustAlsoContain: ['азии', 'азия', 'азиат', 'ближнем востоке', 'asia'],
    searchHint: 'государство Азия',
  },
  'africa-country': {
    keywords: ['государство', 'страна', 'республика', 'королевство', 'country', 'sovereign state'],
    mustAlsoContain: ['африк', 'africa'],
    searchHint: 'государство Африка',
  },
  'world-capital': {
    keywords: ['столица', 'capital'],
    searchHint: 'столица город',
  },
  'world-river': {
    keywords: ['река', 'приток', 'river'],
    searchHint: 'река',
  },
  'world-currency': {
    keywords: ['валюта', 'денежная единица', 'currency'],
    searchHint: 'валюта денежная единица',
  },
  'us-state': {
    keywords: ['штат', 'state'],
    mustAlsoContain: ['сша', 'соединенных штатов', 'united states', 'u.s. state'],
    searchHint: 'штат США',
  },
  'sea-ocean': {
    keywords: ['море', 'океан', 'залив', 'sea', 'ocean'],
    searchHint: 'море география',
  },
  'world-island': {
    keywords: ['остров', 'архипелаг', 'атолл', 'island'],
    searchHint: 'остров',
  },
  'ru-city': {
    keywords: ['город', 'city', 'town'],
    mustAlsoContain: ['росси', 'рф', 'russia'],
    searchHint: 'город Россия',
  },
  'mountain-peak': {
    keywords: ['гора', 'вершина', 'вулкан', 'горный хребет', 'горная система', 'пик', 'mountain', 'volcano', 'peak'],
    searchHint: 'гора вершина',
  },
  'desert-world': {
    keywords: ['пустыня', 'пустын', 'солончак', 'пески', 'desert'],
    searchHint: 'пустыня',
  },

  // ── Классика: Еда, напитки, бренды, быт, спорт ──
  'fruit-berry': {
    keywords: ['фрукт', 'плод', 'ягода', 'растение', 'цитрус', 'дерево', 'fruit', 'berry'],
    searchHint: 'фрукт плод ягода',
  },
  'vegetable': {
    keywords: ['овощ', 'корнеплод', 'растение', 'травянистое', 'зелень', 'капуст', 'vegetable'],
    searchHint: 'овощ растение',
  },
  'cheese': {
    keywords: ['сыр ', 'сыра', 'сыры', 'сыров', 'сырный', 'сычужн', 'cheese'],
    searchHint: 'сыр сорт',
  },
  'world-dish': {
    keywords: ['блюдо', 'кухн', 'суп', 'пирог', 'закуска', 'еда', 'dish', 'cuisine'],
    searchHint: 'блюдо кухня',
  },
  'spice-herb': {
    keywords: ['пряност', 'специ', 'приправ', 'трава', 'растение', 'spice', 'herb'],
    searchHint: 'пряность специя',
  },
  'dessert-sweet': {
    keywords: ['десерт', 'сладост', 'торт', 'пирожное', 'конфет', 'выпечка', 'кондитер', 'dessert', 'pastry', 'confection'],
    searchHint: 'десерт сладость',
  },
  'cocktail-drink': {
    keywords: ['коктейл', 'напиток', 'ликер', 'алкоголь', 'чай', 'кофе', 'cocktail', 'drink', 'beverage'],
    searchHint: 'коктейль напиток',
  },
  'car-brand': {
    keywords: ['автомоб', 'автозавод', 'автопроизвод', 'марка', 'машин', 'грузовик', 'автобус', 'автоконцерн', 'vehicle', 'car manufacturer', 'automobile', 'marque', 'automaker'],
    searchHint: 'автомобиль марка',
    allowEnFallback: true,
    enSearchHint: 'car manufacturer marque',
  },
  'brand-tech': {
    keywords: ['электроник', 'смартфон', 'техник', 'компьютер', 'производитель', 'корпораци', 'бренд', 'гаджет', 'аудио', 'electronics', 'technology company', 'manufacturer'],
    searchHint: 'компания электроника бренд',
    allowEnFallback: true,
    enSearchHint: 'electronics company brand',
  },
  'brand-clothes': {
    keywords: ['одежд', 'обув', 'кроссовк', 'модн', 'дом моды', 'бренд', 'fashion', 'clothing', 'apparel', 'footwear'],
    searchHint: 'бренд одежда мода',
    allowEnFallback: true,
    enSearchHint: 'clothing fashion brand',
  },
  'sport': {
    keywords: ['вид спорта', 'спортивная игра', 'единоборств', 'олимпийск', 'спорт', 'sport'],
    searchHint: 'вид спорта',
  },
  'football-club': {
    keywords: ['футбольный клуб', 'фк ', 'футбольная команда', 'football club', 'soccer club'],
    searchHint: 'футбольный клуб',
    allowEnFallback: true,
    enSearchHint: 'football club',
  },
  'board-game': {
    keywords: ['настольная игра', 'карточная игра', 'логическая игра', 'board game', 'card game'],
    searchHint: 'настольная игра',
    allowEnFallback: true,
    enSearchHint: 'board game',
  },
  'color-shade': {
    keywords: ['цвет', 'оттенок', 'краска', 'пигмент', 'color', 'colour', 'shade'],
    searchHint: 'цвет оттенок',
  },
  'world-language': {
    keywords: ['язык', 'наречие', 'диалект', 'language'],
    searchHint: 'язык лингвистика',
  },
  'profession': {
    keywords: ['профессия', 'специальность', 'должность', 'специалист', 'ремесло', 'occupation', 'profession'],
    searchHint: 'профессия',
  },
  'social-app': {
    keywords: ['социальная сеть', 'мессенджер', 'сервис', 'платформа', 'приложение', 'веб-сайт', 'сайт', 'форум', 'видеохостинг', 'social networking', 'messaging', 'web service'],
    searchHint: 'мессенджер соцсеть сервис',
    allowEnFallback: true,
    enSearchHint: 'social network app service',
  },
  'medieval-weapon': {
    keywords: ['оружие', 'меч', 'клинок', 'топор', 'копье', 'кинжал', 'сабля', 'лук', 'арбалет', 'булава', 'weapon', 'sword', 'polearm', 'dagger'],
    searchHint: 'холодное оружие',
  },
  'school-subject': {
    keywords: ['наука', 'дисциплина', 'раздел', 'предмет', 'учение', 'область знаний', 'изучающая', 'science', 'discipline', 'study of'],
    searchHint: 'наука дисциплина',
  },
  'weather-phenomenon': {
    keywords: ['атмосферн', 'погодн', 'природн', 'явление', 'оптическ', 'ветер', 'облак', 'осадк', 'шторм', 'циклон', 'молния', 'weather', 'meteorological', 'phenomenon'],
    searchHint: 'природное явление погода',
  },

  // ── Наука и природа ──
  'chem-element': {
    keywords: ['химический элемент', 'периодической системы', 'металл', 'газ', 'chemical element'],
    searchHint: 'химический элемент',
  },
  'space-body': {
    keywords: ['планета', 'спутник', 'астероид', 'карликовая планета', 'солнечной системы', 'planet', 'moon of'],
    searchHint: 'планета спутник Солнечная система',
  },
  'mammal': {
    keywords: ['млекопитающ', 'животное', 'хищн', 'грызун', 'примат', 'копытн', 'сумчат', 'вид из рода', 'mammal'],
    searchHint: 'животное млекопитающее',
  },
  'dog-breed': {
    keywords: ['порода собак', 'собак', 'dog breed'],
    searchHint: 'порода собак',
  },
  'cat-breed': {
    keywords: ['порода кошек', 'кошек', 'кошка', 'cat breed'],
    searchHint: 'порода кошек',
  },
  'dinosaur': {
    keywords: ['динозавр', 'ящер', 'птерозавр', 'плезиозавр', 'вымерш', 'мелов', 'юрск', 'триас', 'dinosaur'],
    searchHint: 'динозавр',
  },
  'bird': {
    keywords: ['птиц', 'пернат', 'воробьинообразн', 'соколообразн', 'гусеобразн', 'журавлеобразн', 'ржанкообразн', 'курообразн', 'bird'],
    searchHint: 'птица вид',
  },
  'sea-creature': {
    keywords: ['морск', 'океан', 'рыб', 'моллюск', 'кит', 'акул', 'ракообразн', 'коралл', 'медуз', 'marine', 'sea', 'fish'],
    searchHint: 'морское животное рыба',
  },
  'human-bone-organ': {
    keywords: ['орган', 'кость', 'мышца', 'железа', 'артерия', 'нерв', 'анатом', 'человека', 'bone', 'organ', 'anatomy'],
    searchHint: 'анатомия человека орган кость',
  },
  'constellation': {
    keywords: ['созвездие', 'constellation'],
    searchHint: 'созвездие',
  },
  'gem-mineral': {
    keywords: ['минерал', 'драгоценный камень', 'самоцвет', 'порода', 'кристалл', 'mineral', 'gemstone'],
    searchHint: 'минерал камень',
  },
  'tree-plant': {
    keywords: ['дерево', 'растение', 'кустарник', 'цветок', 'трава', 'род растений', 'вид растений', 'tree', 'plant', 'flower'],
    searchHint: 'растение дерево',
  },
  'insect-bug': {
    keywords: ['насеком', 'жук', 'бабочк', 'паук', 'паукообразн', 'мурав', 'пчел', 'шмел', 'оса ', 'осы ', 'муха', 'мухи', 'стрекоз', 'клоп', 'членистоног', 'insect', 'spider', 'beetle'],
    searchHint: 'насекомое паук',
  },
  'reptile-amphibian': {
    keywords: ['пресмыкающ', 'рептили', 'змея', 'ящериц', 'черепах', 'крокодил', 'земноводн', 'амфиби', 'лягушк', 'жаб', 'саламандр', 'тритон', 'reptile', 'amphibian', 'snake', 'lizard', 'frog'],
    searchHint: 'рептилия змея ящерица лягушка',
  },
  'freshwater-fish': {
    keywords: ['рыба', 'рыб', 'пресноводн', 'речн', 'озерн', 'аквариумн', 'карпов', 'лососев', 'окунев', 'fish', 'freshwater'],
    searchHint: 'пресноводная рыба',
  },
  'phobia-name': {
    keywords: ['фобия', 'боязнь', 'страх', 'phobia', 'fear of'],
    searchHint: 'фобия страх',
  },
  'invention': {
    keywords: ['изобретен', 'устройств', 'прибор', 'аппарат', 'механизм', 'технология', 'машина', 'инструмент', 'invention', 'device'],
    searchHint: 'изобретение устройство',
  },

  // ── Кино, музыка и культура ──
  'greek-myth': {
    keywords: ['древнегреческ', 'мифолог', 'бог', 'богиня', 'герой', 'титан', 'нимфа', 'чудовищ', 'greek mythology'],
    mustAlsoContain: ['греч', 'олимп', 'троя', 'greek'],
    searchHint: 'древнегреческая мифология',
  },
  'norse-myth': {
    keywords: ['скандинавск', 'германо-скандинавск', 'мифолог', 'асгард', 'бог', 'великан', 'norse mythology'],
    mustAlsoContain: ['скандинав', 'германо', 'norse'],
    searchHint: 'скандинавская мифология',
  },
  'mythical-creature': {
    keywords: ['мифическ', 'мифолог', 'фольклор', 'существ', 'чудовищ', 'дух', 'демон', 'сказочн', 'легендарн', 'mythical', 'mythological', 'folklore', 'creature'],
    searchHint: 'мифическое существо фольклор',
  },
  'anime': {
    keywords: ['аниме', 'манга', 'anime', 'manga'],
    searchHint: 'аниме',
    allowEnFallback: true,
    enSearchHint: 'anime',
  },
  'musical-instrument': {
    keywords: ['музыкальный инструмент', 'инструмент', 'струнн', 'духов', 'ударн', 'клавишн', 'musical instrument'],
    searchHint: 'музыкальный инструмент',
  },
  'music-genre': {
    keywords: ['музыкальный жанр', 'жанр', 'поджанр', 'направление в музыке', 'стиль музыки', 'music genre', 'subgenre'],
    searchHint: 'музыкальный жанр',
  },
  'composer': {
    keywords: ['композитор', 'музыкант', 'дирижер', 'саундтрек', 'composer'],
    searchHint: 'композитор',
  },
  'rock-band': {
    keywords: ['рок-групп', 'метал-групп', 'панк-групп', 'группа', 'музыкальный коллектив', 'рок-коллектив', 'rock band', 'metal band', 'punk band'],
    searchHint: 'рок группа',
    allowEnFallback: true,
    enSearchHint: 'rock metal band',
  },
  'rapper-artist': {
    keywords: ['рэпер', 'хип-хоп', 'певец', 'певица', 'музыкант', 'исполнитель', 'поп-', 'rapper', 'singer', 'musician', 'hip hop'],
    searchHint: 'рэпер певец музыкант',
    allowEnFallback: true,
    enSearchHint: 'rapper singer',
  },
  'superhero': {
    keywords: ['супергерой', 'персонаж', 'комикс', 'marvel', 'dc comics', 'superhero'],
    mustAlsoContain: ['marvel', 'dc comics', 'марвел', 'комикс', 'супергеро', 'superhero'],
    searchHint: 'супергерой комиксы Marvel DC',
    allowEnFallback: true,
    enSearchHint: 'superhero Marvel DC',
  },
  'supervillain': {
    keywords: ['суперзлодей', 'злодей', 'антагонист', 'персонаж', 'комикс', 'supervillain', 'villain'],
    searchHint: 'суперзлодей комиксы кино',
    allowEnFallback: true,
    enSearchHint: 'supervillain',
  },
  'movie-classic': {
    keywords: ['фильм', 'кинокартина', 'триллер', 'драма', 'комедия', 'боевик', 'фантастик', 'film', 'movie'],
    searchHint: 'фильм кино',
    allowEnFallback: true,
    enSearchHint: 'film',
  },
  'horror-movie': {
    keywords: ['фильм ужасов', 'хоррор', 'слэшер', 'ужасы', 'триллер', 'horror film', 'slasher'],
    searchHint: 'фильм ужасов',
    allowEnFallback: true,
    enSearchHint: 'horror film',
  },
  'soviet-movie': {
    keywords: ['фильм', 'мультфильм', 'комедия', 'драма', 'кинокартина', 'мультипликацион'],
    mustAlsoContain: ['советск', 'ссср', 'союзмультфильм', 'мосфильм', 'ленфильм', 'soviet'],
    searchHint: 'советский фильм мультфильм СССР',
  },
  'tv-series': {
    keywords: ['телесериал', 'сериал', 'ситком', 'мини-сериал', 'television series', 'tv series'],
    searchHint: 'сериал телесериал',
    allowEnFallback: true,
    enSearchHint: 'television series',
  },
  'pixar-disney': {
    keywords: ['мультфильм', 'анимационный фильм', 'animated film'],
    mustAlsoContain: ['disney', 'дисней', 'pixar', 'пиксар', 'dreamworks', 'дримворкс', 'illumination', 'мультфильм'],
    searchHint: 'мультфильм Disney Pixar DreamWorks',
  },
  'cartoon-series': {
    keywords: ['мультсериал', 'анимационный сериал', 'animated series', 'animated television'],
    searchHint: 'мультсериал',
    allowEnFallback: true,
    enSearchHint: 'animated series',
  },
  'writer': {
    keywords: ['писатель', 'поэт', 'драматург', 'романист', 'прозаик', 'автор', 'writer', 'author', 'poet', 'novelist'],
    searchHint: 'писатель поэт',
  },
  'artist': {
    keywords: ['художник', 'живописец', 'скульптор', 'график', 'мастер', 'painter', 'artist'],
    searchHint: 'художник живописец',
  },
  'actor-star': {
    keywords: ['актер', 'актриса', 'киноактер', 'actor', 'actress'],
    searchHint: 'актер актриса кино',
    allowEnFallback: true,
    enSearchHint: 'actor actress',
  },
  'historical-figure': {
    keywords: ['правитель', 'царь', 'император', 'король', 'полководец', 'ученый', 'философ', 'политик', 'князь', 'императрица', 'историческ', 'революционер', 'мореплаватель', 'античн', 'средневеков', 'до н. э.'],
    searchHint: 'историческая личность',
  },
  'harry-potter': {
    keywords: ['персонаж', 'волшебник', 'волшебница', 'профессор', 'хогвартс', 'character'],
    mustAlsoContain: ['гарри поттер', 'роулинг', 'хогвартс', 'harry potter'],
    searchHint: 'Гарри Поттер персонаж',
    allowEnFallback: true,
    enSearchHint: 'Harry Potter character',
  },
  'lotr-char': {
    keywords: ['персонаж', 'герой', 'эльф', 'гном', 'хоббит', 'король', 'маг', 'character'],
    mustAlsoContain: ['властелин колец', 'толкин', 'средизем', 'хоббит', 'lord of the rings', 'tolkien'],
    searchHint: 'Властелин колец персонаж',
    allowEnFallback: true,
    enSearchHint: 'Tolkien character',
  },
  'star-wars': {
    keywords: ['персонаж', 'джедай', 'ситх', 'дроид', 'герой', 'антагонист', 'character'],
    mustAlsoContain: ['звездных войн', 'звездные войны', 'star wars'],
    searchHint: 'Звездные войны персонаж',
    allowEnFallback: true,
    enSearchHint: 'Star Wars character',
  },
  'internet-meme': {
    keywords: ['интернет-мем', 'мем', 'вирусн', 'флешмоб', 'макрос', 'internet meme', 'meme'],
    searchHint: 'интернет-мем',
    allowEnFallback: true,
    enSearchHint: 'internet meme',
  },

  // ── Гейминг ──
  'dota2-hero': {
    keywords: ['герой', 'персонаж', 'hero', 'character'],
    mustAlsoContain: ['dota 2', 'дота 2', 'dota'],
    searchHint: 'Dota 2 герой',
    allowEnFallback: true,
    enSearchHint: 'Dota 2 hero',
  },
  'dota2-item': {
    keywords: ['предмет', 'артефакт', 'item'],
    mustAlsoContain: ['dota 2', 'дота 2', 'dota'],
    searchHint: 'Dota 2 предмет',
    allowEnFallback: true,
    enSearchHint: 'Dota 2 item',
  },
  'deadlock-hero': {
    keywords: ['герой', 'персонаж', 'hero'],
    mustAlsoContain: ['deadlock', 'valve'],
    searchHint: 'Deadlock Valve герой',
    allowEnFallback: true,
    enSearchHint: 'Deadlock Valve hero',
  },
  'genshin-char': {
    keywords: ['персонаж', 'герой', 'character'],
    mustAlsoContain: ['genshin impact', 'геншин'],
    searchHint: 'Genshin Impact персонаж',
    allowEnFallback: true,
    enSearchHint: 'Genshin Impact character',
  },
  'genshin-artifact-set': {
    keywords: ['артефакт', 'набор', 'сет', 'artifact'],
    mustAlsoContain: ['genshin impact', 'геншин'],
    searchHint: 'Genshin Impact артефакт',
    allowEnFallback: true,
    enSearchHint: 'Genshin Impact artifact',
  },
  'valorant-agent': {
    keywords: ['агент', 'персонаж', 'agent'],
    mustAlsoContain: ['valorant'],
    searchHint: 'Valorant агент',
    allowEnFallback: true,
    enSearchHint: 'Valorant agent',
  },
  'cs-map': {
    keywords: ['карта', 'локация', 'map'],
    mustAlsoContain: ['counter-strike', 'cs:go', 'cs2'],
    searchHint: 'Counter-Strike карта',
    allowEnFallback: true,
    enSearchHint: 'Counter-Strike map',
  },
  'cs-weapon': {
    keywords: ['оружие', 'винтовка', 'пистолет', 'автомат', 'дробовик', 'weapon', 'rifle', 'pistol'],
    mustAlsoContain: ['counter-strike', 'cs:go', 'cs2', 'винтовка', 'пистолет', 'автомат', 'пулемет'],
    searchHint: 'оружие Counter-Strike',
    allowEnFallback: true,
    enSearchHint: 'Counter-Strike weapon',
  },
  'indie-game': {
    keywords: ['инди-игр', 'компьютерная игра', 'видеоигр', 'рогалик', 'платформер', 'indie', 'video game'],
    searchHint: 'инди игра компьютерная игра',
    allowEnFallback: true,
    enSearchHint: 'indie video game',
  },
  'minecraft-mob': {
    keywords: ['моб', 'существо', 'монстр', 'босс', 'враг', 'mob', 'creature'],
    mustAlsoContain: ['minecraft', 'майнкрафт'],
    searchHint: 'Minecraft моб',
    allowEnFallback: true,
    enSearchHint: 'Minecraft mob',
  },
  'minecraft-block': {
    keywords: ['блок', 'предмет', 'руда', 'инструмент', 'block', 'item'],
    mustAlsoContain: ['minecraft', 'майнкрафт'],
    searchHint: 'Minecraft блок предмет',
    allowEnFallback: true,
    enSearchHint: 'Minecraft block item',
  },
  'video-game-boss': {
    keywords: ['босс', 'антагонист', 'персонаж', 'злодей', 'boss', 'antagonist'],
    mustAlsoContain: ['игр', 'game', 'dark souls', 'elden ring', 'final fantasy', 'resident evil', 'zelda', 'mario', 'hollow knight'],
    searchHint: 'босс видеоигра',
    allowEnFallback: true,
    enSearchHint: 'video game boss',
  },
  'game-console': {
    keywords: ['игровая приставка', 'игровая консоль', 'портативная консоль', 'video game console', 'handheld'],
    searchHint: 'игровая консоль приставка',
    allowEnFallback: true,
    enSearchHint: 'video game console',
  },
  'game-engine': {
    keywords: ['игровой движок', 'движок', 'game engine'],
    searchHint: 'игровой движок',
    allowEnFallback: true,
    enSearchHint: 'game engine',
  },
  'esports-org': {
    keywords: ['киберспортивн', 'киберспорт', 'esports', 'e-sports'],
    searchHint: 'киберспортивная организация команда',
    allowEnFallback: true,
    enSearchHint: 'esports organization team',
  },
  'rpg-franchise': {
    keywords: ['ролевая игра', 'компьютерная игра', 'серия игр', 'rpg', 'role-playing'],
    searchHint: 'ролевая компьютерная игра RPG',
    allowEnFallback: true,
    enSearchHint: 'role-playing video game',
  },
  'lol-champ': {
    keywords: ['чемпион', 'персонаж', 'герой', 'champion'],
    mustAlsoContain: ['league of legends', 'лига легенд', 'riot'],
    searchHint: 'League of Legends чемпион',
    allowEnFallback: true,
    enSearchHint: 'League of Legends champion',
  },
  'programming-lang': {
    keywords: ['язык программирования', 'programming language'],
    searchHint: 'язык программирования',
    allowEnFallback: true,
    enSearchHint: 'programming language',
  },
  'pokemon': {
    keywords: ['покемон', 'pokemon', 'pokémon'],
    searchHint: 'покемон',
    allowEnFallback: true,
    enSearchHint: 'Pokemon species',
  },
  'overwatch-hero': {
    keywords: ['персонаж', 'герой', 'character', 'hero'],
    mustAlsoContain: ['overwatch', 'овервотч'],
    searchHint: 'Overwatch персонаж',
    allowEnFallback: true,
    enSearchHint: 'Overwatch character',
  },
  'game-studio': {
    keywords: ['разработчик компьютерных игр', 'разработчик видеоигр', 'издатель компьютерных игр', 'издатель видеоигр', 'игровая студия', 'video game developer', 'video game publisher', 'game studio'],
    searchHint: 'разработчик видеоигр студия',
    allowEnFallback: true,
    enSearchHint: 'video game developer studio',
  },
  'gta-city-char': {
    keywords: ['персонаж', 'протагонист', 'антагонист', 'город', 'character', 'city'],
    mustAlsoContain: ['grand theft auto', 'gta'],
    searchHint: 'Grand Theft Auto GTA',
    allowEnFallback: true,
    enSearchHint: 'Grand Theft Auto',
  },
  'witcher-char': {
    keywords: ['персонаж', 'герой', 'ведьмак', 'чародейка', 'character'],
    mustAlsoContain: ['ведьмак', 'сапковск', 'witcher'],
    searchHint: 'Ведьмак персонаж',
    allowEnFallback: true,
    enSearchHint: 'The Witcher character',
  },
  'skyrim-tes': {
    keywords: ['раса', 'город', 'бог', 'принц', 'провинц', 'локация', 'персонаж', 'race', 'city', 'deity'],
    mustAlsoContain: ['elder scrolls', 'skyrim', 'скайрим', 'тамриэл', 'морровинд', 'обливион'],
    searchHint: 'The Elder Scrolls Skyrim',
    allowEnFallback: true,
    enSearchHint: 'The Elder Scrolls',
  },
  'fighting-char': {
    keywords: ['персонаж', 'боец', 'файтинг', 'character', 'fighter'],
    mustAlsoContain: ['mortal kombat', 'tekken', 'street fighter', 'guilty gear', 'soulcalibur', 'файтинг', 'fighting game'],
    searchHint: 'персонаж файтинг Mortal Kombat Tekken Street Fighter',
    allowEnFallback: true,
    enSearchHint: 'fighting game character',
  },
  'shooter-game': {
    keywords: ['шутер', 'компьютерная игра', 'видеоигр', 'first-person shooter', 'shooter'],
    searchHint: 'шутер компьютерная игра',
    allowEnFallback: true,
    enSearchHint: 'first-person shooter video game',
  },
  'terraria-boss': {
    keywords: ['босс', 'моб', 'враг', 'существо', 'boss', 'enemy'],
    mustAlsoContain: ['terraria', 'террари'],
    searchHint: 'Terraria босс моб',
    allowEnFallback: true,
    enSearchHint: 'Terraria boss enemy',
  },
};

/** Fallback-правила по полю prompt.category на случай новых промптов. */
const WIKI_CATEGORY_FALLBACKS: Readonly<Record<string, WikiCategoryRule>> = {
  'География': {
    keywords: ['город', 'страна', 'государство', 'река', 'море', 'гора', 'остров', 'пустыня', 'столица'],
    searchHint: 'география',
  },
  'Еда': {
    keywords: ['блюдо', 'фрукт', 'овощ', 'сыр', 'десерт', 'пряность', 'кухня', 'растение'],
    searchHint: 'еда блюдо',
  },
  'Напитки': {
    keywords: ['напиток', 'коктейль', 'ликер', 'вино', 'чай', 'кофе'],
    searchHint: 'напиток',
  },
  'Техника': {
    keywords: ['автомобиль', 'электроника', 'бренд', 'компания', 'устройство', 'производитель'],
    searchHint: 'техника бренд',
    allowEnFallback: true,
  },
  'Мода': {
    keywords: ['одежда', 'обувь', 'мода', 'бренд'],
    searchHint: 'бренд одежда',
    allowEnFallback: true,
  },
  'Спорт': {
    keywords: ['спорт', 'клуб', 'игра', 'соревнование'],
    searchHint: 'спорт',
  },
  'Наука': {
    keywords: ['наука', 'элемент', 'фобия', 'изобретение', 'минерал', 'динозавр', 'орган', 'кость'],
    searchHint: 'наука',
  },
  'Космос': {
    keywords: ['планета', 'спутник', 'созвездие', 'звезда', 'космос'],
    searchHint: 'астрономия космос',
  },
  'Природа': {
    keywords: ['животное', 'птица', 'рыба', 'насекомое', 'растение', 'дерево', 'порода', 'явление'],
    searchHint: 'природа биология',
  },
  'Океан': {
    keywords: ['морск', 'рыба', 'моллюск', 'океан', 'животное'],
    searchHint: 'морское животное',
  },
  'Кино': {
    keywords: ['фильм', 'актер', 'актриса', 'кино', 'персонаж'],
    searchHint: 'кино фильм',
    allowEnFallback: true,
  },
  'Сериалы': {
    keywords: ['сериал', 'телесериал'],
    searchHint: 'сериал',
    allowEnFallback: true,
  },
  'Мультфильмы': {
    keywords: ['мультфильм', 'мультсериал', 'анимац'],
    searchHint: 'мультфильм',
    allowEnFallback: true,
  },
  'Аниме': {
    keywords: ['аниме', 'манга'],
    searchHint: 'аниме',
    allowEnFallback: true,
  },
  'Музыка': {
    keywords: ['музык', 'группа', 'певец', 'рэпер', 'композитор', 'инструмент', 'жанр'],
    searchHint: 'музыка',
    allowEnFallback: true,
  },
  'Мифология': {
    keywords: ['мифолог', 'мифическ', 'бог', 'существо', 'фольклор'],
    searchHint: 'мифология',
  },
  'Литература': {
    keywords: ['писатель', 'поэт', 'автор', 'книга'],
    searchHint: 'писатель литература',
  },
  'Искусство': {
    keywords: ['художник', 'живописец', 'скульптор'],
    searchHint: 'художник',
  },
  'История': {
    keywords: ['истор', 'оружие', 'правитель', 'век'],
    searchHint: 'история',
  },
  'Игры': {
    keywords: ['видеоигр', 'компьютерная игра', 'студия', 'консоль', 'босс', 'шутер'],
    searchHint: 'видеоигра',
    allowEnFallback: true,
  },
  'Интернет': {
    keywords: ['мем', 'интернет', 'сервис', 'соцсеть'],
    searchHint: 'интернет',
    allowEnFallback: true,
  },
};

function normalizeWikiText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'`’‘]/g, '')
    .replace(/[-–—_/\\.,:;!?()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wikiLevenshtein(a: string, b: string, maxDist = 2): number {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (la === 0) return lb;
  if (lb === 0) return la;

  let prev = new Array<number>(lb + 1);
  let curr = new Array<number>(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const val = Math.min(prev[j]! + 1, curr[j - 1]! + 1, prev[j - 1]! + cost);
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[lb]!;
}

function stripHtmlAndEntities(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&laquo;/g, '«')
    .replace(/&raquo;/g, '»')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#039;/g, "'")
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanWikiTitle(title: string): string {
  return title.replace(/\s*\([^)]*\)\s*$/, '').trim() || title.trim();
}

function isGibberishInput(cleaned: string): boolean {
  if (cleaned.length < 2 || cleaned.length > 60) return true;
  if (!/[a-zа-яё]/i.test(cleaned)) return true;
  const norm = normalizeWikiText(cleaned);
  if (norm.length < 2) return true;
  if (GENERIC_STOPWORDS.has(norm)) return true;
  // 4+ identical consecutive characters (e.g. "ааааа", "zzzz")
  if (/(.)\1{3,}/u.test(norm)) return true;
  // Single unique letter repeated (e.g. "аа", "zzz")
  const lettersOnly = norm.replace(/[^a-zа-я]/g, '');
  if (lettersOnly.length >= 2 && new Set(lettersOnly).size === 1) return true;
  return false;
}

function isDisambiguation(title: string, snippet: string): boolean {
  const t = title.toLowerCase();
  const s = snippet.toLowerCase();
  return (
    t.includes('(значения)') ||
    t.includes('(disambiguation)') ||
    s.includes('может означать') ||
    s.includes('многозначный термин') ||
    s.includes('may refer to')
  );
}

function isSingleInputSimilarToTitle(rawInput: string, wikiTitle: string, rule: WikiCategoryRule): boolean {
  const userNorm = normalizeWikiText(rawInput);
  const baseTitle = cleanWikiTitle(wikiTitle);
  const baseNorm = normalizeWikiText(baseTitle);
  const fullNorm = normalizeWikiText(wikiTitle);

  if (!userNorm || !baseNorm) return false;
  if (baseNorm === userNorm || fullNorm === userNorm) return true;

  // De-leet & mixed lookalikes (e.g. "madkid" == "Madk1d", "максим" == "МакSим", "toxis" == "Toxi$")
  const userDeLeet = normalizeWikiText(deLeet(rawInput));
  const baseDeLeet = normalizeWikiText(deLeet(baseTitle));
  if (userDeLeet && baseDeLeet && userDeLeet === baseDeLeet) return true;

  const userCompact = userDeLeet.replace(/\s+/g, '');
  const baseCompact = baseDeLeet.replace(/\s+/g, '');
  if (userCompact.length >= 3 && baseCompact === userCompact) return true;

  // Collapsed repeats + cross-script translit (e.g. "shrek" == "шрек", "naruto" == "наруто", "oxxxymiron" == "оксимирон")
  if (userCompact.length >= 3) {
    const userCol = collapseRepeatedChars(userCompact);
    const baseCol = collapseRepeatedChars(baseCompact);
    if (userCol === baseCol) return true;

    const userLat = collapseRepeatedChars(transliterateRuToLat(userCol));
    const baseLat = collapseRepeatedChars(transliterateRuToLat(baseCol));
    if (userLat.length >= 3 && userLat === baseLat) return true;

    const userRu = collapseRepeatedChars(transliterateLatToRu(userCol).replace(/ё/g, 'е'));
    const baseRu = collapseRepeatedChars(transliterateLatToRu(baseCol).replace(/ё/g, 'е'));
    if (userRu.length >= 3 && userRu === baseRu) return true;
  }

  // Short 2-3 char queries (e.g., "Иж" -> "Иж (автомобили)" or "ИжАвто", "ЗИЛ", "Ока")
  if (userNorm.length <= 3) {
    if (baseNorm === userNorm || baseDeLeet === userDeLeet) return true;
    const baseTokens = baseDeLeet.split(' ');
    if (baseTokens.includes(userDeLeet)) return true;
    // Allow prefix compound like "Иж" -> "ИжАвто" if the rest is a domain keyword
    if (baseDeLeet.startsWith(userDeLeet) && baseDeLeet.length <= userDeLeet.length + 6) {
      const rest = baseDeLeet.slice(userDeLeet.length);
      if (rule.keywords.some((kw) => rest.includes(kw.slice(0, 4)) || kw.includes(rest))) {
        return true;
      }
    }
    return false;
  }

  // Phonetic / cross-script fuzzy match for 4+ char names (e.g. "skriptonit" <-> "Скриптонит", "мэдкид" <-> "Madk1d")
  if (isFuzzyTextClose(rawInput, baseTitle)) {
    return true;
  }

  // Word-set match handles Russian Wiki biography format "Пушкин, Александр Сергеевич" vs "Александр Пушкин"
  const userWords = userDeLeet.split(' ').filter((w) => w.length >= 2);
  const titleWords = baseDeLeet.split(' ').filter((w) => w.length >= 2);
  if (userWords.length > 0 && titleWords.length > 0) {
    const allUserWordsInTitle = userWords.every((uw) =>
      titleWords.some(
        (tw) =>
          tw === uw ||
          (uw.length >= 4 && wikiLevenshtein(uw, tw, 1) <= 1) ||
          (uw.length >= 4 && isFuzzyTextClose(uw, tw)),
      ),
    );
    if (allUserWordsInTitle) {
      // Prevent single generic word matching a massive unrelated title
      if (userWords.length >= 2 || titleWords.length <= 3) return true;
    }
  }

  // Prefix/substring match for longer queries
  if (userDeLeet.length >= 4 && (baseDeLeet.startsWith(userDeLeet) || baseDeLeet.endsWith(' ' + userDeLeet))) {
    return true;
  }
  if (userDeLeet.length >= 5 && baseDeLeet.includes(userDeLeet) && userDeLeet.length >= baseDeLeet.length * 0.45) {
    return true;
  }

  // Typo tolerance on full title
  const maxDist = userDeLeet.length >= 8 ? 2 : 1;
  if (wikiLevenshtein(userDeLeet, baseDeLeet, maxDist) <= maxDist) {
    return true;
  }

  return false;
}

/** Проверяет, что заголовок статьи действительно соответствует вводу игрока (с учётом de-leet, транслита и доп. вариантов). */
function isTitleSimilar(
  rawInput: string,
  wikiTitle: string,
  rule: WikiCategoryRule,
  extraAcceptedInputs: readonly string[] = [],
): boolean {
  if (isSingleInputSimilarToTitle(rawInput, wikiTitle, rule)) return true;
  for (const alt of extraAcceptedInputs) {
    if (alt && isSingleInputSimilarToTitle(alt, wikiTitle, rule)) return true;
  }
  return false;
}

interface WikiSearchHit {
  readonly title: string;
  readonly snippet: string;
}

interface WikiSearchResponse {
  readonly ok: boolean;
  readonly hits: WikiSearchHit[];
}

async function fetchWikiSearch(lang: 'ru' | 'en', query: string, limit = 3): Promise<WikiSearchResponse> {
  const url =
    `https://${lang}.wikipedia.org/w/api.php` +
    `?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=${limit}&format=json&utf8=1`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WIKI_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'user-agent': 'KrillionGameBot/2.0 (Discord Web Mini-Game; Smart Wiki Verifier)',
        accept: 'application/json',
      },
    });
    if (!res.ok) return { ok: false, hits: [] };
    const data = (await res.json()) as {
      query?: { search?: { title?: string; snippet?: string }[] };
    };
    const items = data?.query?.search;
    if (!Array.isArray(items)) return { ok: true, hits: [] };
    const hits = items
      .filter((x): x is { title: string; snippet?: string } => typeof x?.title === 'string' && x.title.length > 0)
      .map((x) => ({
        title: x.title,
        snippet: stripHtmlAndEntities(x.snippet ?? ''),
      }));
    return { ok: true, hits };
  } catch {
    return { ok: false, hits: [] };
  } finally {
    clearTimeout(timer);
  }
}

function matchHitsAgainstRule(
  rawInput: string,
  hits: readonly WikiSearchHit[],
  rule: WikiCategoryRule,
  extraAcceptedInputs: readonly string[] = [],
): { match: WikiVerificationResult | null; sawDisambiguation: boolean } {
  let sawDisambiguation = false;

  for (const hit of hits) {
    if (isDisambiguation(hit.title, hit.snippet)) {
      sawDisambiguation = true;
      continue;
    }

    if (!isTitleSimilar(rawInput, hit.title, rule, extraAcceptedInputs)) continue;

    const haystack = `${hit.title} ${hit.snippet}`.toLowerCase().replace(/ё/g, 'е');
    const titleLower = hit.title.toLowerCase().replace(/ё/g, 'е');

    if (rule.excludeTitleKeywords?.some((bad) => titleLower.includes(bad))) {
      continue;
    }

    const hasKeyword = rule.keywords.some((kw) => haystack.includes(kw));
    if (!hasKeyword) continue;

    if (rule.mustAlsoContain && rule.mustAlsoContain.length > 0) {
      const hasRequired = rule.mustAlsoContain.some((req) => haystack.includes(req));
      if (!hasRequired) continue;
    }

    const canonical = cleanWikiTitle(hit.title);
    const shortSummary =
      hit.snippet.length > 160 ? `${hit.snippet.slice(0, 157).trimEnd()}…` : hit.snippet;

    return {
      match: {
        verified: true,
        canonical,
        summary: shortSummary,
        tier: 'krillion',
      },
      sawDisambiguation,
    };
  }

  return { match: null, sawDisambiguation };
}

function resolveRuleForPrompt(promptId: string): WikiCategoryRule | null {
  const prompt = KRILLION_PROMPTS_BY_ID.get(promptId);
  const ruleId = prompt?.baseId ?? promptId;
  const direct = WIKI_CATEGORY_RULES[ruleId];
  if (direct) return direct;
  if (!prompt) return null;
  return WIKI_CATEGORY_FALLBACKS[prompt.category] ?? null;
}

function readCache(key: string): WikiVerificationResult | null | undefined {
  const entry = wikiCache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAtMs) {
    wikiCache.delete(key);
    return undefined;
  }
  return entry.value;
}

function writeCache(key: string, value: WikiVerificationResult | null): void {
  if (wikiCache.size >= WIKI_CACHE_MAX_ENTRIES) {
    const oldestKey = wikiCache.keys().next().value;
    if (oldestKey !== undefined) wikiCache.delete(oldestKey);
  }
  wikiCache.set(key, {
    value,
    expiresAtMs: Date.now() + WIKI_CACHE_TTL_MS,
  });
}

/**
 * Живая умная проверка редкого ответа через Википедию (RU + EN fallback + фикс раскладки + de-leet/транслит + резолвер артистов).
 * Строгий таймаут 2000 мс на запрос, никогда не бросает исключений, кеширует результаты на 24ч.
 */
export async function verifyAnswerWithWikipedia(
  promptId: string,
  rawInput: string,
): Promise<WikiVerificationResult | null> {
  const cleaned = rawInput.replace(/\s+/g, ' ').trim();
  const flipped = flipKeyboardLayout(cleaned);
  const effectiveInput = flipped ?? cleaned;

  if (isGibberishInput(effectiveInput)) return null;

  const prompt = KRILLION_PROMPTS_BY_ID.get(promptId);
  if (prompt?.constraint && !matchesPromptConstraint(effectiveInput, prompt.constraint).ok) {
    return null;
  }

  const rule = resolveRuleForPrompt(promptId);
  if (!rule) return null;

  const finalize = (result: WikiVerificationResult | null): WikiVerificationResult | null => {
    if (!result) return null;
    if (prompt?.constraint && !matchesPromptConstraint(result.canonical, prompt.constraint).ok) {
      return null;
    }
    return result;
  };

  const ruleKey = prompt?.baseId ?? promptId;
  const normKey = `${ruleKey}::${normalizeWikiText(effectiveInput)}`;
  const cached = readCache(normKey);
  if (cached !== undefined) return finalize(cached);

  const extraAlts = flipped && flipped !== cleaned ? [cleaned] : [];

  // 1. Первый запрос в RU Википедию по вводу игрока (или исправленной раскладке)
  const primaryRes = await fetchWikiSearch('ru', effectiveInput, 3);
  if (!primaryRes.ok) return null; // Оффлайн или таймаут — не кешируем сбой и не блокируем раунд

  const firstCheck = matchHitsAgainstRule(effectiveInput, primaryRes.hits, rule, extraAlts);
  if (firstCheck.match) {
    writeCache(normKey, firstCheck.match);
    return finalize(firstCheck.match);
  }

  // 2. Повторный запрос с контекстной подсказкой (решает многозначность вроде «Иж» -> «Иж (автомобили)»)
  const hintQuery = `${effectiveInput} ${rule.searchHint}`.trim();
  if (firstCheck.sawDisambiguation || primaryRes.hits.length > 0 || rule.searchHint) {
    const contextRes = await fetchWikiSearch('ru', hintQuery, 3);
    if (!contextRes.ok) return null;
    const secondCheck = matchHitsAgainstRule(effectiveInput, contextRes.hits, rule, extraAlts);
    if (secondCheck.match) {
      writeCache(normKey, secondCheck.match);
      return finalize(secondCheck.match);
    }
  }

  // 3. Fallback в EN Википедию (плавно работает для любых латинских вводов + транслита, если allowEnFallback)
  const hasLatin = /[a-z]/i.test(effectiveInput);
  const hasCyrillic = /[а-яё]/i.test(effectiveInput);
  if (hasLatin) {
    const enQuery = rule.enSearchHint ? `${effectiveInput} ${rule.enSearchHint}` : effectiveInput;
    const enRes = await fetchWikiSearch('en', enQuery, 3);
    if (!enRes.ok) return null;
    const enCheck = matchHitsAgainstRule(effectiveInput, enRes.hits, rule, extraAlts);
    if (enCheck.match) {
      writeCache(normKey, enCheck.match);
      return finalize(enCheck.match);
    }
    // Also try transliterated Cyrillic on RU Wikipedia (e.g. "skriptonit" -> "скриптонит", "shrek" -> "шрек")
    if (!hasCyrillic) {
      const ruTranslit = transliterateLatToRu(deLeet(effectiveInput));
      if (ruTranslit && ruTranslit.length >= 3) {
        const ruTranslitRes = await fetchWikiSearch('ru', `${ruTranslit} ${rule.searchHint}`.trim(), 3);
        if (ruTranslitRes.ok) {
          const translitCheck = matchHitsAgainstRule(effectiveInput, ruTranslitRes.hits, rule, [
            ...extraAlts,
            ruTranslit,
          ]);
          if (translitCheck.match) {
            writeCache(normKey, translitCheck.match);
            return finalize(translitCheck.match);
          }
        }
      }
    }
  } else if (hasCyrillic && rule.allowEnFallback && effectiveInput.split(' ').length <= 3) {
    const latTranslit = transliterateRuToLat(deLeet(effectiveInput));
    if (latTranslit && latTranslit.length >= 3) {
      const enQuery = rule.enSearchHint ? `${latTranslit} ${rule.enSearchHint}` : latTranslit;
      const enRes = await fetchWikiSearch('en', enQuery, 3);
      if (enRes.ok) {
        const enCheck = matchHitsAgainstRule(effectiveInput, enRes.hits, rule, [...extraAlts, latTranslit]);
        if (enCheck.match) {
          writeCache(normKey, enCheck.match);
          return finalize(enCheck.match);
        }
      }
    }
  }

  // 4. Музыкальный фолбэк: резолвит leet-speak и ру-написания артистов (`madkid`/`мэдкид` -> `madk1d`, `toxis` -> `Toxi$`)
  const isMusicRule = MUSIC_WIKI_RULE_IDS.has(ruleKey) || prompt?.category === 'Музыка';
  if (isMusicRule) {
    const ym = await resolveMusicEntitiesYandex(effectiveInput, { timeoutMs: 1800, fetchArtistTracks: false });
    const canonicalArtist = ym.topArtistName?.trim();
    if (canonicalArtist && canonicalArtist.toLowerCase() !== effectiveInput.toLowerCase()) {
      const ymRuRes = await fetchWikiSearch('ru', canonicalArtist, 3);
      if (ymRuRes.ok) {
        const ymCheck = matchHitsAgainstRule(effectiveInput, ymRuRes.hits, rule, [...extraAlts, canonicalArtist]);
        if (ymCheck.match) {
          writeCache(normKey, ymCheck.match);
          return finalize(ymCheck.match);
        }
      }
      if (/[a-z]/i.test(canonicalArtist)) {
        const ymEnQuery = rule.enSearchHint ? `${canonicalArtist} ${rule.enSearchHint}` : canonicalArtist;
        const ymEnRes = await fetchWikiSearch('en', ymEnQuery, 3);
        if (ymEnRes.ok) {
          const ymEnCheck = matchHitsAgainstRule(effectiveInput, ymEnRes.hits, rule, [...extraAlts, canonicalArtist]);
          if (ymEnCheck.match) {
            writeCache(normKey, ymEnCheck.match);
            return finalize(ymEnCheck.match);
          }
        }
      }
    }
  }

  writeCache(normKey, null);
  return null;
}

/** Алиас для обратной и внешней совместимости. */
export const verifyWithWikipedia = verifyAnswerWithWikipedia;
