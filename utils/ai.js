const axios = require('axios');
const { GEMINI_API_KEY, GEMINI_MODEL } = require('../config');

function getApiKey() {
    return String(process.env.GEMINI_API_KEY || GEMINI_API_KEY || '').trim();
}

function getModelName() {
    const raw = String(process.env.GEMINI_MODEL || GEMINI_MODEL || 'gemini-2.5-flash').trim();
    const clean = raw.replace(/^models\//i, '').replace(/^\/+|\/+$/g, '');
    return clean || 'gemini-2.5-flash';
}

async function generateAiReply({ channelId, prompt, authorName }) {
    const apiKey = getApiKey();
    if (!apiKey) {
        throw new Error('GEMINI_API_KEY belum diatur di config.js atau environment variable.');
    }

    const model = getModelName();
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    const systemInstruction = 'Kamu adalah Vertex, AI assistant yang ramah, asik, dan membantu di dalam server Discord.';
    const fullPrompt = `${systemInstruction}\nPengguna "${authorName}" bertanya/berkata: ${prompt}`;

    try {
        const response = await axios.post(
            endpoint,
            {
                contents: [
                    {
                        role: 'user',
                        parts: [{ text: fullPrompt }],
                    },
                ],
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 1000,
                },
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'x-goog-api-key': apiKey,
                },
                timeout: 45000,
            }
        );

        const parts = response.data?.candidates?.[0]?.content?.parts || [];
        const replyText = parts.map(p => (typeof p?.text === 'string' ? p.text : '')).join('').trim();
        
        return replyText || 'Maaf, saya tidak dapat menghasilkan respons saat ini.';
    } catch (err) {
        const apiMsg = err.response?.data?.error?.message || err.message;
        throw new Error(apiMsg);
    }
}

module.exports = {
    generateAiReply,
};
