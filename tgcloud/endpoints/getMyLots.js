import { db } from 'sdk';
import { eq, desc } from 'sdk/db';
import { fpLots } from '../schema.js';
import { syncTelegramUser } from '../lib/auth.js';

export default async function (input, ctx) {
  const user = await syncTelegramUser(ctx);
  const lots = await db.select()
    .from(fpLots)
    .where(eq(fpLots.sellerId, user.tgId))
    .orderBy(desc(fpLots.createdAt))
    .limit(100)
    .all();

  return {
    lots: lots.map(lot => ({
      id: lot.id,
      gameName: lot.gameName,
      title: lot.title,
      description: lot.description,
      priceMinor: lot.priceMinor,
      currency: lot.currency,
      status: lot.status,
      moderationNote: lot.moderationNote,
      createdAt: lot.createdAt
    }))
  };
}
