import 'dotenv/config';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import prisma from '../src/lib/db/prisma';
import { whatsappClient } from '../src/modules/project-discovery/notifications/whatsapp-client';

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function test() {
  console.log('Initializing WhatsApp Client...');
  await whatsappClient.init();

  console.log('Waiting for connection to open (up to 10 seconds)...');
  for (let i = 0; i < 20; i++) {
    const state = whatsappClient.getState();
    console.log(`[${i * 500}ms] State:`, state.status, '| isConnected:', state.isConnected, '| Phone:', state.userPhone);
    if (state.isConnected) {
      break;
    }
    await sleep(500);
  }

  const state = whatsappClient.getState();
  if (!state.isConnected) {
    console.log('Failed to connect or QR scan needed. Current state:', state);
    process.exit(1);
  }

  const latestOpp = await prisma.opportunity.findFirst({
    where: { status: { in: ['QUALIFIED', 'HIGH_PRIORITY'] } },
    orderBy: { createdAt: 'desc' }
  });

  const recipient = process.env.WHATSAPP_RECIPIENT_PHONE || '989339455473';
  const testText = `🔔 *تست اتصال زنده اوروم سیما*\n\nپایشگر به صورت فعال هر ۶۰ ثانیه در حال جستجو است.\nآخرین پروژه شناسایی‌شده:\n📌 *${latestOpp?.title}*\nامتیاز: ${latestOpp?.scoreOverall || 50}/100`;

  console.log(`Sending message to ${recipient}...`);
  const result = await whatsappClient.sendTextMessage(recipient, testText);
  console.log('Result:', result);

  await prisma.$disconnect();
  process.exit(0);
}

test().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
