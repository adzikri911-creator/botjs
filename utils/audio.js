const axios = require('axios');
const FormData = require('form-data');
const { API_BASE, API_KEY } = require('../config');

const apiClient = axios.create({
    baseURL: API_BASE,
    timeout: 60000,
    headers: {
        'x-api-key': API_KEY,
    },
});

function isAudioAttachment(attachment) {
    if (!attachment) return false;
    const contentType = String(attachment.contentType || '').toLowerCase();
    const name = String(attachment.name || '').toLowerCase();
    
    const isAudioType = contentType.includes('audio/') || contentType.includes('video/');
    const isAudioExt = /\.(mp3|wav|ogg|m4a|flac|aac|mp4|webm)$/i.test(name);

    return isAudioType || isAudioExt;
}

async function processAudioAttachment(attachment) {
    const startTime = Date.now();
    const downloadUrl = attachment.url || attachment.proxyURL;

    if (!downloadUrl) {
        throw new Error('URL lampiran tidak valid.');
    }

    const fileResponse = await axios.get(downloadUrl, {
        responseType: 'arraybuffer',
        timeout: 45000,
        maxContentLength: 50 * 1024 * 1024,
    });

    const buffer = Buffer.from(fileResponse.data);
    const fileName = attachment.name || 'audio.mp3';

    const formData = new FormData();
    formData.append('file', buffer, { filename: fileName });

    const uploadResponse = await apiClient.post('/process-audio', formData, {
        headers: {
            ...formData.getHeaders(),
        },
    });

    const elapsedMs = Date.now() - startTime;
    const data = uploadResponse.data?.data || uploadResponse.data;

    return {
        title: data.title || fileName,
        url: data.url || data.top4topUrl || null,
        elapsedMs,
    };
}

function logError(context, err, extra = '') {
    const time = new Date().toISOString();
    const msg = err.response?.data?.message || err.message || 'Unknown error';
    console.error(`[${time}] [${context}] ${msg} ${extra ? `(${extra})` : ''}`);
}

module.exports = {
    isAudioAttachment,
    processAudioAttachment,
    logError,
};
