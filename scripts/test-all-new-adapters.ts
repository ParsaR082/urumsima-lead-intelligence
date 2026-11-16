import { DivarProjectAdapter } from '../src/modules/project-discovery/adapters/divar.adapter';
import { KarlancerTelegramAdapter } from '../src/modules/project-discovery/adapters/karlancer-telegram.adapter';
import { RemoteOKProjectAdapter } from '../src/modules/project-discovery/adapters/remoteok.adapter';
import { FreelancerProjectAdapter } from '../src/modules/project-discovery/adapters/freelancer.adapter';
import { contactExtractor } from '../src/modules/project-discovery/contact-extraction/contact-extractor';

async function testAll() {
  console.log('--- 1. Testing Divar Adapter ---');
  const divar = new DivarProjectAdapter();
  const divarRes = await divar.fetchLatest({ limit: 10 });
  console.log(`Divar fetched: ${divarRes.fetchedCount} listings`);
  if (divarRes.listings.length > 0) {
    const l = divarRes.listings[0];
    console.log(`Sample Divar: [${l.externalId}] ${l.originalTitle} (${l.city})`);
    console.log(`URL: ${l.canonicalUrl}`);
    const contacts = contactExtractor.extract(l);
    console.log(`Contacts found: ${contacts.contacts.length}`, contacts.contacts.map(c => `${c.type}: ${c.value}`));
  }

  console.log('\n--- 2. Testing Karlancer Telegram Adapter ---');
  const karlancer = new KarlancerTelegramAdapter();
  const karlRes = await karlancer.fetchLatest({ limit: 10 });
  console.log(`Karlancer fetched: ${karlRes.fetchedCount} listings`);
  if (karlRes.listings.length > 0) {
    const l = karlRes.listings[0];
    console.log(`Sample Karlancer: [${l.externalId}] ${l.originalTitle}`);
    console.log(`Budget: ${l.budgetRaw}`);
    console.log(`URL: ${l.canonicalUrl}`);
  }

  console.log('\n--- 3. Testing RemoteOK Adapter ---');
  const remoteok = new RemoteOKProjectAdapter();
  const roRes = await remoteok.fetchLatest({ limit: 10 });
  console.log(`RemoteOK fetched: ${roRes.fetchedCount} listings`);
  if (roRes.listings.length > 0) {
    const l = roRes.listings[0];
    console.log(`Sample RemoteOK: [${l.externalId}] ${l.originalTitle}`);
    console.log(`URL: ${l.canonicalUrl}`);
  }

  console.log('\n--- 4. Testing Upgraded Freelancer Adapter ---');
  const freelancer = new FreelancerProjectAdapter();
  const flRes = await freelancer.fetchLatest({ limit: 25 });
  console.log(`Freelancer fetched: ${flRes.fetchedCount} listings`);
  if (flRes.listings.length > 0) {
    console.log(`First 3 Freelancer Titles:`);
    flRes.listings.slice(0, 3).forEach((item, idx) => {
      console.log(`  ${idx + 1}. ${item.originalTitle} (Slice: ${item.rawMetadata?.searchSlice})`);
    });
  }

  console.log('\nAll new adapters tested successfully!');
  process.exit(0);
}

testAll().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});

