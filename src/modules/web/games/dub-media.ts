import { randomBytes } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { flipKeyboardLayout, translateQueryGtx, transliterateRuToLat } from './smart-search.js';

/**
 * Медиа-ядро игры «🎬 Студия Дубляжа» (`dub`):
 * 1. Каталог из 10 встроенных киносцен с таймингами и эмоциями (анимированная сцена 60 FPS на Canvas).
 * 2. Живой поиск бесплатных видеоклипов в Internet Archive + Wikimedia Commons (без API-ключей, с жёстким таймаутом).
 * 3. Парсер ссылок YouTube / Shorts / Embed.
 * 4. Ограниченное FIFO-хранилище в RAM (< 40 МБ) для загруженных видео и голосовых дублей.
 */

export interface DubCue {
  id: string;
  roleIndex: number;
  startSec: number;
  endSec: number;
  text: string;
  emotion: string;
}

export interface DubRoleSpec {
  index: number;
  name: string;
  color: string;
  emoji: string;
}

export type DubSourceType = 'builtin_anim' | 'mp4' | 'youtube' | 'uploaded';

export interface DubScene {
  id: string;
  title: string;
  category: string;
  description: string;
  sourceType: DubSourceType;
  videoUrl: string;
  youtubeId?: string;
  startSec: number;
  durationSec: number;
  roles: readonly DubRoleSpec[];
  cues: readonly DubCue[];
  thumbnailEmoji: string;
}

export interface DubSearchResult {
  id: string;
  title: string;
  source: 'archive' | 'wikimedia';
  durationSec: number;
  videoUrl: string;
  thumbUrl: string;
  description: string;
}

export const DEFAULT_CUSTOM_ROLES: readonly DubRoleSpec[] = [
  { index: 0, name: 'Главный герой', color: '#ef4444', emoji: '🎬' },
  { index: 1, name: 'Соперник', color: '#38bdf8', emoji: '🕶️' },
  { index: 2, name: 'Голос за кадром', color: '#facc15', emoji: '🎙️' },
];

const CUSTOM_IMPROV_EMOTIONS = [
  'Пафосное вступление',
  'Резкое удивление',
  'Подозрительный шёпот',
  'Бурный спор',
  'Неожиданное признание',
  'Драматическая пауза',
  'Паника на максимуме',
  'Эпический финал',
] as const;

const CUSTOM_SCRIPT_PROMPTS = [
  'Так, стоп! Кто вообще разрешил снимать это без сценария?!',
  'Спокойно, у меня всё под контролем... ну, процентов на двенадцать.',
  'А зрители уже догадались, что сейчас произойдёт нечто странное!',
  'Подожди, ты серьёзно нажал ту самую красную кнопку?!',
  'Я просто хотел заказать пиццу, как мы здесь оказались?!',
  'В этот момент судьба всего мира зависла на волоске...',
  'Не паникуй! Делай умное лицо, будто так и задумано!',
  'Снято! Это однозначно золотой Оскар за лучший дубляж!',
] as const;

/** Автоматически генерирует сбалансированные реплики на весь интервал `0..durationSec` для пользовательского ролика. */
export function generateCustomDubCues(
  durationSec: number,
  roles: readonly DubRoleSpec[] = DEFAULT_CUSTOM_ROLES,
): DubCue[] {
  const safeDur = Math.max(12, Math.min(60, Math.round(durationSec)));
  const roleCount = Math.max(1, roles.length);
  const targetCount = Math.max(4, Math.min(10, Math.floor((safeDur - 1.5) / 3.4)));
  const usable = safeDur - 1.6;
  const slot = usable / targetCount;
  const cues: DubCue[] = [];

  for (let i = 0; i < targetCount; i++) {
    const start = Number((1.0 + i * slot).toFixed(1));
    const end = Number(Math.min(safeDur - 0.3, start + Math.max(2.1, slot - 0.35)).toFixed(1));
    const roleIdx = i % roleCount;
    const emotion = CUSTOM_IMPROV_EMOTIONS[i % CUSTOM_IMPROV_EMOTIONS.length] ?? 'Экспрессия';
    const text = CUSTOM_SCRIPT_PROMPTS[i % CUSTOM_SCRIPT_PROMPTS.length] ?? 'Твоя реплика!';
    cues.push({
      id: `c${i + 1}`,
      roleIndex: roleIdx,
      startSec: start,
      endSec: Math.max(start + 1.4, end),
      text,
      emotion,
    });
  }
  return cues;
}

