const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const jwt = require('jsonwebtoken');

require('dotenv').config();
const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === "production" ? null : "dev-secret-change-me");

async function main() {
  const user = await prisma.user.findFirst();
  if (!user) { console.log('No user found'); return; }
  console.log('Found user:', user.fullName, 'Role:', user.role);

  const token = jwt.sign(
    { id: user.id, role: user.role, fullName: user.fullName },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const response = await fetch('http://localhost:5001/api/students?filter=all', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  
  console.log('STATUS:', response.status);
  if (response.status !== 200) {
    console.log('ERROR BODY:', await response.text());
  } else {
    const data = await response.json();
    console.log('SUCCESS, length:', data.length);
    if (data.length > 0) {
      console.log('First student keys:', Object.keys(data[0]));
    }
  }
}
main().catch(console.error).finally(() => prisma.$disconnect());
