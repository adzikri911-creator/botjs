const { SlashCommandBuilder } = require('discord.js');
const { card, cardProgress, buildBypassResultPayload } = require('../utils/cards');
const { bypassLink } = require('../utils/api');
const { PROGRESS_TICK_MS } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('bypass')
        .setDescription('Bypass link shortener')
        .addStringOption(o => o
            .setName('url')
            .setDescription('Link yang ingin di-bypass')
            .setRequired(true))
        .toJSON(),

    async execute(interaction) {
        const url = interaction.options.getString('url', true);

        await interaction.deferReply();
        const start = Date.now();
        let stopped = false;
        let frameIdx = 0;

        const tick = async () => {
            if (stopped) return;
            const elapsed = Date.now() - start;
            const ratio = Math.min(1, elapsed / 8000);
            const pct = Math.min(95, ratio * 95);
            frameIdx += 1;
            try {
                await interaction.editReply({
                    embeds: [cardProgress({
                        title: 'Menelusuri Tautan',
                        label: 'Mengecek jalur redirect',
                        pct,
                        frameIdx,
                    })],
                });
            } catch (_) {}
        };

        const interval = setInterval(tick, PROGRESS_TICK_MS);
        tick();

        try {
            const data = await bypassLink({ url });
            stopped = true;
            clearInterval(interval);

            const executionMs = Date.now() - start;
            const payload = data.data || data;
            const bypassedUrl = payload.bypassedUrl || null;

            const resultEmbed = buildBypassResultPayload({
                requester: `<@${interaction.user.id}>`,
                originalUrl: url,
                bypassedUrl,
                executionMs,
            });

            await interaction.editReply({ embeds: [resultEmbed] });
        } catch (err) {
            stopped = true;
            clearInterval(interval);
            const msg = err.response?.data?.message || err.message;
            await interaction.editReply({
                embeds: [card('Bypass Gagal', msg)],
            }).catch(() => {});
        }
    },
};
