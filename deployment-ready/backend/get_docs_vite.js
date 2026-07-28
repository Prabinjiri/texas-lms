const jwt = require('jsonwebtoken');

const token = jwt.sign({ id: 1 }, 'secret'); // Or get real token from localstorage somehow
fetch('http://localhost:5173/api/ai/documents', { headers: { Authorization: `Bearer ${token}` }})
  .then(res => res.json())
  .then(data => console.log('Docs from Vite proxy:', data))
  .catch(err => console.error(err.message));
