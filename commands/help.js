const { SlashCommandBuilder } = require('discord.js');
const { cardSections, field } = require('../utils/cards');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Menampilkan daftar perintah dan fitur bot Vertex')
        .toJSON(),

    async execute(interaction) {
        return interaction.reply({
            embeds: [cardSections('Panduan Perintah Vertex Bot', [
                [
                    field('/bb', 'Download audio dari YouTube, TikTok, atau Spotify'),
                    field('/bypass', 'Bypass berbagai macam link shortener'),
                    field('/process', 'Memproses file lampiran audio ke MP3'),
                    field('/help', 'Menampilkan pesan bantuan ini'),
                ].join('\n'),
                [
                    field('/setchannelbb', '[ADMIN] Set channel otomatis Boombox'),
                    field('/setchannelbp', '[ADMIN] Set channel otomatis Bypass'),
                    field('/setchannelai', '[ADMIN] Set channel otomatis Chat AI'),
                    field('/setchannellua', '[ADMIN] Set channel otomatis Check Lua / MonetLoader'),
                    field('/setlogsaran', '[ADMIN] Set channel logs request fitur'),
                    field('/setlogverification', '[ADMIN] Set channel logs verification'),
                    field('/panelverification', '[ADMIN] Kirim panel verifikasi member'),
                    field('/panelrequestfitur', '[ADMIN] Kirim panel tombol Request Fitur'),
                    field('/removechannel', '[ADMIN] Hapus pengaturan channel otomatis'),
                    field('/setupmonitor', '[ADMIN] Setup pesan live monitoring hosting'),
                    field('/offline & /online', '[ADMIN] Atur status mode bot'),
                    field('/pesanall', '[ADMIN] Broadcast pesan update ke channel BB'),
                ].join('\n'),
            ])],
        });
    },
};
