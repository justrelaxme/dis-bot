import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { z } from 'zod';

/**
 * У zod два независимых места, откуда берётся текст ошибки, и они не перекрывают
 * друг друга:
 *   - `{ error }` в конструкторе схемы покрывает только базовую проверку типа
 *     (значение отсутствует или не той природы);
 *   - второй аргумент `.min()` / `.regex()` покрывает только своё уточнение
 *     (значение есть и нужного типа, но не проходит проверку).
 * Указать сообщение лишь в одном месте — значит получить английский текст zod в
 * другом. Поэтому оно передаётся в оба и хранится константой, чтобы не разъехалось.
 */
const SNOWFLAKE_MSG = 'ожидается Discord snowflake из 17–20 цифр';
const REQUIRED_MSG = 'обязателен';
const PORT_MSG = 'ожидается целое число порта от 1 до 65535';
const DATABASE_URL_MSG = 'ожидается URL Postgres вида postgres://... или postgresql://...';
const REDIS_URL_MSG = 'ожидается URL Redis вида redis://... или rediss://...';

const snowflake = z.string({ error: SNOWFLAKE_MSG }).regex(/^\d{17,20}$/, SNOWFLAKE_MSG);

const requiredString = () => z.string({ error: REQUIRED_MSG }).min(1, REQUIRED_MSG);

const databaseUrl = z.string({ error: DATABASE_URL_MSG }).regex(/^postgres(ql)?:\/\/.+/, DATABASE_URL_MSG);

const redisUrl = z.string({ error: REDIS_URL_MSG }).regex(/^rediss?:\/\/.+/, REDIS_URL_MSG);

