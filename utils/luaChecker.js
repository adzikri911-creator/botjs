const axios = require('axios');

const EMOJI_LOADING = '🔍';
const EMOJI_WARN = '⚠️';
const EMOJI_SAFE = '✅';

function isLuaAttachment(attachment) {
    if (!attachment) return false;
    const name = String(attachment.name || '').toLowerCase();
    return name.endsWith('.lua') || name.endsWith('.luac');
}

function formatSizeMb(bytes) {
    const size = Number(bytes) || 0;
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

async function analyzeLuaAttachment(attachment) {
    const downloadUrl = attachment.url || attachment.proxyURL;
    if (!downloadUrl) throw new Error('URL file Lua tidak valid.');

    const res = await axios.get(downloadUrl, {
        responseType: 'arraybuffer',
        timeout: 30000,
        maxContentLength: 20 * 1024 * 1024,
    });

    const buffer = Buffer.from(res.data);
    const fileName = attachment.name || 'script.lua';
    const isCompiled = fileName.toLowerCase().endsWith('.luac') || buffer.slice(0, 4).toString('hex') === '1b4c7561';
    const text = buffer.toString('utf8');

    const findings = [];
    let risky = false;

    const suspiciousPatterns = [
        { regex: /os\.execute/i, desc: 'Eksekusi perintah sistem (`os.execute`)' },
        { regex: /io\.popen/i, desc: 'Akses proses shell (`io.popen`)' },
        { regex: /loadstring|load\s*\(/i, desc: 'Pemuatan kode dinamis (`loadstring`/`load`)' },
        { regex: /https?:\/\/[^\s'"]+/i, desc: 'Koneksi jaringan eksternal (URL ditemukan)' },
        { regex: /socket\.http|requests|copas/i, desc: 'Penggunaan modul HTTP/Socket' },
        { regex: /ffi\.load|ffi\.cdef/i, desc: 'Akses memori/library native (`LuaJIT FFI`)' },
    ];

    const monetApis = [];
    if (/samp/i.test(text)) monetApis.push('SAMP Events');
    if (/imgui|mimgui/i.test(text)) monetApis.push('mimgui/ImGui');
    if (/memory/i.test(text)) monetApis.push('Memory');
    if (/ffi/i.test(text)) monetApis.push('FFI');
    if (monetApis.length === 0) monetApis.push('Standard Lua');

    if (isCompiled) {
        risky = true;
        findings.push('File dalam bentuk terkompilasi (`.luac`), isi kode sumber tidak dapat diaudit sepenuhnya.');
    }

    for (const p of suspiciousPatterns) {
        if (p.regex.test(text)) {
            risky = true;
            findings.push(p.desc);
        }
    }

    if (findings.length === 0) {
        findings.push('Tidak ditemukan pola berbahaya yang umum pada skrip.');
    }

    return {
        fileName,
        sizeMb: formatSizeMb(buffer.length),
        scriptType: isCompiled ? 'Compiled Lua (.luac)' : 'Source Lua (.lua)',
        monetLoaderApis: monetApis,
        risky,
        findings,
        summary: risky
            ? 'Skrip terdeteksi memiliki indikator berisiko atau terenkripsi. Gunakan dengan hati-hati.'
            : 'Skrip tampak aman dari fungsi sistem berbahaya umum.',
    };
}

module.exports = {
    EMOJI_LOADING,
    EMOJI_WARN,
    EMOJI_SAFE,
    isLuaAttachment,
    formatSizeMb,
    analyzeLuaAttachment,
};
