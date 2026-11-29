// Active paid campaign shown in every AdSlot. Set to null (or let `until` pass) to go back to "Sua marca aqui".
const PONTO_FINAL = {
  name: "O Ponto Final – Imersão",
  href: "https://imersaoopontofinal.com.br/?utm_source=centraldenoticias24h&utm_medium=banner&utm_campaign=ponto-final",
  // 12/12/2026, 16h (Brasília) = 19h UTC: the campaign ends when the event starts.
  until: Date.parse("2026-12-12T19:00:00Z"),
};

export const campaign = Date.now() < PONTO_FINAL.until ? PONTO_FINAL : null;
