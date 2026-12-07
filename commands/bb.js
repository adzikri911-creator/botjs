const { SlashCommandBuilder } = require('discord.js');
const { card, cardProgress, buildBbResultPayload } = require('../utils/cards');
const { uploadAudio } = require('../utils/api');
const { PLATFORMS, PROGRESS_TICK_MS } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('bb')
        .setDescription('Download audio dari YouTube, TikTok, atau Spotify')
        .addStringOption(o => o
            .setName('platform')
            .setDescription('Pilih platform')
            .setRequired(true)
            .addChoices(
                { name: 'YouTube', value: 'youtube' },
                { name: 'TikTok', value: 'tiktok' },
                { name: 'Spotify', value: 'spotify' },
            ))
        .addStringOption(o => o
            .setName('url')
            .setDescription('Link video / lagu')
            .setRequired(true))
        .toJSON(),

    async execute(interaction) {
        const type = interaction.options.getString('platform', true);
        const url = interaction.options.getString('url', true);

        await interaction.deferReply();
        const start = Date.now();
        let stopped = false;
        let frameIdx = 0;

        const tick = async () => {
            if (stopped) return;
            const elapsed = Date.now() - start;
            const ratio = Math.min(1, elapsed / 20000);
            const pct = Math.min(95, ratio * 95);
            frameIdx += 1;
            try {
                await interaction.editReply({
                    embeds: [cardProgress({
                        title: 'Menyiapkan Audio',
                        label: `Memproses ${PLATFORMS[type]?.label || type}`,
                        pct,
                        frameIdx,
                    })],
                });
            } catch (_) {}
        };

        const interval = setInterval(tick, PROGRESS_TICK_MS);
        tick();

        try {
            const data = await uploadAudio({ url, type });
            stopped = true;
            clearInterval(interval);

            const executionMs = Date.now() - start;
            const payload = data.data || data;
            const title = payload.title || 'Unknown Title';
            const top4topUrl = payload.top4topUrl || null;

            const resultEmbed = buildBbResultPayload({
                title,
                platform: PLATFORMS[type]?.label || type,
                requester: `<@${interaction.user.id}>`,
                sourceUrl: url,
                top4topUrl,
                executionMs,
            });

            await interaction.editReply({ embeds: [resultEmbed] });
        } catch (err) {
            stopped = true;
            clearInterval(interval);
            const msg = err.response?.data?.message || err.message;
            await interaction.editReply({
                embeds: [card('Upload Gagal', msg)],
            }).catch(() => {});
        }
    },
};
