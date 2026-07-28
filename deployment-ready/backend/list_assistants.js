require('dotenv').config();
const { OpenAI } = require('openai');
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
async function run() {
  const assistants = await openai.beta.assistants.list();
  console.log('Assistants:', assistants.data.map(a => ({ id: a.id, name: a.name, tool_resources: a.tool_resources })));
  const vs = await openai.vectorStores.list();
  console.log('Vector Stores:', vs.data.map(v => ({ id: v.id, name: v.name, file_counts: v.file_counts })));
}
run().catch(console.error);
