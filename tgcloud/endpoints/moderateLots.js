import { db, EndpointError } from 'sdk';
import { eq, desc } from 'sdk/db';
import { fpLots, fpUsers } from '../schema.js';
import { syncTelegramUser, requireAdmin } from '../lib/auth.js';

export default async function (input, ctx) {
  const admin = await syncTelegramUser(ctx);
  requireAdmin(admin);
  const action = String(input?.action || 'list');
  const now = Math.floor(Date.now() / 1000);

  if (action === 'list') {
    const lots = await db.select().from(fpLots)
      .orderBy(desc(fpLots.createdAt)).limit(300).all();

    const stats = {
      total: lots.length,
      pending: lots.filter(x => x.status === 'pending').length,
      approved: lots.filter(x => x.status === 'approved').length,
      rejected: lots.filter(x => x.status === 'rejected').length,
      deleted: lots.filter(x => x.status === 'deleted').length
    };

    const result = [];
    for (const lot of lots) {
      const seller = await db.select().from(fpUsers)
        .where(eq(fpUsers.tgId, lot.sellerId)).get();
      result.push({
        id: lot.id,
        gameName: lot.gameName,
        title: lot.title,
        description: lot.description,
        priceMinor: lot.priceMinor,
        currency: lot.currency,
        status: lot.status,
        moderationNote: lot.moderationNote,
        seller: seller ? (seller.username ? '@' + seller.username : seller.firstName) : 'Користувач',
        createdAt: lot.createdAt
      });
    }
    return { stats, lots: result };
  }

  const lotId = Number(input?.lotId);
  if (!Number.isSafeInteger(lotId) || lotId <= 0) {
    throw new EndpointError('Неправильний номер лота.');
  }
  const lot = await db.select().from(fpLots)
    .where(eq(fpLots.id, lotId)).get();
  if (!lot) throw new EndpointError('Лот не знайдено.');

  let status;
  let moderationNote = null;
  if (action === 'approve') status = 'approved';
  else if (action === 'reject') {
    status = 'rejected';
    moderationNote = String(input?.note || '').trim().slice(0, 500) || null;
  } else if (action === 'delete') status = 'deleted';
  else throw new EndpointError('Невідома дія модерації.');

  await db.update(fpLots).set({
    status,
    moderationNote,
    moderatedBy: admin.tgId,
    moderatedAt: now,
    updatedAt: now
  }).where(eq(fpLots.id, lotId)).run();

  return { success: true, lotId, status };
}
