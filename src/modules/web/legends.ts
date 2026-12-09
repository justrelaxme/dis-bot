import type { TournamentGame } from '../tournaments/schema.js';

/**
 * Театральные стенды «Зала легенд» для посадочных страниц планет.
 *
 * Если в `public/models/heroes/<id>.glb` лежит 3D-модель, на подиуме рендерится она (360° Three.js).
 * Иначе, если в `public/models/heroes/refs/<id>.jpg` есть студийный full-body рендер в боевой позе,
 * он автоматически вырезается с просветами и ставится под лучи прожектора.
 */
export interface LegendStandSpec {
  id: string;
  label: string;
  epithet: string;
  role: string;
  quote: string;
  accent: string;
  leftCard: { label: string; title: string; text: string };
  rightCard: { label: string; title: string; text: string };
  tags: readonly string[];
}

export const LEGEND_STANDS: Partial<Record<TournamentGame, readonly LegendStandSpec[]>> = {
  deadlock: [
    {
      id: 'inferno',
      label: 'Infernus',
      epithet: 'Искра ночного квартала',
      role: 'Дуэлянт · Поджигатель',
      quote: 'Несколько щелчков пальцами — и вся линия превращается в пепелище.',
      accent: '#f5a623',
      leftCard: {
        label: 'Стиль игры',
        title: 'Давление и темп',
        text: 'Разгоняет серию попаданий, поджигает цели и режет строй стремительным огненным рывком.',
      },
      rightCard: {
        label: 'Ключевая связка',
        title: 'Flame Dash → Concussive',
        text: 'Влетает в центр командного боя и взрывает огненную волну, оглушая соперников.',
      },
      tags: ['Afterburn', 'Flame Dash', 'Высокий темп'],
    },
    {
      id: 'bull',
      label: 'Abrams',
      epithet: 'Демонический детектив',
      role: 'Фронтлайн · Инициатор',
      quote: 'Когда аргументы заканчиваются, в ход идут фолиант, обрез и плечо.',
      accent: '#5ab4ff',
      leftCard: {
        label: 'Стиль игры',
        title: 'Неудержимый прорыв',
        text: 'Принимает фокус всей шестёрки, восстанавливает часть полученного урона и ломает позиции.',
      },
      rightCard: {
        label: 'Ключевая связка',
        title: 'Seismic Impact → Charge',
        text: 'Обрушивается сверху в толпу и впечатывает ключевого стрелка прямо в стену.',
      },
      tags: ['Shoulder Charge', 'Siphon Life', 'Ближний бой'],
    },
    {
      id: 'haze',
      label: 'Haze',
      epithet: 'Тень Сонной службы',
      role: 'Ассасин · Лейт-керри',
      quote: 'Ты слышишь два глушителя только тогда, когда драка уже проиграна.',
      accent: '#d8b458',
      leftCard: {
        label: 'Стиль игры',
        title: 'Охота из невидимости',
        text: 'Выключает одиночную цель усыпляющим кинжалом и мгновенно разгоняет урон с парных ПП.',
      },
      rightCard: {
        label: 'Ключевая связка',
        title: 'Smoke Bomb → Bullet Dance',
        text: 'Заходит с фланга и закрывает тимфайт вихрем пуль по всей зоне захвата.',
      },
      tags: ['Sleep Dagger', 'Fixation', 'Фланг'],
    },
    {
      id: 'hornet',
      label: 'Vindicta',
      epithet: 'Призрак виселицы',
      role: 'Снайпер · Добивание',
      quote: 'Над крышами Cursed Apple нет ни одного безопасного угла.',
      accent: '#7cd4f8',
      leftCard: {
        label: 'Стиль игры',
        title: 'Контроль неба',
        text: 'Поднимается над зиплайнами, приковывает жертву к месту и наказывает за каждую ошибку.',
      },
      rightCard: {
        label: 'Ключевая связка',
        title: 'Stake → Assassinate',
        text: 'Фиксирует соперника и снимает прицельным выстрелом за дополнительные души.',
      },
      tags: ['Flight', 'Crow Familiar', 'Дальняя дистанция'],
    },
  ],
};
