
const OWNER_ID = 914919197

export function registerCommands(bot) {
  bot.command("start", async (ctx) => {
    if (ctx.from?.id !== OWNER_ID) {
      return ctx.reply("⛔ دسترسی به این ربات مجاز نیست.")
    }

    await ctx.reply("سلام مالک اصلی 👋\nKia Media Downloader آماده است.")
  })

  bot.command("id", (ctx) => {
    return ctx.reply(`شناسه عددی شما: ${ctx.from.id}`)
  })

  bot.on("message:text", async (ctx) => {
    if (ctx.from?.id !== OWNER_ID) {
      return ctx.reply("⛔ این ربات خصوصی است.")
    }

    await ctx.reply("✅ دسترسی مالک تأیید شد.")
  })
}
