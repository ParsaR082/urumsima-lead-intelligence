const COMPLIANT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

async function testReddit() {
  console.log('Testing Reddit...');
  try {
    const res = await fetch('https://www.reddit.com/r/forhire/new.json?limit=5', {
      headers: { 'User-Agent': 'web:UrumSima-Opportunity-Intelligence:v2.0 (by /u/urumsima_bot)' }
    });
    console.log('Reddit status:', res.status);
    if (res.ok) {
      const data = await res.json();
      console.log('Reddit items count:', data.data?.children?.length);
      const hiring = data.data?.children?.filter((c: any) => c.data?.title?.toLowerCase().includes('[hiring]'));
      console.log('Reddit hiring posts count:', hiring?.length);
    }
  } catch (err: any) {
    console.error('Reddit error:', err.message);
  }
}

async function testCraigslist() {
  console.log('Testing Craigslist...');
  try {
    const res = await fetch('https://sfbay.craigslist.org/search/cpg?format=rss', {
      headers: { 'User-Agent': COMPLIANT_UA }
    });
    console.log('Craigslist status:', res.status);
    const text = await res.text();
    console.log('Craigslist body length:', text.length, 'Contains <item>:', text.includes('<item'));
  } catch (err: any) {
    console.error('Craigslist error:', err.message);
  }
}

async function testUpwork() {
  console.log('Testing Upwork...');
  try {
    const res = await fetch('https://www.upwork.com/ab/feed/jobs/rss?q=react&sort=recency', {
      headers: { 'User-Agent': COMPLIANT_UA }
    });
    console.log('Upwork status:', res.status);
  } catch (err: any) {
    console.error('Upwork error:', err.message);
  }
}

async function main() {
  await testReddit();
  await testCraigslist();
  await testUpwork();
}

main();

