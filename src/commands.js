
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

  // بررسی دسترسی مالک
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
    ctx.reply("لینک ویدئو رو بفرست.\nحداکثر حجم فایل 49 مگابایته.")
  )

  bot.command("ping", (ctx) =>
    ctx.reply("ربات فعاله 🟢")
  )

  bot.on("message:text", async (ctx) => {
    const url = ctx.message.text.match(/https?:\/\/[^\s]+/i)?.[0]
    if (!url || url.startsWith("/")) return

    const chatId = String(ctx.chat.id)

    if (activeDownloads.has(chatId)) {
      await ctx.reply("یک دانلود در حال انجامه؛ لطفاً صبر کن.")
      return
    }

    activeDownloads.add(chatId)
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "kia-"))

    try {
      await ctx.reply("لینک دریافت شد؛ در حال دانلود ویدئو…")

      await youtubedl.exec(url, {
        noPlaylist: true,
        noWarnings: true,
        noProgress: true,
        maxFilesize: "48M",
        format: "best[ext=mp4]/best",
        output: path.join(dir, "%(title).70B-%(id)s.%(ext)s"),
        ...(ffmpegPath ? { ffmpegLocation: ffmpegPath } : {}),
      }, { timeout: 480000 })

      const names = await fs.readdir(dir)
      const file = names.find((n) => !n.endsWith(".part"))

      if (!file) throw new Error("No downloaded file")

      const filePath = path.join(dir, file)
      const stat = await fs.stat(filePath)

      if (stat.size > MAX_SIZE || stat.size === 0)
        throw new Error("File too large")

      await ctx.replyWithDocument(new InputFile(filePath), {
        caption: "دانلود با Kia Media Downloader ✅",
      })

    } catch (error) {
      console.error("Download error:", error)
      await ctx.reply("دانلود ناموفق بود. گزارش سرور رو بررسی کن.")
    } finally {
      activeDownloads.delete(chatId)
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {})
    }
  })
}
