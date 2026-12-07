const axios = require('axios');
const { API_BASE, API_KEY } = require('../config');

const client = axios.create({
    baseURL: API_BASE,
    timeout: 60000,
    headers: {
        'x-api-key': API_KEY,
        'Content-Type': 'application/json',
    },
});

async function uploadAudio({ url, type }) {
    const res = await client.post('/upload', { url, type });
    return res.data;
}

async function bypassLink({ url }) {
    const res = await client.post('/bypass', { url });
    return res.data;
}

module.exports = { uploadAudio, bypassLink };
