async function testDivar() {
  console.log('Testing Divar API...');
  try {
    // Test Divar web search for "طراحی سایت" in Iran
    const url = 'https://api.divar.ir/v8/web-search/iran/services';
    const payload = {
      json_schema: {
        query: 'طراحی سایت'
      }
    };
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      body: JSON.stringify(payload)
    });
    console.log('Divar status:', res.status);
    if (res.ok) {
      const data = await res.json();
      console.log('Divar widgets count:', data.web_widgets?.post_list?.length);
      if (data.web_widgets?.post_list?.length > 0) {
        console.log('Sample post:', JSON.stringify(data.web_widgets.post_list[0].data, null, 2));
      }
    } else {
      const text = await res.text();
      console.log('Divar error response:', text.slice(0, 300));
    }
  } catch (err: any) {
    console.error('Divar error:', err.message);
  }
}

async function testRemoteOK() {
  console.log('Testing RemoteOK API...');
  try {
    const res = await fetch('https://remoteok.com/api?tag=web', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    console.log('RemoteOK status:', res.status);
    if (res.ok) {
      const data = await res.json();
      console.log('RemoteOK count:', data?.length);
      if (data?.length > 1) {
        console.log('Sample RemoteOK item:', data[1].position, '| Company:', data[1].company, '| URL:', data[1].url);
      }
    }
  } catch (err: any) {
    console.error('RemoteOK error:', err.message);
  }
}

async function testJobicy() {
  console.log('Testing Jobicy API...');
  try {
    const res = await fetch('https://jobicy.com/api/v2/remote-jobs?count=20&tag=web-development', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    console.log('Jobicy status:', res.status);
    if (res.ok) {
      const data = await res.json();
      console.log('Jobicy count:', data?.jobs?.length);
      if (data?.jobs?.length > 0) {
        console.log('Sample Jobicy job:', data.jobs[0].jobTitle, '| Company:', data.jobs[0].companyName, '| URL:', data.jobs[0].url);
      }
    }
  } catch (err: any) {
    console.error('Jobicy error:', err.message);
  }
}

async function testFreelancerExtended() {
  console.log('Testing Freelancer Extended API with query=website...');
  try {
    const res = await fetch('https://www.freelancer.com/api/projects/0.1/projects/active/?limit=50&compact=true&job_details=true&query=website', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    console.log('Freelancer query=website status:', res.status);
    if (res.ok) {
      const data = await res.json();
      console.log('Freelancer website projects count:', data?.result?.projects?.length);
    }
  } catch (err: any) {
    console.error('Freelancer error:', err.message);
  }
}

async function main() {
  await testDivar();
  await testRemoteOK();
  await testJobicy();
  await testFreelancerExtended();
}

main();

