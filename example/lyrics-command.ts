/**
 * Your existing live-lyrics command, adapted to render the KaeruLyrics card instead of Components V2 text.
 * NOT compiled here (it depends on your bot's own modules), so treat it as a drop-in starting point.
 *
 * What changed vs. your version:
 *  - LyricsFetcher (lrclib + Musixmatch scraping, title cleaning, Redis cache) -> kaerucard's getLyrics().
 *  - buildLiveContainer/buildStaticContainer -> one PNG card, rendered only when getFrameKey() changes.
 *  - The message is a classic message (embed + file). Components V2 messages can't contain embeds, so the
 *    "Searching..." reply must be a plain message too (a V2 flag can't be removed by editing).
 */
import { AttachmentBuilder, ComponentType, EmbedBuilder } from "discord.js";
import { getFrameKey, getLyrics, KaeruLyrics, type LyricsCache } from "kaerucard";
import { getRedis } from "../../db/redis.js";
import { Middleware } from "../../middlewares/index.js";
import type { CommandContext } from "../../structures/context/index.js";
import { defineCommand } from "../../types/index.js";
import { ActionRow, secondaryButton } from "../../utils/components.js";

const LIVE_TICK_MS = 1_000;
const LIVE_SESSION_MS = 300_000;
const POSITION_LEAD_MS = 350; // compensates Discord edit latency, same as before

// Keep using Redis for the 24h cache
const redisCache: LyricsCache = {
	async get(key) {
		const v = await getRedis().get(key);
		return v === null ? undefined : (JSON.parse(v) as never);
	},
	async set(key, value, ttlMs) {
		await getRedis().set(key, JSON.stringify(value), "PX", ttlMs);
	},
};

export default defineCommand({
	name: "lyrics",
	aliases: ["ly"],
	description: "View live lyrics card for the current track",
	category: "music",
	middleware: [
		Middleware.Cooldown(10),
		Middleware.GuildOnly(),
		Middleware.VoiceRequired(),
		Middleware.SameVoiceChannel(),
		Middleware.PlayerCheck("playing"),
	],
	async execute(ctx: CommandContext) {
		const player = ctx.client.music.getPlayer(ctx.guild.id);
		const track = player?.currentTrack;
		if (!player || !track) {
			await ctx.reply({ content: "No track is playing." });
			return;
		}

		await ctx.reply({ content: "🔎 Searching lyrics…" });

		const found = await getLyrics(
			{ track: track.info.title, artist: track.info.author, duration: track.info.length / 1000 },
			{ musixmatchDesktop: true, cache: redisCache, cacheTtlMs: 86_400_000 }, // lrclib first, then Musixmatch
		);
		if (!found || (!found.instrumental && found.lyrics.length === 0)) {
			await ctx.editReply({ content: `No lyrics found for **${track.info.title}**.` });
			return;
		}

		const botName = ctx.client.user?.username ?? "Bot";
		const render = async (position: number) => {
			const buf = await new KaeruLyrics({
				name: track.info.title,
				author: track.info.author,
				thumbnail: track.info.artworkUrl ?? undefined,
				lyrics: found.lyrics,
				instrumental: found.instrumental,
				position, // plain (unsynced) lyrics ignore position and show from the first line
				botName,
				scale: 0.75, // ~900x675: smaller upload, still crisp in the 400x300 embed box
			}).build();
			const file = new AttachmentBuilder(buf, { name: `lyrics-${Date.now()}.png` });
			return { embeds: [new EmbedBuilder().setColor(0x2b2d31).setImage(`attachment://${file.name}`)], files: [file] };
		};
		const row = (disabled = false) => ActionRow().addComponents(secondaryButton("✕", "lyrics_close", disabled));

		// ---- position anchor (same idea as before: extrapolate between Lavalink playerUpdate events) ----
		let anchorTime = Date.now();
		let anchorPosition = player.position;
		let paused = player.paused;
		const estimated = () => anchorPosition + (paused ? 0 : Date.now() - anchorTime) + POSITION_LEAD_MS;
		const onPlayerUpdate = (_: unknown, data: { state?: { time?: number; position?: number } }) => {
			if (!data?.state) return;
			anchorTime = data.state.time ?? Date.now();
			anchorPosition = data.state.position ?? anchorPosition;
		};
		ctx.client.music.on("playerUpdate", onPlayerUpdate);

		const message = await ctx.editReply({ content: "", ...(await render(estimated())), components: [row()] });
		let lastKey = getFrameKey(found.lyrics, { position: estimated(), instrumental: found.instrumental });
		let lastPaused = paused;
		let busy = false;

		const collector = message.createMessageComponentCollector({
			componentType: ComponentType.Button,
			time: LIVE_SESSION_MS,
			filter: (i) => i.user.id === ctx.user.id && i.customId === "lyrics_close",
		});

		// Edit only when the picture would change (new line / dots step / pause) -> far fewer edits than 1/s.
		const interval = setInterval(async () => {
			const p = ctx.client.music.getPlayer(ctx.guild.id);
			if (!p || p.destroyed || p.currentTrack?.encoded !== track.encoded) return void collector.stop("track_changed");
			paused = p.paused;
			const position = estimated();
			const key = getFrameKey(found.lyrics, { position, instrumental: found.instrumental });
			if ((key === lastKey && paused === lastPaused) || busy) return;
			lastKey = key;
			lastPaused = paused;
			busy = true; // never overlap renders
			try {
				await message.edit({ ...(await render(position)), attachments: [] }); // [] drops the previous image
			} catch {
				/* message deleted */
			} finally {
				busy = false;
			}
		}, LIVE_TICK_MS);

		collector.on("collect", async (i) => {
			await i.deferUpdate().catch(() => undefined);
			collector.stop("closed");
			await message.delete().catch(() => undefined);
		});
		collector.on("end", async (_, reason) => {
			clearInterval(interval);
			ctx.client.music.off("playerUpdate", onPlayerUpdate);
			if (reason !== "closed") await message.edit({ components: [row(true)] }).catch(() => undefined);
		});
	},
});
