import { db, EndpointError } from 'sdk';
import { eq, and } from 'sdk/db';
import { fpLots, fpConversations } from '../schema.js';
import { syncTelegramUser } from '../lib/auth.js';

export default async function (input, ctx) {
  const user = await syncTelegramUser(ctx);
  const lotId = Number(input?.lotId);
  if (!Number.isSafeInteger(lotId) || lotId <= 0) {
    throw new EndpointError('Неправильний номер лота.');
  }

  const lot = await db.select().from(fpLots)
    .where(eq(fpLots.id, lotId)).get();

  if (!lot || lot.status !== 'approved') {
    throw new EndpointError('Цей лот недоступний.');
  }
  if (lot.sellerId === user.tgId) {
    throw new EndpointError('Не можна написати самому собі.');
  }

  const condition = and(
    eq(fpConversations.lotId, lotId),
    eq(fpConversations.buyerId, user.tgId)
  );

  const existing = await db.select().from(fpConversations)
    .where(condition).get();
  if (existing) return { conversationId: existing.id };

  const now = Math.floor(Date.now() / 1000);
  try {
    const [created] = await db.insert(fpConversations).values({
      lotId,
      buyerId: user.tgId,
      sellerId: lot.sellerId,
      createdAt: now,
      updatedAt: now
    }).returning().run();
    return { conversationId: created.id };
  } catch (error) {
    const raced = await db.select().from(fpConversations)
      .where(condition).get();
    if (raced) return { conversationId: raced.id };
    throw error;
  }
}
