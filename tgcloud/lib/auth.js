import { db, EndpointError } from 'sdk';
import { fpUsers } from '../schema.js';

// Єдиний адміністратор FunPrice.
// Перевірка виконується на сервері, а не в інтерфейсі.
export const ADMIN_TELEGRAM_ID = 6265189112;

/**
 * Отримує користувача з перевіреного Telegram initData
 * та оновлює його дані в базі.
 *
 * Telegram ID не змінюється при зміні username.
 */
export async function syncTelegramUser(ctx) {
  const telegramUser = ctx?.initData?.user;
  const tgId = Number(telegramUser?.id);

  if (!Number.isSafeInteger(tgId) || tgId <= 0) {
    throw new EndpointError(
      'Не вдалося підтвердити Telegram-користувача.',
      { code: 'UNAUTHORIZED' }
    );
  }

  const username =
    typeof telegramUser.username === 'string' &&
    telegramUser.username.trim()
      ? telegramUser.username.trim().replace(/^@/, '')
      : null;

  const firstName =
    String(
      telegramUser.first_name ||
      telegramUser.username ||
      'Користувач'
    ).trim();

  const lastName =
    typeof telegramUser.last_name === 'string' &&
    telegramUser.last_name.trim()
      ? telegramUser.last_name.trim()
      : null;

  const now = Math.floor(Date.now() / 1000);

  // Якщо користувач новий — створюємо запис.
  // Якщо вже існує — оновлюємо ім'я та username.
  await db.insert(fpUsers)
    .values({
      tgId,
      username,
      firstName,
      lastName,
      lastMessageAt: 0,
      createdAt: now
    })
    .onConflictDoUpdate({
      target: fpUsers.tgId,
      set: {
        username,
        firstName,
        lastName
      }
    })
    .run();

  // ID повертається лише внутрішньому серверному коду.
  return {
    tgId,
    username,
    firstName,
    lastName
  };
}

/**
 * Дозволяє виконувати адміністративні дії
 * тільки власнику вказаного Telegram ID.
 */
export function requireAdmin(user) {
  if (
    !user ||
    Number(user.tgId) !== ADMIN_TELEGRAM_ID
  ) {
    throw new EndpointError(
      'У тебе немає прав адміністратора.',
      { code: 'FORBIDDEN' }
    );
  }
}

/**
 * Безпечні дані для показу у Mini App.
 * Telegram ID сюди навмисно не додаємо.
 */
export function publicUser(user) {
  return {
    name: [user.firstName, user.lastName]
      .filter(Boolean)
      .join(' ') || 'Користувач',

    username: user.username
      ? '@' + user.username
      : null
  };
}
