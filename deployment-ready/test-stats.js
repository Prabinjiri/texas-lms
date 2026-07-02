async function test() {
  try {
    const loginRes = await fetch('http://127.0.0.1:5001/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'pragati', password: 'pragati' })
    });
    const loginData = await loginRes.json();
    const token = loginData.token;
    
    const statsRes = await fetch('http://127.0.0.1:5001/api/dashboard/stats', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const statsData = await statsRes.json();
    console.log("STATS:", JSON.stringify(statsData, null, 2));
  } catch (err) {
    console.error("ERROR:", err);
  }
}
test();
