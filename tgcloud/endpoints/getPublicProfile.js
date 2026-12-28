import { db } from 'sdk';
import { eq, desc } from 'sdk/db';
import { fpUsers, fpLots } from '../schema.js';
import { syncTelegramUser, publicUser } from '../lib/auth.js';

export default async function (input, ctx) {
  await syncTelegramUser(ctx);

  const username = typeof input?.username === 'string'
    ? input.username.trim().replace(/^@/, '')
    : '';

  if (!username || username.length > 64) {
    return { profile: null, lots: [] };
  }

  // Пошук лише за актуальним Telegram username; Telegram ID назовні не повертаємо.
  const user = await db.select().from(fpUsers)
    .where(eq(fpUsers.username, username))
    .get();

  if (!user) return { profile: null, lots: [] };

  const lots = await db.select().from(fpLots)
    .where(eq(fpLots.sellerId, user.tgId))
    .orderBy(desc(fpLots.createdAt))
    .limit(100)
    .all();

  return {
    profile: publicUser(user),
    lots: lots
      .filter(lot => lot.status === 'approved')
      .map(lot => ({
        id: lot.id,
        gameName: lot.gameName,
        title: lot.title,
        description: lot.description,
        priceMinor: lot.priceMinor,
        currency: lot.currency,
        createdAt: lot.createdAt,
        seller: publicUser(user)
      }))
  };
}
