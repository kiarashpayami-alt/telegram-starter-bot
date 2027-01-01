
import { InlineKeyboard, InputFile } from "grammy"
import youtubedl from "youtube-dl-exec"
import ffmpegPath from "ffmpeg-static"
import os from "node:os"
import path from "node:path"
import fs from "node:fs/promises"

const OWNER_ID = 914919197
const activeDownloads = new Set()
const MAX_SIZE = 49 * 1024 * 1024

export function registerCommands(bot) {

  bot.use(async (ctx, next) => {
    if (ctx.from?.id !== OWNER_ID) {
      if (ctx.chat) {
        await ctx.reply("⛔ دسترسی به این ربات مجاز نیست.")
      }
      return
    }

    await next()
  })

  bot.command("start", (ctx) =>
    ctx.reply("سلام مالک 👋\nKia Media Downloader آماده است.")
  )

  bot.command("help", (ctx) =>
    ctx.reply(
      "لینک ویدئوی عمومی یوتیوب را بفرست.\nکیفیت هدف: حداکثر 720p\nحداکثر حجم: 49 مگابایت"
    )
  )

  bot.command("ping", (ctx) =>
    ctx.reply("ربات فعاله 🟢")
  )

  bot.on("message:text", async (ctx) => {

    const url = ctx.message.text.match(/https?:\/\/[^\s]+/i)?.[0]

    if (!url || url.startsWith("/")) return

    if (!/^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(url)) {
      await ctx.reply("لطفاً لینک معتبر یوتیوب بفرست.")
      return
    }

    const chatId = String(ctx.chat.id)

    if (activeDownloads.has(chatId)) {
      await ctx.reply("یک دانلود در حال انجامه؛ لطفاً صبر کن.")
      return
    }

    activeDownloads.add(chatId)

    let dir

    try {

      dir = await fs.mkdtemp(
        path.join(os.tmpdir(), "kia-")
      )

      await ctx.reply("لینک دریافت شد؛ در حال دانلود ویدئو با کیفیت حداکثر 720p…")

      await youtubedl.exec(url, {

        noPlaylist: true,
        noWarnings: true,
        noProgress: true,
        verbose: true,

        remoteComponents: "ejs:github",
        jsRuntimes: "node",

        extractorArgs: "youtube:player_client=web,tv",

        maxFilesize: "48M",

        format:
          "bestvideo[height<=720]+bestaudio/best[height<=720]/best",

        mergeOutputFormat: "mp4",

        output: path.join(
          dir,
          "%(title).70B-%(id)s.%(ext)s"
        ),

        ...(ffmpegPath
          ? { ffmpegLocation: ffmpegPath }
          : {})

      }, {
        timeout: 480000
      })

      const names = await fs.readdir(dir)

      const files = names.filter(
        (name) =>
          !name.endsWith(".part") &&
          !name.endsWith(".ytdl")
      )

      if (files.length === 0) {
        throw new Error("No downloaded file")
      }

      const filePath = path.join(dir, files[0])
      const stat = await fs.stat(filePath)

      if (!stat.isFile() || stat.size === 0) {
        throw new Error("Invalid downloaded file")
      }

      if (stat.size > MAX_SIZE) {
        throw new Error("File too large")
      }

      await ctx.replyWithDocument(
        new InputFile(filePath),
        {
          caption: "دانلود با Kia Media Downloader ✅"
        }
      )

    } catch (error) {

      console.error("Download error:", error)

      const message = String(
        error?.stderr || error?.message || ""
      )

      if (
        message.includes("Sign in to confirm") ||
        message.includes("PO Token") ||
        message.includes("bot")
      ) {
        await ctx.reply(
          "یوتیوب درخواست سرور را مسدود کرده است. تنظیمات تأیید درخواست یوتیوب هنوز کامل نیست."
        )
      } else if (
        message.includes("File too large")
      ) {
        await ctx.reply(
          "حجم فایل از محدودیت فعلی تلگرام بیشتر است."
        )
      } else {
        await ctx.reply(
          "دانلود ناموفق بود. گزارش سرور را بررسی کن."
        )
      }

    } finally {

      activeDownloads.delete(chatId)

      if (dir) {
        await fs.rm(dir, {
          recursive: true,
          force: true
        }).catch(() => {})
      }
    }
  })
}
