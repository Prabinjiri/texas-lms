const fs = require('fs');
const { OpenAI } = require('openai');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'dummy'
});

async function getOrCreateAssistant() {
  const asstSetting = await prisma.systemSetting.findUnique({ where: { key: 'openai_assistant_id' } });
  const vsSetting = await prisma.systemSetting.findUnique({ where: { key: 'openai_vector_store_id' } });

  let assistantId = asstSetting?.value;
  let vectorStoreId = vsSetting?.value;

  if (!vectorStoreId) {
    const vectorStore = await openai.vectorStores.create({ name: 'LMS Knowledge Base' });
    vectorStoreId = vectorStore.id;
    await prisma.systemSetting.upsert({
      where: { key: 'openai_vector_store_id' },
      update: { value: vectorStoreId },
      create: { key: 'openai_vector_store_id', value: vectorStoreId }
    });
  }

  if (!assistantId) {
    const assistant = await openai.beta.assistants.create({
      name: "Texas Admissions Bot",
      instructions: "You are an admissions counselor for Texas College. Answer user questions based on the uploaded documents. Always refer to the college as 'Texas College' only. Do NOT use the name 'Texas International College' under any circumstances in your responses. Give related short, highly concise answers in the same language the user uses to ask their question (e.g. if the user asks in Nepali, reply in Nepali; if in English, reply in English; if they ask in Romanized Nepali using English alphabets, e.g. 'college ko principal ko ho?', reply in Romanized Nepali). Avoid overwhelming the user with too much data. DO NOT include source citations like 【4:0†source】.",
      model: "gpt-4o-mini",
      tools: [{ type: "file_search" }],
      tool_resources: {
        file_search: { vector_store_ids: [vectorStoreId] }
      }
    });
    assistantId = assistant.id;
    await prisma.systemSetting.upsert({
      where: { key: 'openai_assistant_id' },
      update: { value: assistantId },
      create: { key: 'openai_assistant_id', value: assistantId }
    });
  }

  return { assistantId, vectorStoreId };
}

async function uploadTrainingDocument(filePath, filename, mimeType = "application/pdf") {
  if (!process.env.OPENAI_API_KEY) throw new Error("Missing OPENAI_API_KEY");
  
  const { vectorStoreId } = await getOrCreateAssistant();
  const fileStream = fs.createReadStream(filePath);
  
  const openaiFile = await openai.files.create({
    file: fileStream,
    purpose: "assistants"
  });

  await openai.vectorStores.files.create(vectorStoreId, {
    file_id: openaiFile.id
  });

  const aiDoc = await prisma.aiDocument.create({
    data: {
      filename,
      openaiFileId: openaiFile.id,
      status: 'in_progress'
    }
  });

  return aiDoc;
}

async function syncDocumentStatuses() {
  if (!process.env.OPENAI_API_KEY) return;
  const vsSetting = await prisma.systemSetting.findUnique({ where: { key: 'openai_vector_store_id' } });
  if (!vsSetting) return;

  const docs = await prisma.aiDocument.findMany({
    where: { status: { not: 'completed' } }
  });

  if (docs.length === 0) return;

  try {
    const vsFiles = await openai.vectorStores.files.list(vsSetting.value);
    const fileStatusMap = {};
    for (const f of vsFiles.data) {
      fileStatusMap[f.id] = f.status;
    }

    for (const doc of docs) {
      if (doc.openaiFileId && fileStatusMap[doc.openaiFileId]) {
        if (doc.status !== fileStatusMap[doc.openaiFileId]) {
          await prisma.aiDocument.update({
            where: { id: doc.id },
            data: { status: fileStatusMap[doc.openaiFileId] }
          });
        }
      }
    }
  } catch (err) {
    console.error("Failed to sync doc statuses:", err);
  }
}

async function triggerAiAutoReply(conversation, text, io) {
  if (!process.env.OPENAI_API_KEY) {
    console.log("No OPENAI_API_KEY, skipping AI reply.");
    return;
  }
  
  try {
    const { assistantId } = await getOrCreateAssistant();

    const threadSettingKey = `thread_conv_${conversation.id}`;
    let threadId;
    const existingThreadSetting = await prisma.systemSetting.findUnique({
      where: { key: threadSettingKey }
    });

    if (existingThreadSetting) {
      threadId = existingThreadSetting.value;
    } else {
      const thread = await openai.beta.threads.create();
      threadId = thread.id;
      await prisma.systemSetting.create({
        data: {
          key: threadSettingKey,
          value: threadId
        }
      });
    }

    await openai.beta.threads.messages.create(threadId, {
      role: "user",
      content: text
    });

    const run = await openai.beta.threads.runs.createAndPoll(threadId, {
      assistant_id: assistantId
    }, { pollIntervalMs: 500 });

    if (run.status === 'completed') {
      const messages = await openai.beta.threads.messages.list(run.thread_id);
      let aiReplyText = messages.data.filter(m => m.role === 'assistant')[0].content[0].text.value;
      aiReplyText = aiReplyText.replace(/【.*?】/g, '');

      const aiMsg = await prisma.chatMessage.create({
        data: {
          conversationId: conversation.id,
          senderType: 'bot',
          content: aiReplyText
        }
      });

      await prisma.chatConversation.update({
        where: { id: conversation.id },
        data: { updatedAt: new Date() }
      });

      io.emit('new_inbound_message', { message: aiMsg, contact: conversation.contact, conversation });

      const contact = await prisma.chatContact.findUnique({ where: { id: conversation.contactId } });
      if (contact.platform === 'website') {
        io.emit(`web_chat_reply_${contact.platformId}`, aiMsg);
      } else if (contact.platform === 'facebook' || contact.platform === 'instagram' || contact.platform === 'page') {
        await sendFacebookMessage(contact.platformId, aiReplyText);
      } else if (contact.platform === 'whatsapp') {
        await sendWhatsAppMessage(contact.platformId, aiReplyText);
      }
    }
  } catch (err) {
    console.error("OpenAI AutoReply Error:", err);
  }
}

