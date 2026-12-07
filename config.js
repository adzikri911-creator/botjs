module.exports = {
    // Token & ID Bot Discord (Wajib diisi)
    DISCORD_TOKEN: process.env.DISCORD_TOKEN || 'ISI_TOKEN_BOT_DISCORD_KAMU_DI_SINI',
    CLIENT_ID: process.env.CLIENT_ID || 'ISI_CLIENT_ID_BOT_KAMU_DI_SINI',

    // Konfigurasi API Boombox & Bypass
    API_BASE: process.env.API_BASE || 'https://api.example.com',
    API_KEY: process.env.API_KEY || 'ISI_API_KEY_KAMU_DI_SINI',

    // Konfigurasi Gemini AI
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || 'ISI_GEMINI_API_KEY_KAMU_DI_SINI',
    GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-2.5-flash',

    // Pengaturan Interval Progress Bar (ms)
    PROGRESS_TICK_MS: 2000,

    // Daftar Platform Boombox
    PLATFORMS: {
        youtube: { label: 'YouTube' },
        tiktok: { label: 'TikTok' },
        spotify: { label: 'Spotify' },
    },
};
