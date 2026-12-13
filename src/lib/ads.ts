// Active paid campaign shown in every AdSlot. Set `campaign` to null to go back to "Sua marca aqui".
// The banner art lives in components/AdSlot.astro (Oliveira Village).
const WHATSAPP_TEXT = "Vi no site da Central de Notícias e quero saber sobre o Oliveira Village";

export const campaign: { name: string; href: string } | null = {
  name: "Oliveira Village",
  href: `https://wa.me/5511980364219?text=${encodeURIComponent(WHATSAPP_TEXT)}`,
};
