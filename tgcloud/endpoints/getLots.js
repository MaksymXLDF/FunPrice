import { db } from 'sdk';
import { eq, desc } from 'sdk/db';
import { fpLots, fpUsers } from '../schema.js';
import { syncTelegramUser, publicUser } from '../lib/auth.js';

export default async function (input, ctx) {
  await syncTelegramUser(ctx);

  const lots = await db.select()
    .from(fpLots)
    .where(eq(fpLots.status, 'approved'))
    .orderBy(desc(fpLots.createdAt))
    .limit(100)
    .all();

  const result = [];
  for (const lot of lots) {
    const seller = await db.select()
      .from(fpUsers)
      .where(eq(fpUsers.tgId, lot.sellerId))
      .get();

    result.push({
      id: lot.id,
      gameName: lot.gameName,
      title: lot.title,
      description: lot.description,
      priceMinor: lot.priceMinor,
      currency: lot.currency,
      createdAt: lot.createdAt,
      seller: seller ? publicUser(seller) : { name: 'Користувач', username: null }
    });
  }
  return { lots: result };
}
