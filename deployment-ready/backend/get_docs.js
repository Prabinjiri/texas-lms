require('dotenv').config();
const jwt = require('jsonwebtoken');

const token = jwt.sign({ id: 1 }, process.env.JWT_SECRET || 'secret');
fetch('http://localhost:5001/api/ai/documents', { headers: { Authorization: `Bearer ${token}` }})
  .then(res => res.json())
  .then(data => console.log('Docs from API:', data))
  .catch(err => console.error(err.message));