export const BUILTIN_DUB_SCENES: readonly DubScene[] = [
  {
    id: 'space_crisis',
    title: 'Космический провал',
    category: 'Фантастика',
    description: 'Мостик звездолёта «Пельмень-9» за минуту до гиперпрыжка в микроволновку.',
    sourceType: 'builtin_anim',
    videoUrl: '',
    startSec: 0,
    durationSec: 28,
    thumbnailEmoji: '🚀',
    roles: [
      { index: 0, name: 'Капитан', color: '#ef4444', emoji: '🧑‍🚀' },
      { index: 1, name: 'ИИ-Компьютер', color: '#38bdf8', emoji: '🤖' },
      { index: 2, name: 'Паникующий инженер', color: '#f59e0b', emoji: '🔧' },
    ],
    cues: [
      { id: 'sc1', roleIndex: 0, startSec: 1.0, endSec: 4.1, text: 'Экипаж, полный вперёд! Сегодня мы войдём в историю галактики!', emotion: 'Героический пафос' },
      { id: 'sc2', roleIndex: 1, startSec: 4.4, endSec: 7.6, text: 'Внимание. В двигатель вместо плазмы залили вишнёвый компот.', emotion: 'Ледяной робот' },
      { id: 'sc3', roleIndex: 2, startSec: 7.9, endSec: 11.2, text: 'Я перепутал канистры! Они обе были красные и вкусные!', emotion: 'Истеричная паника' },
      { id: 'sc4', roleIndex: 0, startSec: 11.5, endSec: 14.5, text: 'Отставить панику! Врубай аварийный тормоз немедленно!', emotion: 'Командный крик' },
      { id: 'sc5', roleIndex: 1, startSec: 14.8, endSec: 18.0, text: 'Тормоз доступен по подписке «Космос-Премиум». Продлить?', emotion: 'Вежливый сарказм' },
      { id: 'sc6', roleIndex: 2, startSec: 18.3, endSec: 21.5, text: 'Капитан, мы летим прямо в чёрную дыру! А я утюг не выключил!', emotion: 'Визг ужаса' },
      { id: 'sc7', roleIndex: 0, startSec: 21.8, endSec: 24.6, text: 'Держитесь за стулья! Переходим на ручное управление тапком!', emotion: 'Безумная отвага' },
      { id: 'sc8', roleIndex: 1, startSec: 24.9, endSec: 27.6, text: 'Поздравляю. Мы припарковались на крыше вашей дачи.', emotion: 'Сухой отчёт' },
    ],
  },
  {
    id: 'noir_alley',
    title: 'Разборка в нуарном переулке',
    category: 'Нуар',
    description: 'Дождь, тени, плащи и крайне подозрительный заказ на лавандовый раф.',
    sourceType: 'builtin_anim',
    videoUrl: '',
    startSec: 0,
    durationSec: 28,
    thumbnailEmoji: '🕵️',
    roles: [
      { index: 0, name: 'Детектив', color: '#60a5fa', emoji: '🕵️' },
      { index: 1, name: 'Мафиози', color: '#ef4444', emoji: '🎩' },
      { index: 2, name: 'Случайный бариста', color: '#34d399', emoji: '☕' },
    ],
    cues: [
      { id: 'na1', roleIndex: 0, startSec: 1.0, endSec: 4.2, text: 'Дождь смывал следы. Но запах ванильного сиропа не обманет.', emotion: 'Хриплый нуар' },
      { id: 'na2', roleIndex: 1, startSec: 4.5, endSec: 7.7, text: 'Ты пришёл один, сыщик? Зря. Мои парни держат весь квартал.', emotion: 'Угрожающий бас' },
      { id: 'na3', roleIndex: 2, startSec: 8.0, endSec: 11.1, text: 'Простите, а кто заказывал тыквенный латте на овсяном?', emotion: 'Бодрый сервис' },
      { id: 'na4', roleIndex: 1, startSec: 11.4, endSec: 14.3, text: 'Эй! Я просил без корицы и с двумя пакетиками сахара!', emotion: 'Капризный босс' },
      { id: 'na5', roleIndex: 0, startSec: 14.6, endSec: 17.8, text: 'Вот ты и попался, Дон Карамель! Бросай трубочку на асфальт!', emotion: 'Триумфальный крик' },
      { id: 'na6', roleIndex: 2, startSec: 18.1, endSec: 21.3, text: 'Оплата картой или наличными? Бонусную карту списываем?', emotion: 'Невозмутимость' },
      { id: 'na7', roleIndex: 1, startSec: 21.6, endSec: 24.6, text: 'Списывай баллы! И передай полиции, что я ухожу через дворик!', emotion: 'Деловая спешка' },
      { id: 'na8', roleIndex: 0, startSec: 24.9, endSec: 27.6, text: 'Чёрт... он ушёл. Ладно, мне тоже сделай двойной эспрессо.', emotion: 'Усталый вздох' },
    ],
  },
  {
    id: 'anime_boss',
    title: 'Финальный босс аниме',
    category: 'Аниме',
    description: '10 000 лет проклятия, превозмогание и внезапный комментарий диктора.',
    sourceType: 'builtin_anim',
    videoUrl: '',
    startSec: 0,
    durationSec: 29,
    thumbnailEmoji: '⚔️',
    roles: [
      { index: 0, name: 'Герой', color: '#38bdf8', emoji: '⚡' },
      { index: 1, name: 'Тёмный Лорд', color: '#a855f7', emoji: '😈' },
      { index: 2, name: 'Закадровый диктор', color: '#facc15', emoji: '📢' },
    ],
    cues: [
      { id: 'ab1', roleIndex: 2, startSec: 0.8, endSec: 3.7, text: 'Ранее в сериале: герой пять серий подряд завязывал шнурки!', emotion: 'Эпический трейлер' },
      { id: 'ab2', roleIndex: 1, startSec: 4.0, endSec: 7.2, text: 'Ха-ха-ха! Моя финальная форма использует всего два процента силы!', emotion: 'Злодейский хохот' },
      { id: 'ab3', roleIndex: 0, startSec: 7.5, endSec: 10.6, text: 'НЕТ! Пока со мной сила дружбы и мамина котлета, я не сдамся!', emotion: 'Аниме-надрыв' },
      { id: 'ab4', roleIndex: 1, startSec: 10.9, endSec: 13.8, text: 'Невозможно! Откуда у него такой уровень кринж-энергии?!', emotion: 'Шок злодея' },
      { id: 'ab5', roleIndex: 2, startSec: 14.1, endSec: 17.2, text: 'В этот момент начинает играть пафосная музыка из опенинга!', emotion: 'Напряжённый шёпот' },
      { id: 'ab6', roleIndex: 0, startSec: 17.5, endSec: 20.8, text: 'ПОЛУЧАЙ! СУПЕР-МЕГА-УЛЬТРА УДАР... левой пяткой!', emotion: 'Боевой вопль' },
      { id: 'ab7', roleIndex: 1, startSec: 21.1, endSec: 24.4, text: 'А-а-а! Моя единственная слабость — щекотка под рёбрами!', emotion: 'Драматичное падение' },
      { id: 'ab8', roleIndex: 2, startSec: 24.7, endSec: 28.4, text: 'Сможет ли герой успеть на автобус? Узнаем через сто филлеров!', emotion: 'Интрига финала' },
    ],
  },
  {
    id: 'breaking_news',
    title: 'Срочный выпуск новостей',
    category: 'ТВ-шоу',
    description: 'Прямое включение из эпицентра урагана с очень спокойным очевидцем.',
    sourceType: 'builtin_anim',
    videoUrl: '',
    startSec: 0,
    durationSec: 28,
    thumbnailEmoji: '📺',
    roles: [
      { index: 0, name: 'Ведущий', color: '#ef4444', emoji: '🎙️' },
      { index: 1, name: 'Корреспондент в урагане', color: '#38bdf8', emoji: '🌪️' },
      { index: 2, name: 'Очевидец с котом', color: '#f59e0b', emoji: '🐱' },
    ],
    cues: [
      { id: 'bn1', roleIndex: 0, startSec: 1.0, endSec: 4.1, text: 'В эфире срочные новости! Город накрыл загадочный мега-шторм!', emotion: 'Строгий диктор' },
      { id: 'bn2', roleIndex: 1, startSec: 4.4, endSec: 7.7, text: 'Студия, меня сносит! Мимо только что пролетел чей-то диван!', emotion: 'Крик сквозь ветер' },
      { id: 'bn3', roleIndex: 0, startSec: 8.0, endSec: 10.9, text: 'Артём, спросите у местных жителей, чувствуют ли они ветерок.', emotion: 'Абсурдное спокойствие' },
      { id: 'bn4', roleIndex: 2, startSec: 11.2, endSec: 14.5, text: 'Да нормальная погода, свежо! Я просто вышел с Барсиком за хлебом.', emotion: 'Полный дзен' },
      { id: 'bn5', roleIndex: 1, startSec: 14.8, endSec: 18.0, text: 'Мужчина, ваш зонт только что улетел на орбиту! Осторожно!', emotion: 'Паника в эфире' },
      { id: 'bn6', roleIndex: 2, startSec: 18.3, endSec: 21.5, text: 'О, бесплатная укладка! Барсик, помаши лапкой бабушке в камеру!', emotion: 'Восторг туриста' },
      { id: 'bn7', roleIndex: 1, startSec: 21.8, endSec: 24.5, text: 'ААА! Я держусь за светофор! Передаю слово в студию!', emotion: 'Улетает вдаль' },
      { id: 'bn8', roleIndex: 0, startSec: 24.8, endSec: 27.6, text: 'Спасибо, Артём. А теперь — прогноз погоды: возможен лёгкий бриз.', emotion: 'Дикторская улыбка' },
    ],
  },
  {
    id: 'dream_interview',
    title: 'Собеседование мечты',
    category: 'Комедия',
    description: 'Зарплата миллион, но внутренний голос кандидата отказывается молчать.',
    sourceType: 'builtin_anim',
    videoUrl: '',
    startSec: 0,
    durationSec: 28,
    thumbnailEmoji: '💼',
    roles: [
      { index: 0, name: 'HR-директор', color: '#a855f7', emoji: '👔' },
      { index: 1, name: 'Кандидат-гений', color: '#34d399', emoji: '🤓' },
      { index: 2, name: 'Внутренний голос', color: '#f43f5e', emoji: '🧠' },
    ],
    cues: [
      { id: 'di1', roleIndex: 0, startSec: 1.0, endSec: 4.2, text: 'Итак, в резюме указано: «свободно владею Excel и телепатией».', emotion: 'Строгий скепсис' },
      { id: 'di2', roleIndex: 2, startSec: 4.5, endSec: 7.5, text: 'Только не ляпни глупость! Улыбайся, кивай и не потей!', emotion: 'Панический шёпот' },
      { id: 'di3', roleIndex: 1, startSec: 7.8, endSec: 11.1, text: 'Да! Я вижу, вы сейчас думаете предложить мне оклад в три раза выше!', emotion: 'Чрезмерная уверенность' },
      { id: 'di4', roleIndex: 0, startSec: 11.4, endSec: 14.5, text: 'Хм... назовите ваш главный недостаток. Только честно.', emotion: 'Хитрый прищур' },
      { id: 'di5', roleIndex: 2, startSec: 14.8, endSec: 17.8, text: 'Скажи «перфекционизм»! Не говори про сон до двух часов дня!', emotion: 'Тревожный писк' },
      { id: 'di6', roleIndex: 1, startSec: 18.1, endSec: 21.4, text: 'Я слишком перфекционистично сплю до двух часов дня. Каждый день.', emotion: 'Гордая честность' },
      { id: 'di7', roleIndex: 0, startSec: 21.7, endSec: 24.6, text: 'Потрясающе! Такая наглость нам нужна. Берём вас начальником!', emotion: 'Внезапный восторг' },
      { id: 'di8', roleIndex: 2, startSec: 24.9, endSec: 27.6, text: 'Погоди... это реально сработало?! Срочно проси бесплатные печеньки!', emotion: 'Шок и радость' },
    ],
  },
  {
    id: 'gamer_court',
    title: 'Суд над геймером',
    category: 'Драма',
    description: 'Высший трибунал рассматривает дело о счёте 0-14 на миде в ранкеде.',
    sourceType: 'builtin_anim',
    videoUrl: '',
    startSec: 0,
    durationSec: 29,
    thumbnailEmoji: '⚖️',
    roles: [
      { index: 0, name: 'Судья', color: '#facc15', emoji: '👩‍⚖️' },
      { index: 1, name: 'Подсудимый', color: '#38bdf8', emoji: '🎮' },
      { index: 2, name: 'Прокурор-тиммейт', color: '#ef4444', emoji: '🔥' },
    ],
    cues: [
      { id: 'gc1', roleIndex: 0, startSec: 1.0, endSec: 4.3, text: 'Встать, суд идёт! Слушается дело о слитой катке в три часа ночи!', emotion: 'Грозный молоток' },
      { id: 'gc2', roleIndex: 2, startSec: 4.6, endSec: 8.0, text: 'Ваша честь! Он пикнул саппорта, ушёл в лес и умер от крипа!', emotion: 'Пылающий гнев' },
      { id: 'gc3', roleIndex: 1, startSec: 8.3, endSec: 11.7, text: 'Протестую! У меня подскочил пинг, кот лёг на пробел, а солнце светило в глаз!', emotion: 'Жалкие отмазки' },
      { id: 'gc4', roleIndex: 2, startSec: 12.0, endSec: 15.2, text: 'В ТРИ ЧАСА НОЧИ?! Какое солнце?! Зато в чате он печатал со скоростью света!', emotion: 'Разоблачение' },
      { id: 'gc5', roleIndex: 0, startSec: 15.5, endSec: 18.6, text: 'Тишина в зале! Подсудимый, зачем вы нажали ульту в пустую стену?', emotion: 'Строгий допрос' },
      { id: 'gc6', roleIndex: 1, startSec: 18.9, endSec: 22.1, text: 'Это была тактическая проверка текстур! Вы просто не понимаете киберспорт!', emotion: 'Обиженный про' },
      { id: 'gc7', roleIndex: 0, startSec: 22.4, endSec: 25.5, text: 'Приговор: неделя игры за хилера и три похвалы команде!', emotion: 'Суровый вердикт' },
      { id: 'gc8', roleIndex: 2, startSec: 25.8, endSec: 28.5, text: 'Справедливость восторжествовала! Всё, регаем следующую!', emotion: 'Радостный клич' },
    ],
  },
  {
    id: 'rain_romance',
    title: 'Романтика под дождём',
    category: 'Мелодрама',
    description: 'Трогательное прощание на остановке прерывает самый нетерпеливый водитель.',
    sourceType: 'builtin_anim',
    videoUrl: '',
    startSec: 0,
    durationSec: 28,
    thumbnailEmoji: '🌧️',
    roles: [
      { index: 0, name: 'Она', color: '#f472b6', emoji: '💃' },
      { index: 1, name: 'Он', color: '#60a5fa', emoji: '🕺' },
      { index: 2, name: 'Водитель маршрутки', color: '#f59e0b', emoji: '🚌' },
    ],
    cues: [
      { id: 'rr1', roleIndex: 0, startSec: 1.0, endSec: 4.1, text: 'Не уходи! Я ждала этого момента со второго сезона!', emotion: 'Слёзная драма' },
      { id: 'rr2', roleIndex: 1, startSec: 4.4, endSec: 7.5, text: 'Я должен был сказать тебе правду... это я съел твой йогурт.', emotion: 'Трагический шёпот' },
      { id: 'rr3', roleIndex: 2, startSec: 7.8, endSec: 10.9, text: 'Эй, голубки! Заходим быстрее, двери закрываются, за проезд передаём!', emotion: 'Громкий бас' },
      { id: 'rr4', roleIndex: 0, startSec: 11.2, endSec: 14.3, text: 'Как ты мог?! Он был со вкусом манго! Всё кончено между нами!', emotion: 'Оскорблённая дива' },
      { id: 'rr5', roleIndex: 1, startSec: 14.6, endSec: 17.7, text: 'Прости! Я куплю тебе целый ящик манго, только оглянись!', emotion: 'Мольба под дождём' },
      { id: 'rr6', roleIndex: 2, startSec: 18.0, endSec: 21.1, text: 'Я стою по графику! Либо целуйтесь, либо освободите подножку!', emotion: 'Раздражение' },
      { id: 'rr7', roleIndex: 0, startSec: 21.4, endSec: 24.4, text: 'Ладно... ради ящика манго я остаюсь! Но с тебя ещё шаурма!', emotion: 'Резкая смена тона' },
      { id: 'rr8', roleIndex: 2, startSec: 24.7, endSec: 27.6, text: 'Счастья молодым! Следующая остановка — ТЦ «Галерея»!', emotion: 'Довольный финал' },
    ],
  },
  {
    id: 'useless_gadget',
    title: 'Реклама бесполезного гаджета',
    category: 'Телемагазин',
    description: 'Встречайте «Умный USB-камень 3000» всего за 9 999 рублей!',
    sourceType: 'builtin_anim',
    videoUrl: '',
    startSec: 0,
    durationSec: 27,
    thumbnailEmoji: '🛒',
    roles: [
      { index: 0, name: 'Телемагазинный диктор', color: '#facc15', emoji: '📣' },
      { index: 1, name: 'Счастливый покупатель', color: '#34d399', emoji: '🤩' },
      { index: 2, name: 'Скептик', color: '#fb7185', emoji: '🤨' },
    ],
    cues: [
      { id: 'ug1', roleIndex: 0, startSec: 1.0, endSec: 4.1, text: 'Устали от обычных камней без Wi-Fi?! Встречайте Умный Камень Pro Max!', emotion: 'Рекламный экстаз' },
      { id: 'ug2', roleIndex: 2, startSec: 4.4, endSec: 7.4, text: 'Подождите, это же просто булыжник с приклеенным светодиодом...', emotion: 'Сухой скепсис' },
      { id: 'ug3', roleIndex: 1, startSec: 7.7, endSec: 10.9, text: 'НЕВЕРОЯТНО! Он лежит на столе абсолютно неподвижно! Моя жизнь изменилась!', emotion: 'Фальшивый восторг' },
      { id: 'ug4', roleIndex: 0, startSec: 11.2, endSec: 14.3, text: 'И это ещё не всё! Позвоните сейчас и получите... ВТОРОЙ КАМЕНЬ!', emotion: 'Крик распродажи' },
      { id: 'ug5', roleIndex: 2, startSec: 14.6, endSec: 17.5, text: 'Но зачем ему Bluetooth 5.0 и зарядка три раза в день?!', emotion: 'Недоумение' },
      { id: 'ug6', roleIndex: 1, startSec: 17.8, endSec: 20.9, text: 'Он присылает уведомление: «Я всё ещё камень»! Я плачу от счастья!', emotion: 'Слёзы умиления' },
      { id: 'ug7', roleIndex: 0, startSec: 21.2, endSec: 24.1, text: 'Звоните прямо сейчас! Осталось всего девять миллионов штук!', emotion: 'Бешеный темп' },
      { id: 'ug8', roleIndex: 2, startSec: 24.4, endSec: 26.8, text: 'Ладно... чёрт с вами, заверните два. И розовый чехол.', emotion: 'Сломался и купил' },
    ],
  },
  {
    id: 'kitchen_fire',
    title: 'Кухня в огне',
    category: 'Реалити-шоу',
    description: 'Адская кухня, сгоревшие пельмени и самый требовательный ресторанный критик.',
    sourceType: 'builtin_anim',
    videoUrl: '',
    startSec: 0,
    durationSec: 28,
    thumbnailEmoji: '🔥',
    roles: [
      { index: 0, name: 'Шеф-повар', color: '#ef4444', emoji: '👨‍🍳' },
      { index: 1, name: 'Стажёр', color: '#38bdf8', emoji: '😰' },
      { index: 2, name: 'Критик', color: '#a855f7', emoji: '🧐' },
    ],
    cues: [
      { id: 'kf1', roleIndex: 0, startSec: 1.0, endSec: 4.1, text: 'ГДЕ СОУС?! Почему на моей кухне пахнет горелыми кедами?!', emotion: 'Ярость Рамзи' },
      { id: 'kf2', roleIndex: 1, startSec: 4.4, endSec: 7.5, text: 'Шеф, я просто пытался сварить воду... и она загорелась!', emotion: 'Дрожащий голос' },
      { id: 'kf3', roleIndex: 2, startSec: 7.8, endSec: 11.0, text: 'Хм... я чувствую дерзкие нотки дыма и отчаяния первокурсника.', emotion: 'Высокомерный сноб' },
      { id: 'kf4', roleIndex: 0, startSec: 11.3, endSec: 14.4, text: 'Ты положил туда клубничный майонез?! ТЫ ЧТО, ИДИОТ-СЭНДВИЧ?!', emotion: 'Взрыв эмоций' },
      { id: 'kf5', roleIndex: 1, startSec: 14.7, endSec: 17.8, text: 'В ТикТоке сказали, что это авторский фьюжн! Не бейте половником!', emotion: 'Защитный визг' },
      { id: 'kf6', roleIndex: 2, startSec: 18.1, endSec: 21.3, text: 'Поразительно! Это хрустит, дымится и светится в темноте! Гениально!', emotion: 'Внезапный восторг' },
      { id: 'kf7', roleIndex: 0, startSec: 21.6, endSec: 24.6, text: 'Э-э... да! Именно так я и учил своего лучшего ученика!', emotion: 'Мгновенная переобувка' },
      { id: 'kf8', roleIndex: 1, startSec: 24.9, endSec: 27.6, text: 'Ура! Тогда на десерт я сейчас взорву микроволновку!', emotion: 'Наивный энтузиазм' },
    ],
  },
  {
    id: 'heist_century',
    title: 'Ограбление века',
    category: 'Боевик',
    description: 'Лазеры, хранилище банка и гениальный план, который трещит по швам.',
    sourceType: 'builtin_anim',
    videoUrl: '',
    startSec: 0,
    durationSec: 29,
    thumbnailEmoji: '💎',
    roles: [
      { index: 0, name: 'Мозг операции', color: '#f59e0b', emoji: '🧠' },
      { index: 1, name: 'Взломщик', color: '#38bdf8', emoji: '💻' },
      { index: 2, name: 'Сонный охранник', color: '#34d399', emoji: '😴' },
      { index: 3, name: 'Тревожная сирена', color: '#ef4444', emoji: '🚨' },
    ],
    cues: [
      { id: 'hc1', roleIndex: 0, startSec: 0.8, endSec: 3.9, text: 'Слушайте план: идём тихо, как ниндзя. Ни единого лишнего звука!', emotion: 'Напряжённый шёпот' },
      { id: 'hc2', roleIndex: 1, startSec: 4.2, endSec: 7.3, text: 'Я взломал пентагон... ой, нет, я случайно заказал три ролла.', emotion: 'Нервное хихиканье' },
      { id: 'hc3', roleIndex: 2, startSec: 7.6, endSec: 10.7, text: 'Ммм... кто там шуршит? Если это курьер, клади на вахту...', emotion: 'Сонное бормотание' },
      { id: 'hc4', roleIndex: 3, startSec: 11.0, endSec: 13.8, text: 'ВИУ-ВИУ-ВИУ! ТРЕВОГА! КТО-ТО НАСТУПИЛ НА ЛАЗЕР!', emotion: 'Оглушительная сирена' },
      { id: 'hc5', roleIndex: 0, startSec: 14.1, endSec: 17.2, text: 'Отключи сирену! Я говорил не брать с собой хрустящие чипсы!', emotion: 'Злой шёпот' },
      { id: 'hc6', roleIndex: 1, startSec: 17.5, endSec: 20.6, text: 'Готово! Сейф открыт! Внутри... годовой запас носков и скрепки?!', emotion: 'Полное разочарование' },
      { id: 'hc7', roleIndex: 2, startSec: 20.9, endSec: 24.0, text: 'Ребята, вы банк с офисом бухгалтерии перепутали. Возьмите степлер.', emotion: 'Зевает от скуки' },
      { id: 'hc8', roleIndex: 3, startSec: 24.3, endSec: 26.6, text: 'БИП-БИП! Смена окончена! Всем спокойной ночи!', emotion: 'Дружелюбный робот' },
      { id: 'hc9', roleIndex: 0, startSec: 26.8, endSec: 28.8, text: 'Хватаем степлер и валим через окно!', emotion: 'Командный побег' },
    ],
  },
];

