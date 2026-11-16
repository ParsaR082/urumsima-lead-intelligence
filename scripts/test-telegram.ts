async function testTelegramChannels() {
  const channels = ['karlancer_projects', 'ponisha_jobs', 'remote_jobs_channel'];
  for (const ch of channels) {
    try {
      const url = `https://t.me/s/${ch}`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      console.log(`Telegram channel ${ch} status:`, res.status);
      if (res.ok) {
        const html = await res.text();
        console.log(`Channel ${ch} HTML length:`, html.length, 'Contains message:', html.includes('tgme_widget_message_text'));
      }
    } catch (err: any) {
      console.error(`Channel ${ch} error:`, err.message);
    }
  }
}

testTelegramChannels();

