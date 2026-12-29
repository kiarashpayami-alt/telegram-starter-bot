import { InlineKeyboard, InputFile } from "grammy"
import youtubedl from "youtube-dl-exec"
import ffmpegPath from "ffmpeg-static"
import os from "node:os"
import path from "node:path"
import fs from "node:fs/promises"

export function registerCommands(bot) {
  bot.command("start", async (ctx) => {
    await ctx.reply("سلام 👋 به Kia Media Downloader خوش اومدی!")
    await ctx.reply(`شناسه عددی تلگرام شما:\n${ctx.from.id}`)
  })

  bot.command("id", (ctx) =>
    ctx.reply(`شناسه عددی شما: ${ctx.from.id}`)
  )
}