const emptyToUndefined = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema);

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'], { error: 'допустимо: development, test, production' })
    .default('development'),
  LOG_LEVEL: z
    .enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal'], {
      error: 'допустимо: trace, debug, info, warn, error, fatal',
    })
    .default('info'),

  DISCORD_TOKEN: requiredString(),
  DISCORD_APP_ID: snowflake,
  DISCORD_GUILD_ID: snowflake,

  DATABASE_URL: databaseUrl,
  REDIS_URL: redisUrl,

  HTTP_PORT: z.coerce
    .number({ error: PORT_MSG })
    .int(PORT_MSG)
    .min(1, PORT_MSG)
    .max(65535, PORT_MSG)
    .default(3000),
  PUBLIC_BASE_URL: z.url('ожидается абсолютный URL'),

  STEAM_API_KEY: emptyToUndefined(z.string().min(1).optional()),
  /**
   * Ключ `api.deadlock-api.com` (передаётся в `X-API-KEY`). Необязателен: стандартные
   * публичные запросы работают и без него, а при повышенных лимитах или закрытии эндпоинта
   * ключ позволяет проверять матчи и читать ранги Deadlock.
   */
  DEADLOCK_API_KEY: emptyToUndefined(z.string().min(1).optional()),
  RIOT_API_KEY: emptyToUndefined(z.string().min(1).optional()),

  /**
   * Cookie аккаунта HoYoLAB — строкой целиком, как её отдаёт браузер (важны `ltoken_v2` и
   * `ltuid_v2`). Единственный способ прочитать полный состав аккаунта Genshin: публичного API
   * у HoYoverse нет, а внутренний без авторизации не отвечает.
   *
   * Ключ здесь **владельца бота, а не игроков**: cookie нужны только чтобы запрос приняли,
   * данные при этом отдаются про любой UID с публичной Летописью. Чужие ключи бот не
   * спрашивает.
   *
   * Без переменной состав остаётся заявленным игроком — как ранг Valorant. Ничего не ломается.
   */
  HOYOLAB_COOKIE: emptyToUndefined(z.string().min(1).optional()),

  /**
   * Применять миграции при старте. По умолчанию да: на платформах с одним контейнером
   * отдельного шага миграций нет, и без этого первый же деплой с новой колонкой уронил бы
   * бота. В docker-compose миграции делает отдельный сервис, и повторный прогон здесь —
   * пустая операция, потому что drizzle применяет только неприменённое.
   */
  MIGRATE_ON_START: z
    .enum(['true', 'false'], { error: 'допустимо: true или false' })
    .default('true')
    .transform((value) => value === 'true'),

  /**
   * Регистрировать slash-команды при старте. По умолчанию да, и по той же причине, что и
   * миграции: отдельный шаг для этого существовал, но требовал `tsx` — а он devDependency,
   * и установка без dev-зависимостей оставляла деплой без нового набора команд. Молча:
   * бот поднимался, работал, и только команды оставались прошлыми.
   *
   * Один PUT на запуск в лимиты не упирается (их двести в сутки на сервер), а набор команд
   * при этом всегда тот, что в коде. Выключать стоит там, где команды ставят отдельным
   * шагом и лишнее обращение к Discord при каждом перезапуске не нужно.
   */
  DEPLOY_COMMANDS_ON_START: z
    .enum(['true', 'false'], { error: 'допустимо: true или false' })
    .default('true')
    .transform((value) => value === 'true'),

  /**
   * Где лежат файлы миграций. По умолчанию относительно рабочего каталога — так удобно в
   * разработке. В образе задан абсолютный путь: рабочий каталог процесса выбирает
   * платформа, и относительный путь искал бы миграции там, куда она нас поставит.
   */
  MIGRATIONS_DIR: z.string().min(1).default('src/core/db/migrations'),

  /**
   * Отдавать ли `/metrics`. Выключено по умолчанию: раньше этот путь закрывал от внешнего
   * мира только Caddy, то есть защита жила в обвязке. На платформе, которая даёт домен
   * сама и Caddy не имеет, счётчики оказались бы публичными — имена команд, число ошибок,
   * имена провайдеров. Если endpoint не должен быть виден снаружи, это должен решать код:
   * обвязка может отсутствовать, а код едет вместе с приложением.
   */
  METRICS_ENABLED: z
    .enum(['true', 'false'], { error: 'допустимо: true или false' })
    .default('false')
    .transform((value) => value === 'true'),

  /**
   * Бэкап включён по умолчанию, и это осознанно: потеря Postgres — безвозвратная потеря
   * уровней, монет и всей турнирной летописи, а выключенный по умолчанию бэкап включают
   * ровно на следующий день после того, как он понадобился. Отказ бэкапа бота не роняет.
   */
  BACKUP_ENABLED: z
    .enum(['true', 'false'], { error: 'допустимо: true или false' })
    .default('true')
    .transform((value) => value === 'true'),
  /**
   * Куда складывать дампы перед отправкой. По умолчанию во временный каталог системы: в
   * образе рабочий каталог принадлежит root, а бот работает как `node`, и `./backups` там
   * просто не создаётся — бэкап падал бы каждую ночь с EACCES. Каталог контейнера всё равно
   * не переживает обновление, поэтому настоящее хранилище — канал `BACKUP_CHANNEL_ID`.
   */
  BACKUP_DIR: emptyToUndefined(z.string().min(1).default(join(tmpdir(), 'disbot-backups'))),
  /**
   * Закрытый канал Discord, куда уходит каждый дамп файлом. Единственное место, которое
   * переживает и обновление контейнера, и отказ базы: 25 августа 2026 база отказала по квоте,
   * дамп снять было уже нельзя, и вся летопись пропала. Канал обязан быть закрытым от
   * @everyone — в открытый бот дамп не отправит и скажет почему.
   */
  BACKUP_CHANNEL_ID: emptyToUndefined(snowflake.optional()),
  /** Канал по умолчанию для коротких авто-новостей после перезапуска бота (перекрывается через `/news channel`). */
  NEWS_CHANNEL_ID: emptyToUndefined(snowflake.optional()),
  /**
   * Строка подключения для `pg_dump`, если основная для него не годится. Нужна на Supabase,
   * когда бот ходит через transaction pooler (порт 6543): `pg_dump` через него не работает, и
   * ему нужен session pooler (5432) или прямое подключение. Без переменной берётся
   * `DATABASE_URL`.
   */
  BACKUP_DATABASE_URL: emptyToUndefined(databaseUrl.optional()),
  BACKUP_KEEP_DAYS: z.coerce
    .number({ error: 'ожидается число дней' })
    .int('ожидается целое число дней')
    .min(1, 'хранить меньше суток бессмысленно')
    .max(365, 'больше года — это уже архив, а не бэкап')
    .default(7),
  /** По умолчанию в 4 утра: время, когда на игровом сервере тише всего. */
  BACKUP_CRON: z.string().min(1).default('0 4 * * *'),
  /** Необязательный канал Discord для еженедельной сводки клуба Deadlock. */
  DEADLOCK_DIGEST_CHANNEL_ID: emptyToUndefined(snowflake.optional()),
  /** По умолчанию каждое воскресенье в 19:00. */
  DEADLOCK_DIGEST_CRON: z.string().min(1).default('0 19 * * 0'),
});

export type Config = z.infer<typeof envSchema>;

/**
 * Валидирует окружение целиком. Бросает одну ошибку, перечисляя в ней все найденные
 * проблемы, — чтобы не выяснять их по одной за пять перезапусков.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  // PORT как запасной вариант для HTTP_PORT: платформы, которые сами дают домен и проксируют
  // на контейнер, задают порт именно этой переменной. Без этого бот слушал бы 3000, прокси
  // стучался бы в другой порт, и сайт отвечал бы ошибкой при полностью живом боте.
  // Явный HTTP_PORT всегда сильнее: он написан руками, а PORT приходит от платформы.
  const effective: NodeJS.ProcessEnv =
    env.HTTP_PORT === undefined && env.PORT !== undefined ? { ...env, HTTP_PORT: env.PORT } : env;

  const parsed = envSchema.safeParse(effective);
  if (parsed.success) return parsed.data;

  const details = parsed.error.issues
    .map((issue) => `  ${issue.path.join('.') || '(корень)'}: ${issue.message}`)
    .join('\n');
  throw new Error(`Некорректная конфигурация окружения:\n${details}`);
}
