// PNG icons from src/assets/icons (traits and power buttons).
const urls = import.meta.glob('../assets/icons/*.png', { eager: true, query: '?url', import: 'default' });
export const iconUrl = name => urls[`../assets/icons/${name}.png`] || '';
export const TRAIT_ICON = {
  brave: 'trait_brave', tough: 'trait_tough', frail: 'trait_frail',
  swift: 'trait_swift', glutton: 'trait_glutton', wise: 'trait_wise'
};
export const TOOL_ICON = {
  lightning: 'tool_lightning', fire: 'tool_fire', fireball: 'tool_fireball', meteor: 'tool_meteor',
  heal: 'tool_heal', bless: 'tool_bless', curse: 'tool_curse', freeze: 'tool_freeze',
  plague: 'tool_plague', berry_bush: 'tool_berry_bush'
};
