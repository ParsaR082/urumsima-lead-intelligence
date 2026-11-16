async function inspectDivarSections() {
  const token = 'ga2bQJLT';
  const url = `https://api.divar.ir/v8/posts-v2/web/${token}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });
  const data = await res.json();
  console.log('Share:', JSON.stringify(data.share, null, 2));
  console.log('SEO:', JSON.stringify(data.seo, null, 2));
  console.log('Contact:', JSON.stringify(data.contact, null, 2));
  console.log('Sections count:', data.sections?.length);
  for (const s of data.sections || []) {
    console.log('Section section_name:', s.section_name);
    for (const w of s.widgets || []) {
      console.log('  Widget type:', w.widget_type);
      if (w.widget_type === 'DESCRIPTION_ROW') {
        console.log('  Description text:', w.data?.text);
      }
    }
  }
}

inspectDivarSections();

