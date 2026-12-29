// The name and colour each player picks. Names from other players pass through the same checks.
import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity';

export const PALETTE = [0xffc64a, 0xff7a3d, 0xe8433f, 0xf2477c, 0xe58ae0, 0x8f6af0, 0x4a90f0, 0x3fc4b4, 0x5cb85c, 0xb7d84a, 0xf4f0ff, 0x6a5a78];
const rude = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });
export const NAME_MAX = 10;
export const tidy = s => String(s ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, NAME_MAX);
/** A tidy name, or '' if it is empty or rude. */
export function goodName(s) { const n = tidy(s); return n && !rude.hasMatch(n) && !rude.hasMatch(n.replace(/\d/g, '')) ? n[0].toUpperCase() + n.slice(1).toLowerCase() : ''; }
export const goodColour = c => Number.isInteger(c) && c >= 0 && c < PALETTE.length ? c : -1;
export function load() { try { const p = JSON.parse(localStorage.getItem('fusetail-me')) || {}; return { n: goodName(p.n), c: goodColour(p.c) }; } catch { return { n: '', c: -1 }; } }
export function save(p) { try { localStorage.setItem('fusetail-me', JSON.stringify(p)); } catch {} }
