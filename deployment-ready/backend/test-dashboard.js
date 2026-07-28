const jwt = require('jsonwebtoken');
const token = jwt.sign({ id: 1, role: 'Admin', fullName: 'Prabin' }, 'your-secret-key', { expiresIn: '1h' });
fetch('http://localhost:5001/api/dashboard/stats', {
  headers: { Authorization: `Bearer ${token}` }
}).then(async res => {
  console.log('STATUS', res.status);
  console.log('BODY', await res.text());
}).catch(err => console.error('ERROR', err));