export function getBuiltinDubScene(id: string): DubScene | undefined {
  return BUILTIN_DUB_SCENES.find((s) => s.id === id);
}

// ═══════════════════════════════════════════════════════════════════════════
// YOUTUBE URL PARSER
// ═══════════════════════════════════════════════════════════════════════════

const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;

/** Извлекает 11-символьный YouTube ID из watch/shorts/embed/youtu.be ссылок. */
export function parseYoutubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed.startsWith('http://') || trimmed.startsWith('https://') ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  let candidate: string | null = null;

  if (host === 'youtu.be') {
    const seg = url.pathname.split('/').filter(Boolean)[0] ?? '';
    candidate = seg;
  } else if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    const vParam = url.searchParams.get('v');
    if (vParam) {
      candidate = vParam;
    } else {
      const parts = url.pathname.split('/').filter(Boolean);
      const first = parts[0]?.toLowerCase() ?? '';
      if ((first === 'shorts' || first === 'embed' || first === 'live' || first === 'v') && parts[1]) {
        candidate = parts[1];
      }
    }
  }

  return candidate && YT_ID_RE.test(candidate) ? candidate : null;
}

// ═══════════════════════════════════════════════════════════════════════════
// INTERNET CLIP SEARCH (INTERNET ARCHIVE + WIKIMEDIA COMMONS)
// ═══════════════════════════════════════════════════════════════════════════