async function sendWhatsAppMessage(recipientPhone, text) {
  try {
    const settings = await prisma.systemSetting.findMany({
      where: { key: { in: ['whatsapp_phone_id', 'whatsapp_access_token'] } }
    });
    
    let phoneId = null;
    let token = null;
    settings.forEach(s => {
      if (s.key === 'whatsapp_phone_id') phoneId = s.value;
      if (s.key === 'whatsapp_access_token') token = s.value;
    });

    if (!phoneId || !token) {
      console.log("WhatsApp settings missing. Skipping WhatsApp auto-reply.");
      return;
    }

    const url = `https://graph.facebook.com/v18.0/${phoneId}/messages`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: recipientPhone,
        type: "text",
        text: { body: text }
      }),
    });

    const data = await response.json();
    if (data.error) {
      console.error("WhatsApp API Error:", data.error.message);
    } else {
      console.log(`WhatsApp auto-reply sent successfully to ${recipientPhone}`);
    }
  } catch (err) {
    console.error("Error sending message to WhatsApp:", err);
  }
}

async function sendFacebookMessage(recipientId, text) {
  try {
    const contact = await prisma.chatContact.findUnique({ where: { platformId: recipientId } });
    const pageId = contact?.platformPageId;

    let token = null;

    const tokenMapSetting = await prisma.systemSetting.findUnique({ where: { key: 'chatbot_fb_page_tokens' } });
    if (tokenMapSetting && pageId) {
      try {
        const parsed = JSON.parse(tokenMapSetting.value);
        if (Array.isArray(parsed)) {
          const match = parsed.find(p => String(p.pageId) === String(pageId));
          if (match) token = match.accessToken;
        } else if (parsed && parsed[pageId]) {
          token = parsed[pageId];
        }
      } catch (e) {
        console.error("Failed to parse chatbot_fb_page_tokens:", e);
      }
    }

    if (!token) {
      const tokenSetting = await prisma.systemSetting.findUnique({ where: { key: 'chatbot_fb_access_token' } });
      token = tokenSetting?.value;
    }

    if (!token) {
      console.log("Facebook Access Token not configured, skipping FB send.");
      return;
    }

    const url = `https://graph.facebook.com/v18.0/me/messages?access_token=${token}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipient: { id: recipientId },
        message: { text }
      })
    });

    const data = await response.json();
    if (data.error) {
      console.error("Facebook API Error:", data.error);
    } else {
      console.log(`Facebook message sent successfully to ${recipientId} via Page ${pageId || 'default'}`);
    }
  } catch (error) {
    console.error("Error sending message to Facebook:", error);
  }
}

async function deleteTrainingDocument(openaiFileId) {
  if (!process.env.OPENAI_API_KEY) throw new Error("Missing OPENAI_API_KEY");
  
  const { vectorStoreId } = await getOrCreateAssistant();
  
  try {
    // 1. Delete file from the vector store
    await openai.vectorStores.files.delete(openaiFileId, { vector_store_id: vectorStoreId });
  } catch (err) {
    console.error("Failed to delete file from vector store:", err);
  }

  try {
    // 2. Delete the file from OpenAI storage
    await openai.files.delete(openaiFileId);
  } catch (err) {
    console.error("Failed to delete file from OpenAI storage:", err);
  }
}

async function transcribeAudio(filePath) {
  if (!process.env.OPENAI_API_KEY) throw new Error("Missing OPENAI_API_KEY");
  
  const response = await openai.audio.transcriptions.create({
    file: fs.createReadStream(filePath),
    model: "whisper-1",
  });
  
  return response.text;
}

module.exports = {
  uploadTrainingDocument,
  deleteTrainingDocument,
  syncDocumentStatuses,
  transcribeAudio,
  sendFacebookMessage,
  triggerAiAutoReply
};
