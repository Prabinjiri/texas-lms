require('dotenv').config();
const { OpenAI } = require('openai');
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
async function check() {
  const vsFiles = await openai.vectorStores.files.list('vs_6a4f2b9fe6708191b5d454a14227fccd');
  console.log('Files:', vsFiles.data);
  for (const f of vsFiles.data) {
     const fileDetail = await openai.files.retrieve(f.id);
     console.log('File Detail:', fileDetail);
  }
}
check().catch(console.error);
