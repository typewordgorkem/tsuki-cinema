// Chat commands. To add one, add a line to the list: its names, who may use
// it, how it is typed, and what it does. run() returns the answer's text key,
// or throws the message to show.
import { t } from "./i18n.mjs";
import { source } from "./core.mjs";
export const simple = (s) =>
  s.toLowerCase().replace(/ı/g, "i").normalize("NFD").replace(/\p{M}/gu, "");
// "!youtube link" becomes its name and the rest; "!!!" is only excitement.
export function parse(text) {
  const [, name, rest = ""] = text.match(/^!(\p{L}+)(?:\s+([^]*))?$/u) || [];
  return name ? { name: simple(name), typed: name, rest: rest.trim() } : null;
}
export function commands({ host, player, clear, kick }) {
  const opened = () => {
    const before = player.playing;
    return () => (host || !before ? "cmd.opening" : "cmd.asked");
  };
  const open = async (rest) => {
    const answer = opened();
    await player.open(rest);
    return answer();
  };
  const list = [
    {
      names: ["youtube", "yt"],
      how: "!youtube https://youtu.be/…",
      run(rest) {
        let kind;
        try {
          kind = source(
            /^https?:/i.test(rest)
              ? rest.replace(/^http:/i, "https:")
              : "https://" + rest,
          ).kind;
        } catch {}
        if (kind !== "youtube") throw Error(t("cmd.youtube"));
        return open(rest);
      },
    },
    { names: ["play", "oynat", "ac"], how: "!play https://…", run: open },
    {
      names: ["queue", "sira", "ekle"],
      how: "!queue https://…",
      run(rest) {
        if (player.enqueue(rest) === false) throw Error(t("queue.full"));
        return "cmd.queued";
      },
    },
    {
      names: ["skip", "gec", "next"],
      host: true,
      run() {
        if (!player.skip()) throw Error(t("cmd.empty"));
        return "cmd.skipped";
      },
    },
    {
      names: ["stop", "kapat"],
      host: true,
      run() {
        player.stop();
        return "cmd.stopped";
      },
    },
    {
      names: ["kick", "cikar"],
      host: true,
      how: "cmd.kickHow",
      run(rest) {
        if (!kick(rest)) throw Error(t("cmd.nobody"));
        return "cmd.kick";
      },
    },
    { names: ["clear", "temizle"], run: () => clear() },
    {
      names: ["help", "yardim", "komutlar"],
      run: () => [t("cmd.help"), host && t("cmd.helpHost")],
    },
  ];
  // Returns nothing for ordinary messages.
  return (text) => {
    const asked = parse(text);
    if (asked) return answer(asked);
  };
  async function answer(asked) {
    const command = list.find((c) => c.names.includes(asked.name));
    const no = (key, vars) => ({ ok: false, text: t(key, vars) });
    if (!command) return no("cmd.unknown", { name: asked.typed });
    if (command.host && !host) return no("cmd.host");
    if (command.how && !asked.rest)
      return no("cmd.usage", { how: t(command.how) });
    try {
      const answer = await command.run(asked.rest);
      return {
        ok: true,
        text: Array.isArray(answer)
          ? answer.filter(Boolean).join("\n")
          : answer && t(answer),
      };
    } catch (err) {
      return { ok: false, text: err.message };
    }
  }
}