const SEARCH_DEADLINE_MS = 5_400;
const ARCHIVE_META_TIMEOUT_MS = 2_500;
const FETCH_HEADERS = {
  'user-agent': 'DisBotDubStudio/1.0 (+https://archive.org; party-game-clip-search)',
  accept: 'application/json',
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function asString(v: unknown): string {
  if (typeof v === 'string') return v;
  if (Array.isArray(v) && typeof v[0] === 'string') return v[0];
  return '';
}

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRuntimeSec(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.round(raw);
  }
  const str = asString(raw).trim();
  if (!str) return 30;
  if (/^\d+(\.\d+)?$/.test(str)) {
    return Math.max(5, Math.round(Number(str)));
  }
  const parts = str.split(':').map((p) => Number(p));
  if (parts.length >= 2 && parts.every((n) => Number.isFinite(n) && n >= 0)) {
    if (parts.length === 2) return Math.max(5, Math.round((parts[0] ?? 0) * 60 + (parts[1] ?? 0)));
    if (parts.length === 3) {
      return Math.max(5, Math.round((parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0)));
    }
  }
  return 30;
}

async function fetchJsonWithTimeout(url: string, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: FETCH_HEADERS,
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveArchiveMp4(
  identifier: string,
  title: string,
  description: string,
  fallbackRuntimeSec: number,
  timeoutMs: number,
): Promise<DubSearchResult | null> {
  const metaUrl = `https://archive.org/metadata/${encodeURIComponent(identifier)}/files`;
  const raw = await fetchJsonWithTimeout(metaUrl, timeoutMs);
  if (!isRecord(raw) || !Array.isArray(raw.result)) return null;

  let bestName = '';
  let bestSize = Number.POSITIVE_INFINITY;
  let bestDur = fallbackRuntimeSec;

  for (const item of raw.result) {
    if (!isRecord(item)) continue;
    const name = asString(item.name);
    if (!name) continue;
    const lower = name.toLowerCase();
    if (!lower.endsWith('.mp4') && !lower.endsWith('.webm')) continue;
    if (lower.includes('.ia.mp4') === false && lower.includes('_thumbs')) continue;

    const sizeNum = Number(item.size ?? 0);
    const sizeOk = Number.isFinite(sizeNum) && sizeNum > 10_000 ? sizeNum : 50_000_000;
    const isMp4 = lower.endsWith('.mp4');
    // Prefer compact H.264 MP4 previews (< 150 MB)
    const rankScore = (isMp4 ? 0 : 1_000_000_000) + sizeOk;
    if (rankScore < bestSize) {
      bestSize = rankScore;
      bestName = name;
      if (item.length !== undefined) {
        bestDur = parseRuntimeSec(item.length);
      }
    }
  }

  if (!bestName) return null;

  const encodedPath = bestName
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');

  return {
    id: `ia-${identifier}`,
    title: title.slice(0, 90) || identifier,
    source: 'archive',
    durationSec: Math.max(10, Math.min(3600, bestDur)),
    videoUrl: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodedPath}`,
    thumbUrl: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
    description: stripHtmlTags(description).slice(0, 140),
  };
}

async function searchInternetArchive(
  query: string,
  deadlineMs: number,
  onResult?: (item: DubSearchResult) => void,
): Promise<DubSearchResult[]> {
  const cleanQ = query
    .replace(/[:"()[\]{}^~*?\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const lucene = cleanQ
    ? `(${cleanQ}) AND mediatype:movies AND format:("h.264" OR "MPEG4")`
    : `mediatype:movies AND format:("h.264" OR "MPEG4") AND subject:(comedy OR cartoon OR animation)`;

  const searchUrl =
    'https://archive.org/advancedsearch.php?' +
    new URLSearchParams({
      q: lucene,
      'fl[]': 'identifier',
      output: 'json',
      rows: '10',
      page: '1',
      'sort[]': 'downloads desc',
    }).toString() +
    '&fl[]=title&fl[]=description&fl[]=runtime';

  const remainingForSearch = Math.max(700, Math.min(2_200, deadlineMs - Date.now()));
  const raw = await fetchJsonWithTimeout(searchUrl, remainingForSearch);
  if (!isRecord(raw) || !isRecord(raw.response) || !Array.isArray(raw.response.docs)) {
    return [];
  }

  const docs = raw.response.docs.slice(0, 6);
  const metaTimeout = Math.max(500, Math.min(ARCHIVE_META_TIMEOUT_MS, deadlineMs - Date.now() - 100));
  if (metaTimeout <= 300) return [];

  const out: DubSearchResult[] = [];
  await Promise.allSettled(
    docs.map(async (doc) => {
      if (!isRecord(doc)) return;
      const identifier = asString(doc.identifier).trim();
      if (!identifier) return;
      const title = asString(doc.title).trim() || identifier;
      const desc = asString(doc.description);
      const runtimeSec = parseRuntimeSec(doc.runtime);
      const item = await resolveArchiveMp4(identifier, title, desc, runtimeSec, metaTimeout);
      if (item) {
        out.push(item);
        onResult?.(item);
      }
    }),
  );

  return out;
}

async function searchWikimediaVideos(query: string, deadlineMs: number): Promise<DubSearchResult[]> {
  const cleanQ = query.trim() || 'cartoon comedy';
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: `${cleanQ} filetype:video`,
    gsrlimit: '10',
    prop: 'videoinfo|imageinfo',
    viprop: 'url|mime|duration|extmetadata',
    iiprop: 'url|mime|extmetadata',
    iiurlwidth: '320',
    format: 'json',
    origin: '*',
  });

  const timeoutMs = Math.max(800, Math.min(3_800, deadlineMs - Date.now()));
  const raw = await fetchJsonWithTimeout(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, timeoutMs);
  if (!isRecord(raw) || !isRecord(raw.query) || !isRecord(raw.query.pages)) {
    return [];
  }

  const results: DubSearchResult[] = [];
  for (const pageVal of Object.values(raw.query.pages)) {
    if (!isRecord(pageVal)) continue;
    const rawTitle = asString(pageVal.title);
    const infoList = Array.isArray(pageVal.videoinfo)
      ? pageVal.videoinfo
      : Array.isArray(pageVal.imageinfo)
        ? pageVal.imageinfo
        : [];
    const info = infoList[0];
    if (!isRecord(info)) continue;

    const mime = asString(info.mime).toLowerCase();
    if (!mime.includes('webm') && !mime.includes('mp4')) continue;
    const videoUrl = asString(info.url);
    if (!videoUrl.startsWith('https://')) continue;

    const thumbUrl = asString(info.thumburl);
    const durRaw = info.duration;
    const durationSec = typeof durRaw === 'number' && Number.isFinite(durRaw) && durRaw > 0
      ? Math.max(5, Math.round(durRaw))
      : 30;

    let desc = '';
    if (isRecord(info.extmetadata) && isRecord(info.extmetadata.ImageDescription)) {
      desc = stripHtmlTags(asString(info.extmetadata.ImageDescription.value));
    }

    const cleanTitle = rawTitle
      .replace(/^File:/i, '')
      .replace(/\.(webm|mp4|ogv|ogg)$/i, '')
      .replace(/_/g, ' ')
      .trim()
      .slice(0, 90);

    const pageId = String(pageVal.pageid ?? results.length);
    results.push({
      id: `wm-${pageId}`,
      title: cleanTitle || 'Wikimedia Clip',
      source: 'wikimedia',
      durationSec: Math.min(3600, durationSec),
      videoUrl,
      thumbUrl,
      description: desc.slice(0, 140),
    });
  }

  return results;
}

const RU_TO_EN_VIDEO_MAP: ReadonlyArray<readonly [RegExp, string]> = [
  [/мульт|мультик|анимац/i, 'cartoon animation'],
  [/аниме|япон/i, 'anime cartoon'],
  [/космос|галактик|планет|ракет|нло/i, 'space sci-fi rocket'],
  [/нуар|детектив|мафи|полиц|криминал/i, 'film noir detective'],
  [/комед|смеш|угар|мем|прикол/i, 'comedy slapstick funny'],
  [/кот|котик|кошк/i, 'cat kitten funny'],
  [/собак|пёс|пес|щен/i, 'dog puppy'],
  [/ужас|хоррор|монстр|зомби|призрак/i, 'horror monster classic'],
  [/экшен|боевик|погон|драк/i, 'action chase fight'],
  [/реклам|тв|телевиз/i, 'vintage commercial tv'],
  [/робот|фантаст|кибер|будущ/i, 'robot sci-fi future'],
  [/машин|гонк|авто/i, 'car race chase'],
  [/природ|океан|море|лес|животн/i, 'wildlife ocean nature'],
  [/вестерн|ковбой/i, 'western cowboy'],
  [/кино|фильм|сцена/i, 'classic movie scene'],
];

function matchMappedVideoTopic(rawQuery: string): string | null {
  for (const [re, en] of RU_TO_EN_VIDEO_MAP) {
    if (re.test(rawQuery)) return en;
  }
  return null;
}

function pickRelaxedKeyword(enQuery: string, rawRuQuery: string): string | null {
  const mapped = /[а-яё]/i.test(rawRuQuery) ? matchMappedVideoTopic(rawRuQuery) : null;
  const words = enQuery
    .replace(/[^a-z0-9\s-]/gi, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !/^(?:the|and|for|with|from|movie|video|clip)$/i.test(w));

  if (words.length >= 2) {
    const longest = [...words].sort((a, b) => b.length - a.length)[0];
    if (longest && longest.toLowerCase() !== enQuery.toLowerCase()) {
      return longest;
    }
  }
  if (mapped && mapped.toLowerCase() !== enQuery.toLowerCase()) {
    return mapped;
  }
  return null;
}

async function resolveDubQueries(rawQuery: string): Promise<{
  enQuery: string;
  cyrillicQuery: string | null;
  effectiveRaw: string;
}> {
  const trimmed = rawQuery.replace(/\s+/g, ' ').trim().slice(0, 100);
  if (!trimmed) {
    return { enQuery: '', cyrillicQuery: null, effectiveRaw: '' };
  }

  const effectiveRaw = flipKeyboardLayout(trimmed) ?? trimmed;
  const hasCyr = /[а-яё]/i.test(effectiveRaw);
  if (!hasCyr) {
    return { enQuery: effectiveRaw, cyrillicQuery: null, effectiveRaw };
  }

  const mapped = matchMappedVideoTopic(effectiveRaw);
  const translated = await translateQueryGtx(effectiveRaw, 'en');
  const enQuery =
    translated?.trim() ||
    mapped ||
    transliterateRuToLat(effectiveRaw).replace(/[^a-z0-9\s-]/gi, ' ').replace(/\s+/g, ' ').trim();

  return {
    enQuery: enQuery || 'comedy cartoon movie',
    cyrillicQuery: effectiveRaw,
    effectiveRaw,
  };
}

function dedupeDubResults(items: readonly DubSearchResult[], limit = 16): DubSearchResult[] {
  const seenUrls = new Set<string>();
  const deduped: DubSearchResult[] = [];
  for (const item of items) {
    if (!item.videoUrl || seenUrls.has(item.videoUrl)) continue;
    seenUrls.add(item.videoUrl);
    deduped.push(item);
    if (deduped.length >= limit) break;
  }
  return deduped;
}

/**
 * Ищет бесплатные видеоотрывки в Internet Archive и Wikimedia Commons параллельно:
 * - авто-исправляет раскладку клавиатуры;
 * - переводит ЛЮБЫЕ русские запросы на английский через Google Translate GTX + быстрый словарь тем (и одновременно ищет кириллицей в Wikimedia Commons);
 * - при слабой выдаче (< 3 клипов) мягко расширяет запрос по ключевому слову, а при 0 результатах — отдаёт подборку классических клипов.
 * Никогда не бросает исключений — укладывается в общий дедлайн <= 5.4с.
 */
export async function searchInternetDubClips(query: string): Promise<DubSearchResult[]> {
  const deadlineMs = Date.now() + SEARCH_DEADLINE_MS;
  const { enQuery, cyrillicQuery, effectiveRaw } = await resolveDubQueries(query);

  const collected: DubSearchResult[] = [];
  const pushLive = (item: DubSearchResult): void => {
    collected.push(item);
  };
  const runBatch = async (tasks: readonly Promise<DubSearchResult[]>[], batchDeadlineMs: number): Promise<void> => {
    const remaining = Math.min(deadlineMs, batchDeadlineMs) - Date.now();
    if (remaining <= 250 || tasks.length === 0) return;
    const wrapped = tasks.map((p) =>
      p
        .then((items) => {
          collected.push(...items);
          return items;
        })
        .catch(() => [] as DubSearchResult[]),
    );
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, remaining);
    });
    await Promise.race([Promise.allSettled(wrapped), timeoutPromise]);
    if (timer !== undefined) clearTimeout(timer);
  };

  // Round 1: Parallel Internet Archive (EN, streaming results) + Wikimedia Commons (EN + optional RU)
  const round1Deadline = Math.min(deadlineMs, Date.now() + 3_500);
  const round1Tasks: Promise<DubSearchResult[]>[] = [
    searchInternetArchive(enQuery, round1Deadline, pushLive),
    searchWikimediaVideos(enQuery || 'cartoon', round1Deadline),
  ];
  if (cyrillicQuery && cyrillicQuery.toLowerCase() !== enQuery.toLowerCase()) {
    round1Tasks.push(searchWikimediaVideos(cyrillicQuery, round1Deadline));
  }
  await runBatch(round1Tasks, round1Deadline);

  let deduped = dedupeDubResults(collected);

  // Round 2: Relaxed fallback if primary returned < 3 clips and budget remains
  if (deduped.length < 3 && enQuery && deadlineMs - Date.now() > 750) {
    const relaxed = pickRelaxedKeyword(enQuery, effectiveRaw);
    if (relaxed) {
      const round2Deadline = Math.min(deadlineMs, Date.now() + 1_800);
      await runBatch(
        [
          searchInternetArchive(relaxed, round2Deadline, pushLive),
          searchWikimediaVideos(relaxed, round2Deadline),
        ],
        round2Deadline,
      );
      deduped = dedupeDubResults(collected);
    }
  }

  // Round 3: Last-resort non-empty fallback only if zero results came back
  if (deduped.length === 0 && deadlineMs - Date.now() > 600) {
    await runBatch(
      [
        searchWikimediaVideos('cartoon', deadlineMs),
        searchInternetArchive('comedy cartoon movie', deadlineMs, pushLive),
      ],
      deadlineMs,
    );
    deduped = dedupeDubResults(collected);
  }

  return deduped;
}

// ═══════════════════════════════════════════════════════════════════════════
// IN-MEMORY MEDIA STORE (FIFO EVICTION, STRICT < 40 MB RAM CAP)
// ═══════════════════════════════════════════════════════════════════════════

export const MAX_DUB_VIDEO_BYTES = 20 * 1024 * 1024;
export const MAX_DUB_AUDIO_BYTES = 2 * 1024 * 1024;
const MAX_DUB_STORE_BYTES = 38 * 1024 * 1024;
const MAX_DUB_STORE_ENTRIES = 240;

const DUB_MEDIA_ID_RE = /^(vid|aud)-[0-9a-f]{16}$/;

interface StoredDubMedia {
  buf: Buffer;
  mime: string;
  kind: 'video' | 'audio';
}

const mediaStore = new Map<string, StoredDubMedia>();
let totalStoredBytes = 0;

function sanitizeMediaMime(rawMime: string, kind: 'video' | 'audio'): string {
  const base = rawMime.split(';')[0]?.trim().toLowerCase() ?? '';
  if (kind === 'video') {
    if (base === 'video/mp4' || base === 'video/webm' || base === 'video/ogg' || base === 'video/quicktime') {
      return base;
    }
    return 'video/mp4';
  }
  if (
    base === 'audio/webm' ||
    base === 'audio/ogg' ||
    base === 'audio/mp4' ||
    base === 'audio/mpeg' ||
    base === 'audio/wav' ||
    base === 'audio/aac' ||
    base === 'video/webm'
  ) {
    return base === 'video/webm' ? 'audio/webm' : base;
  }
  return 'audio/webm';
}

export function isValidDubMediaId(id: string): boolean {
  return DUB_MEDIA_ID_RE.test(id);
}

/** Сохраняет загруженное видео или записанный голосовой дубль в RAM с FIFO-очисткой (< 40 МБ). */
export function saveDubMedia(buf: Buffer, mime: string, kind: 'video' | 'audio'): string {
  if (!Buffer.isBuffer(buf) || buf.length === 0) {
    throw new Error('Пустой медиафайл.');
  }
  const maxForKind = kind === 'video' ? MAX_DUB_VIDEO_BYTES : MAX_DUB_AUDIO_BYTES;
  if (buf.length > maxForKind) {
    const mb = Math.round(maxForKind / (1024 * 1024));
    throw new Error(`Файл превышает лимит ${mb} МБ.`);
  }

  // FIFO eviction while exceeding RAM or entry count cap
  while (
    mediaStore.size > 0 &&
    (totalStoredBytes + buf.length > MAX_DUB_STORE_BYTES || mediaStore.size >= MAX_DUB_STORE_ENTRIES)
  ) {
    const oldestKey = mediaStore.keys().next().value;
    if (oldestKey === undefined) break;
    const oldest = mediaStore.get(oldestKey);
    mediaStore.delete(oldestKey);
    if (oldest) {
      totalStoredBytes = Math.max(0, totalStoredBytes - oldest.buf.length);
    }
  }

  const prefix = kind === 'video' ? 'vid' : 'aud';
  const id = `${prefix}-${randomBytes(8).toString('hex')}`;
  const safeMime = sanitizeMediaMime(mime, kind);
  mediaStore.set(id, { buf, mime: safeMime, kind });
  totalStoredBytes += buf.length;
  return id;
}

export function getDubMedia(id: string): { buf: Buffer; mime: string; kind: 'video' | 'audio' } | null {
  if (!isValidDubMediaId(id)) return null;
  const entry = mediaStore.get(id);
  return entry ? { buf: entry.buf, mime: entry.mime, kind: entry.kind } : null;
}

export function getDubMediaStoreStats(): { count: number; totalBytes: number; maxBytes: number } {
  return {
    count: mediaStore.size,
    totalBytes: totalStoredBytes,
    maxBytes: MAX_DUB_STORE_BYTES,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// GROQ WHISPER AUTO-TRANSCRIPTION (OPTIONAL FREE `GROQ_API_KEY` IN .env)
// ═══════════════════════════════════════════════════════════════════════════

const MAX_WHISPER_BYTES = 24 * 1024 * 1024;
const WHISPER_TIMEOUT_MS = 28_000;
const MAX_MEDIA_REDIRECTS = 3;

function isPrivateOrLocalIpv4(ip: string): boolean {
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(ip);
  if (!m) return true;
  const nums = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = nums as [number, number, number, number];
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

function parseMediaIpv6Groups(rawIp: string): number[] | null {
  const ip = rawIp.toLowerCase().split('%')[0] ?? '';
  const doubleColon = ip.split('::');
  if (doubleColon.length > 2) return null;

  const parsePart = (part: string): number[] | null => {
    if (!part) return [];
    const tokens = part.split(':');
    const out: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i]!;
      if (tok.includes('.')) {
        if (i !== tokens.length - 1) return null;
        const v4 = tok.split('.').map((p) => Number(p));
        if (v4.length !== 4 || v4.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
        out.push(((v4[0]! << 8) | v4[1]!) >>> 0);
        out.push(((v4[2]! << 8) | v4[3]!) >>> 0);
      } else {
        if (!/^[0-9a-f]{1,4}$/.test(tok)) return null;
        out.push(parseInt(tok, 16));
      }
    }
    return out;
  };

  const left = parsePart(doubleColon[0] ?? '');
  if (!left) return null;
  if (doubleColon.length === 1) {
    return left.length === 8 ? left : null;
  }
  const right = parsePart(doubleColon[1] ?? '');
  if (!right) return null;
  const missing = 8 - left.length - right.length;
  if (missing < 1) return null;
  return [...left, ...new Array<number>(missing).fill(0), ...right];
}

function isPrivateOrLocalIp(rawIp: string): boolean {
  const ip = rawIp.trim().replace(/^\[|\]$/g, '');
  const family = isIP(ip);
  if (family === 4) return isPrivateOrLocalIpv4(ip);
  if (family === 6) {
    const g = parseMediaIpv6Groups(ip);
    if (!g) return true;
    if (g.every((v) => v === 0)) return true; // ::
    if (g.slice(0, 7).every((v) => v === 0) && g[7] === 1) return true; // ::1
    // IPv4-mapped ::ffff:a.b.c.d
    if (g.slice(0, 5).every((v) => v === 0) && g[5] === 0xffff) {
      const v4 = `${g[6]! >> 8}.${g[6]! & 0xff}.${g[7]! >> 8}.${g[7]! & 0xff}`;
      return isPrivateOrLocalIpv4(v4);
    }
    // IPv4-compatible ::a.b.c.d
    if (g.slice(0, 6).every((v) => v === 0) && (g[6]! !== 0 || g[7]! > 1)) {
      const v4 = `${g[6]! >> 8}.${g[6]! & 0xff}.${g[7]! >> 8}.${g[7]! & 0xff}`;
      return isPrivateOrLocalIpv4(v4);
    }
    const g0 = g[0]!;
    if ((g0 & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
    if ((g0 & 0xfe00) === 0xfc00) return true; // fc00::/7 ULA
    if ((g0 & 0xff00) === 0xff00) return true; // ff00::/8 multicast
    return false;
  }
  return true;
}

async function assertSafePublicMediaUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Некорректный URL видео.');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Разрешены только http/https ссылки на видео.');
  }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (
    !host ||
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new Error('Локальные адреса запрещены.');
  }
  if (isIP(host) !== 0) {
    if (isPrivateOrLocalIp(host)) throw new Error('Приватные IP-адреса запрещены.');
  } else {
    const recs = await lookup(host, { all: true }).catch(() => []);
    if (recs.length === 0 || recs.some((r) => isPrivateOrLocalIp(r.address))) {
      throw new Error('Не удалось безопасно разрешить адрес видео.');
    }
  }
  return parsed;
}

async function fetchSafePublicMediaBuffer(rawUrl: string): Promise<{ buf: Buffer; mime: string; ext: string }> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 16_000);
  try {
    let currentUrl = await assertSafePublicMediaUrl(rawUrl);
    let response: Response | null = null;

    for (let hop = 0; hop <= MAX_MEDIA_REDIRECTS; hop++) {
      const res = await fetch(currentUrl.toString(), {
        signal: ac.signal,
        redirect: 'manual',
        headers: FETCH_HEADERS,
      });

      if (res.status >= 300 && res.status < 400) {
        await res.body?.cancel().catch(() => {});
        const loc = res.headers.get('location');
        if (!loc) {
          throw new Error(`Сервер вернул редирект (${res.status}) без заголовка Location.`);
        }
        if (hop === MAX_MEDIA_REDIRECTS) {
          throw new Error('Слишком много редиректов при загрузке видео (максимум 3).');
        }
        let nextUrl: URL;
        try {
          nextUrl = new URL(loc, currentUrl);
        } catch {
          throw new Error('Некорректный адрес редиректа при загрузке видео.');
        }
        currentUrl = await assertSafePublicMediaUrl(nextUrl.toString());
        continue;
      }

      response = res;
      break;
    }

    if (!response) {
      throw new Error('Не удалось получить ответ от сервера видео.');
    }
    if (!response.ok) throw new Error(`Не удалось скачать видео для расшифровки (HTTP ${response.status}).`);
    const cl = Number(response.headers.get('content-length') ?? 0);
    if (Number.isFinite(cl) && cl > MAX_WHISPER_BYTES) {
      await response.body?.cancel().catch(() => {});
      throw new Error('Видео больше 24 МБ — выбери более короткий ролик или загрузи обрезанный .mp4.');
    }
    const chunks: Buffer[] = [];
    let total = 0;
    if (response.body) {
      const reader = response.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        total += value.byteLength;
        if (total > MAX_WHISPER_BYTES) {
          await reader.cancel().catch(() => {});
          throw new Error('Видео превышает лимит 24 МБ для Whisper.');
        }
        chunks.push(Buffer.from(value));
      }
    } else {
      const ab = await response.arrayBuffer();
      if (ab.byteLength > MAX_WHISPER_BYTES) throw new Error('Видео превышает лимит 24 МБ для Whisper.');
      total = ab.byteLength;
      chunks.push(Buffer.from(ab));
    }
    const ct = (response.headers.get('content-type') ?? 'video/mp4').split(';')[0]?.trim().toLowerCase() ?? 'video/mp4';
    const ext = ct.includes('webm') ? 'webm' : ct.includes('ogg') ? 'ogg' : 'mp4';
    return { buf: Buffer.concat(chunks, total), mime: ct || 'video/mp4', ext };
  } finally {
    clearTimeout(timer);
  }
}

export function isGroqWhisperConfigured(): boolean {
  return Boolean(process.env.GROQ_API_KEY?.trim());
}

interface GroqVerboseSegment {
  start?: number;
  end?: number;
  text?: string;
}

interface GroqVerboseResponse {
  language?: string;
  text?: string;
  segments?: GroqVerboseSegment[];
}

/**
 * Автоматически расшифровывает речь из загруженного `.mp4/.webm` или внешнего видеоклипа
 * через бесплатный Groq Whisper (`whisper-large-v3-turbo`) и раскладывает таймкодированные реплики по ролям!
 */
export async function transcribeDubMediaWithGroq(options: {
  mediaId?: string;
  videoUrl?: string;
  startSec?: number;
  durationSec?: number;
  roleCount?: number;
  language?: string;
}): Promise<{ cues: DubCue[]; language: string }> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('Не задан GROQ_API_KEY в .env хостинга (бесплатный ключ на console.groq.com/keys).');
  }

  let buf: Buffer;
  let mime = 'video/mp4';
  let ext = 'mp4';

  if (options.mediaId) {
    const stored = getDubMedia(options.mediaId);
    if (!stored) throw new Error('Загруженное видео не найдено в памяти сервера.');
    buf = stored.buf;
    mime = stored.mime;
    ext = mime.includes('webm') ? 'webm' : mime.includes('ogg') ? 'ogg' : 'mp4';
  } else if (options.videoUrl) {
    const urlStr = options.videoUrl.trim();
    const localMatch = /^\/api\/games\/dub\/media\/([a-z0-9-]+)$/i.exec(urlStr);
    if (localMatch?.[1]) {
      const stored = getDubMedia(localMatch[1]);
      if (!stored) throw new Error('Загруженное видео не найдено в памяти сервера.');
      buf = stored.buf;
      mime = stored.mime;
      ext = mime.includes('webm') ? 'webm' : 'mp4';
    } else {
      const fetched = await fetchSafePublicMediaBuffer(urlStr);
      buf = fetched.buf;
      mime = fetched.mime;
      ext = fetched.ext;
    }
  } else {
    throw new Error('Укажи видеофайл или прямую ссылку на .mp4/.webm (YouTube-ссылки сначала нужно скачать файлом).');
  }

  const form = new FormData();
  const blob = new Blob([new Uint8Array(buf)], { type: mime });
  form.append('file', blob, `clip.${ext}`);
  form.append('model', 'whisper-large-v3-turbo');
  form.append('response_format', 'verbose_json');
  form.append('timestamp_granularities[]', 'segment');
  if (options.language && /^[a-z]{2}$/i.test(options.language.trim())) {
    form.append('language', options.language.trim().toLowerCase());
  }

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), WHISPER_TIMEOUT_MS);
  try {
    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      signal: ac.signal,
      headers: {
        authorization: `Bearer ${apiKey}`,
      },
      body: form,
    });
    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      throw new Error(`Groq Whisper вернул HTTP ${res.status}${errTxt ? `: ${errTxt.slice(0, 120)}` : ''}`);
    }

    const payload = (await res.json()) as GroqVerboseResponse;
    const rawSegs = Array.isArray(payload.segments) ? payload.segments : [];
    const winStart = Math.max(0, Number(options.startSec ?? 0) || 0);
    const winDur = Math.max(10, Math.min(90, Number(options.durationSec ?? 30) || 30));
    const winEnd = winStart + winDur;
    const rolesN = Math.max(1, Math.min(4, Number(options.roleCount ?? 3) || 3));

    const filtered = rawSegs.filter((s) => {
      const txt = typeof s.text === 'string' ? s.text.trim() : '';
      if (!txt) return false;
      const st = Number(s.start ?? 0);
      const en = Number(s.end ?? st + 2);
      return en > winStart && st < winEnd;
    });

    const chosen = filtered.length > 0 ? filtered : rawSegs.filter((s) => typeof s.text === 'string' && s.text.trim());
    const emotions = ['Оригинал · живо', 'Выразительно', 'С эмоцией', 'Драматично', 'Бодро', 'С характером'];
    const cues: DubCue[] = [];

    for (let i = 0; i < Math.min(18, chosen.length); i++) {
      const seg = chosen[i]!;
      const txt = (seg.text ?? '').trim().slice(0, 180);
      if (!txt) continue;
      const relStart = Math.max(0.2, Math.round(((Number(seg.start ?? 0) - winStart) || i * 3) * 10) / 10);
      const rawEnd = Math.round(((Number(seg.end ?? relStart + 3) - winStart) || relStart + 3) * 10) / 10;
      const relEnd = Math.min(winDur - 0.2, Math.max(relStart + 1.1, rawEnd));
      if (relStart >= winDur - 0.5) continue;
      cues.push({
        id: `wh${i + 1}`,
        roleIndex: i % rolesN,
        startSec: relStart,
        endSec: relEnd,
        text: txt,
        emotion: emotions[i % emotions.length]!,
      });
    }

    if (cues.length === 0) {
      throw new Error('В этом отрезке видео не распознано речи (попробуй другой фрагмент или режим Импровизации).');
    }
    return { cues, language: payload.language ?? 'auto' };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Превышено время ожидания Groq Whisper (28 сек).');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
