import { db, EndpointError } from 'sdk';
import { fpLots } from '../schema.js';
import { syncTelegramUser } from '../lib/auth.js';

export default async function (input, ctx) {
  const user = await syncTelegramUser(ctx);

  const gameName = String(input?.gameName || '').trim();
  const title = String(input?.title || '').trim();
  const description = String(input?.description || '').trim();
  const currency = String(input?.currency || '').toUpperCase();
  const amount = Number(String(input?.priceAmount ?? '').replace(',', '.'));

  if (gameName.length < 2 || gameName.length > 60) {
    throw new EndpointError('Назва гри має містити від 2 до 60 символів.');
  }

  if (title.length < 5 || title.length > 100) {
    throw new EndpointError('Назва лота має містити від 5 до 100 символів.');
  }

  if (description.length < 10 || description.length > 3000) {
    throw new EndpointError('Опис має містити від 10 до 3000 символів.');
  }

  if (!['EUR', 'USD'].includes(currency)) {
    throw new EndpointError('Доступні валюти: EUR та USD.');
  }

  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
    throw new EndpointError('Вкажи правильну ціну.');
  }

  const priceMinor = Math.round(amount * 100);

  const now = Math.floor(Date.now() / 1000);

  const [lot] = await db.insert(fpLots)
    .values({
      sellerId: user.tgId,
      gameName,
      title,
      description,
      priceMinor,
      currency,
      status: 'pending',
      createdAt: now,
      updatedAt: now
    })
    .returning()
    .run();

  return {
    success: true,
    lot: {
      id: lot.id,
      title: lot.title,
      status: lot.status,
      priceMinor: lot.priceMinor,
      currency: lot.currency
    },
    message: 'Лот відправлено на модерацію.'
  };
}
