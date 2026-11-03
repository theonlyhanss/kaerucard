/**
 * Minimal discord.js v14 bot using kaerucard:
 *   /nowplaying  -> KaeruCard, progress bar refreshed every 10s
 *   /lyrics      -> KaeruLyrics, live card that only re-renders when the picture changes
 *
 * Run:  DISCORD_TOKEN=... GUILD_ID=... node example/bot-basic.js
 * Optional env: MUSIXMATCH_KEY (official API), DEMO_COVER (image URL/path for the demo track)
 * Needs: npm i discord.js   (Node 18+)
 */
const { AttachmentBuilder, Client, EmbedBuilder, GatewayIntentBits } = require("discord.js");
const { KaeruCard, KaeruLyrics, getFrameKey, getLyrics } = require("kaerucard");

const LEAD_MS = 350; // compensates Discord edit latency so the highlighted line matches what people hear
const SESSION_MS = 5 * 60_000; // interaction replies can be edited for 15 min; keep sessions short

// ---------------------------------------------------------------------------------------------
// 1) Plug in YOUR player here (Lavalink/Shoukaku, discord-player, ...).
//    It must return the track plus the *real* playback position in ms, or null when nothing plays.
//    The stub below fakes a playing track so the example runs end to end.
// ---------------------------------------------------------------------------------------------
const startedAt = Date.now();
function getPlayback(guildId) {
    return {
        paused: false,
        position: Date.now() - startedAt,
        track: {
            id: "demo-1",
            title: "Blinding Lights",
            author: "The Weeknd",
            album: "After Hours",
            artworkUrl: process.env.DEMO_COVER, // undefined -> neutral fallback background
            length: 200_000,
        },
    };
}

// ---------------------------------------------------------------------------------------------
// 2) Helpers
// ---------------------------------------------------------------------------------------------
const fmt = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** PNG buffer -> embed image. Unique file name avoids Discord/client image caching on every edit. */
function toPayload(buffer) {
    const file = new AttachmentBuilder(buffer, { name: `kaeru-${Date.now()}.png` });
    const embed = new EmbedBuilder().setColor(0x2b2d31).setImage(`attachment://${file.name}`);
    return { embeds: [embed], files: [file], attachments: [] }; // attachments: [] drops the previous image
}

// One live session per guild: starting a new one stops the old one.
const sessions = new Map();

/**
 * Re-renders only when keyOf() changes. keyOf() returning null stops the session.
 * Renders never overlap, and the loop dies if the reply was deleted.
 */
async function startSession(interaction, { tickMs, keyOf, render }) {
    sessions.get(interaction.guildId)?.();

    await interaction.editReply(await render());
    let lastKey = keyOf();
    let busy = false;
    const started = Date.now();

    const stop = () => { clearInterval(timer); sessions.delete(interaction.guildId); };
    const timer = setInterval(async () => {
        if (busy) return;
        if (Date.now() - started > SESSION_MS) return stop();
        const key = keyOf();
        if (key === null) return stop();   // track ended / changed
        if (key === lastKey) return;       // picture would be identical, skip the edit
        busy = true;
        lastKey = key;
        try {
            await interaction.editReply(await render());
        } catch {
            stop();                        // message deleted or token expired
        } finally {
            busy = false;
        }
    }, tickMs);
    sessions.set(interaction.guildId, stop);
}

// ---------------------------------------------------------------------------------------------
// 3) Commands
// ---------------------------------------------------------------------------------------------
async function handleNowPlaying(interaction) {
    const start = getPlayback(interaction.guildId);
    if (!start) return interaction.reply({ content: "Tidak ada lagu yang sedang diputar.", ephemeral: true });
    await interaction.deferReply();

    const render = async () => {
        const pb = getPlayback(interaction.guildId);
        const { track } = pb;
        const buffer = await new KaeruCard({
            name: track.title,
            author: track.author,
            thumbnail: track.artworkUrl,
            progress: track.length ? (pb.position / track.length) * 100 : 0,
            startTime: fmt(pb.position),
            endTime: fmt(track.length),
        }).build();
        return toPayload(buffer);
    };

    await startSession(interaction, {
        tickMs: 2_000,
        render,
        keyOf: () => {
            const pb = getPlayback(interaction.guildId);
            if (!pb || pb.track.id !== start.track.id) return null;
            return `${Math.floor(pb.position / 10_000)}:${pb.paused}`; // update every 10s (and on pause/resume)
        },
    });
}

async function handleLyrics(interaction) {
    const start = getPlayback(interaction.guildId);
    if (!start) return interaction.reply({ content: "Tidak ada lagu yang sedang diputar.", ephemeral: true });
    await interaction.deferReply();

    const t = start.track;
    const found = await getLyrics(
        { track: t.title, artist: t.author, duration: t.length / 1000 },
        { musixmatchKey: process.env.MUSIXMATCH_KEY }, // lrclib works without a key
    );
    if (!found || (!found.instrumental && found.lyrics.length === 0)) {
        return interaction.editReply({ content: `Lirik untuk **${t.title}** tidak ditemukan.` });
    }

    const render = async () => {
        const pb = getPlayback(interaction.guildId);
        const buffer = await new KaeruLyrics({
            name: t.title,
            author: t.author,
            album: t.album,
            thumbnail: t.artworkUrl,
            lyrics: found.lyrics,
            instrumental: found.instrumental,
            position: pb.position + LEAD_MS, // plain (unsynced) lyrics ignore this and start at line 1
            botName: interaction.client.user.username, // "Generated by <bot>"
            scale: 0.75, // 900x675: lighter upload, still crisp in the 400x300 embed box
        }).build();
        return toPayload(buffer);
    };

    await startSession(interaction, {
        tickMs: 1_000,
        render,
        keyOf: () => {
            const pb = getPlayback(interaction.guildId);
            if (!pb || pb.track.id !== t.id) return null;
            return getFrameKey(found.lyrics, { position: pb.position + LEAD_MS, instrumental: found.instrumental });
        },
    });
}

// ---------------------------------------------------------------------------------------------
// 4) Bot bootstrap
// ---------------------------------------------------------------------------------------------
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once("ready", async () => {
    await client.application.commands.set(
        [
            { name: "nowplaying", description: "Kartu lagu yang sedang diputar" },
            { name: "lyrics", description: "Kartu lirik live untuk lagu yang sedang diputar" },
        ],
        process.env.GUILD_ID, // guild commands update instantly; omit for global (slow to propagate)
    );
    console.log(`Ready as ${client.user.tag}`);
});

client.on("interactionCreate", async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    try {
        if (interaction.commandName === "nowplaying") await handleNowPlaying(interaction);
        else if (interaction.commandName === "lyrics") await handleLyrics(interaction);
    } catch (err) {
        console.error(err);
        const msg = { content: "Terjadi kesalahan saat membuat kartu.", ephemeral: true };
        if (interaction.deferred || interaction.replied) await interaction.editReply(msg).catch(() => {});
        else await interaction.reply(msg).catch(() => {});
    }
});

client.login(process.env.DISCORD_TOKEN);
