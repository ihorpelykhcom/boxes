export type LegalDocType = 'privacy' | 'terms' | 'cookies';

export interface LegalSection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface LegalDocument {
  type: LegalDocType;
  path: string;
  title: string;
  shortLabel: string;
  updatedAt: string;
  summary: string;
  sections: LegalSection[];
}

export const LEGAL_DOC_LIST: Array<{ type: LegalDocType; path: string; label: string }> = [
  { type: 'privacy', path: '/privacy', label: 'Конфіденційність' },
  { type: 'terms', path: '/terms', label: 'Умови' },
  { type: 'cookies', path: '/cookies', label: 'Cookies' },
];

export const LEGAL_DOCUMENTS: Record<LegalDocType, LegalDocument> = {
  privacy: {
    type: 'privacy',
    path: '/privacy',
    title: 'Політика конфіденційності Boxes',
    shortLabel: 'Конфіденційність',
    updatedAt: '26 грудня 2026 року',
    summary:
      'Boxes (boxes.ihorpelykh.com) — публічний експеримент із 1 000 000 спільних чекбоксів у реальному часі. Реєстрація, акаунти чи профілі відсутні.',
    sections: [
      {
        id: 'operator',
        title: '1. Оператор сервісу',
        paragraphs: [
          'Проєкт підтримує Ігор Пелих — фізична особа, незалежний розробник (Україна). Контакт: hello@ihorpelykh.com.',
        ],
      },
      {
        id: 'data',
        title: '2. Які дані обробляються',
        paragraphs: ['Ми не збираємо імена, email, номери телефонів чи особисті профілі. Обробляється лише мінімум технічних даних:'],
        bullets: [
          'Стан спільних галочок (бітовий стан увімкнено/вимкнено) — зберігається публічно в Cloudflare SQLite Durable Objects.',
          'Антибот-перевірка Cloudflare Turnstile — може аналізувати технічні сигнали браузера відповідно до Політики конфіденційності Cloudflare.',
          'Короткочасні технічні метадані WebSocket-з’єднання — для доставки оновлень у реальному часі й обмеження частоти кліків (rate limiting).',
        ],
      },
      {
        id: 'rights',
        title: '3. Реклама, зберігання та права',
        paragraphs: [
          'Рекламні трекери та сторонні системи аналітики на Boxes відсутні. Стан сітки є публічним і знеособленим — окреме перемикання галочки не прив’язується до особи користувача. Питання щодо приватності: hello@ihorpelykh.com.',
        ],
      },
    ],
  },
  terms: {
    type: 'terms',
    path: '/terms',
    title: 'Умови використання Boxes',
    shortLabel: 'Умови',
    updatedAt: '26 грудня 2026 року',
    summary:
      'Прості правила добросовісного користування публічною сіткою з 1 000 000 інтерактивних чекбоксів.',
    sections: [
      {
        id: 'public-canvas',
        title: '1. Публічний характер сітки',
        paragraphs: [
          'Будь-який користувач може вмикати та вимикати галочки в реальному часі. Не розраховуйте на те, що конкретний візерунок збережеться назавжди — інший учасник може змінити його в будь-який момент.',
        ],
      },
      {
        id: 'fair-use',
        title: '2. Заборонені дії',
        paragraphs: ['Щоб експеримент залишався швидким і цікавим для всіх, заборонено:'],
        bullets: [
          'Використовувати автоматизованих ботів, скрипти чи клікери для масового перемикання галочок.',
          'Обходити перевірку Cloudflare Turnstile або ліміти частоти повідомлень WebSocket.',
          'Умисно створювати DoS-навантаження на інфраструктуру або малювати протиправний контент.',
        ],
      },
      {
        id: 'as-is',
        title: '3. Доступність і право',
        paragraphs: [
          'Сервіс надається «як є» (as is); стан сітки може бути тимчасово обмежено або скинуто під час технічних робіт. Застосовується законодавство України. Контакт: hello@ihorpelykh.com.',
        ],
      },
    ],
  },
  cookies: {
    type: 'cookies',
    path: '/cookies',
    title: 'Політика cookies та сховища Boxes',
    shortLabel: 'Cookies',
    updatedAt: '26 грудня 2026 року',
    summary:
      'Boxes не встановлює рекламних cookies. Локально у вашому браузері зберігаються лише тема інтерфейсу та особистий лічильник кліків.',
    sections: [
      {
        id: 'local-storage',
        title: '1. Ключі localStorage',
        paragraphs: ['Додаток використовує лише такі локальні ключі:'],
        bullets: [
          'boxes-theme — обрана світла або темна тема.',
          'boxes_my_clicks_v1 — локальний лічильник ваших перемикань (зберігається тільки у вашому браузері).',
        ],
      },
      {
        id: 'turnstile',
        title: '2. Технічні дані Cloudflare Turnstile',
        paragraphs: [
          'Під час підключення скрипт захисту від ботів Cloudflare Turnstile може використовувати необхідні технічні токени та перевірки згідно з правилами Cloudflare.',
        ],
      },
      {
        id: 'manage',
        title: '3. Очищення даних',
        paragraphs: [
          'Усі локальні налаштування можна видалити в параметрах браузера в розділі даних сайту. Контакт: hello@ihorpelykh.com.',
        ],
      },
    ],
  },
};
