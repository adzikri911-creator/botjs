module.exports = {
    // Token & ID Bot Discord (Wajib diisi)
    DISCORD_TOKEN: process.env.DISCORD_TOKEN || 'MTU3NTM1ODQwMzQxMTE4MTY2OA.GpPMBl.9Jp6bqlz5K94YRxiwBcf9f0dvBZk5fwHuGGmuw',
    CLIENT_ID: process.env.CLIENT_ID || '1575358403411181668',

    // Konfigurasi API Boombox & Bypass
    API_BASE: process.env.API_BASE || 'https://zennq.web.id/api/bypass',
    API_KEY: process.env.API_KEY || 'zq_s3utsc8yfqw2ung1w8rybkqxr9fl1gcb',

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
