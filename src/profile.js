// The name and colour each player picks. Names from other players pass through the same checks.
import { KINDS } from './monsters.js';
import { ITEMS, goodWear } from './cosmetics.js';
import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity';

export const PALETTE = [0xffc64a, 0xff7a3d, 0xe8433f, 0xf2477c, 0xe58ae0, 0x8f6af0, 0x4a90f0, 0x3fc4b4, 0x5cb85c, 0xb7d84a, 0xf4f0ff, 0x6a5a78];
const rude = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });
export const NAME_MAX = 10;
export const tidy = s => String(s ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, NAME_MAX);
/** A tidy name, or '' if it is empty or rude. */
export function goodName(s) { const n = tidy(s); return n && !rude.hasMatch(n) && !rude.hasMatch(n.replace(/\d/g, '')) ? n[0].toUpperCase() + n.slice(1).toLowerCase() : ''; }
export const goodColour = c => Number.isInteger(c) && c >= 0 && c < PALETTE.length ? c : -1;
export const goodKind = m => Number.isInteger(m) && KINDS[m] ? m : 0; // which monster they like to be
export function load() { try { const p = JSON.parse(localStorage.getItem('fusetail-me')) || {}; return { n: goodName(p.n), c: goodColour(p.c), w: goodWear(p.w), m: goodKind(p.m) }; } catch { return { n: '', c: -1, w: goodWear(), m: 0 }; } }
export function save(p) { try { localStorage.setItem('fusetail-me', JSON.stringify(p)); } catch {} }

// Coins are only ever earned by playing, and live in this browser.
export function loadPurse() { try { const p = JSON.parse(localStorage.getItem('fusetail-purse')) || {}; return { coins: Number.isInteger(p.coins) && p.coins > 0 ? p.coins : 0, own: Array.isArray(p.own) ? p.own.filter(i => ITEMS[i]) : [] }; } catch { return { coins: 0, own: [] }; } }
export function savePurse(p) { try { localStorage.setItem('fusetail-purse', JSON.stringify(p)); } catch {} }
