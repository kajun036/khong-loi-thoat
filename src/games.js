// Ghép 100 trò từ 9 nhóm. Mỗi trò có id riêng, tên riêng và hàm mount riêng.
import { gamesA } from './games-a.js';
import { gamesB } from './games-b.js';
import { gamesC } from './games-c.js';
import { gamesD } from './games-d.js';
import { gamesE } from './games-e.js';
import { gamesF } from './games-f.js';
import { gamesG } from './games-g.js';
import { gamesH } from './games-h.js';
import { gamesI } from './games-i.js';

export const CATS = [
  { id: 'wheel', label: 'Vòng quay & may mắn', short: 'Vòng quay', icon: '🎡' },
  { id: 'cards', label: 'Thẻ & bí mật', short: 'Thẻ & bí mật', icon: '🃏' },
  { id: 'physics', label: 'Vận động & vật lý', short: 'Vận động', icon: '🎢' },
  { id: 'arena', label: 'Đấu trường & loại trực tiếp', short: 'Đấu trường', icon: '🏆' },
  { id: 'brain', label: 'Trí tuệ & câu đố', short: 'Trí tuệ', icon: '🧠' },
  { id: 'speed', label: 'Tốc độ & phản xạ', short: 'Tốc độ', icon: '⚡' },
  { id: 'nature', label: 'Thiên nhiên & sinh vật', short: 'Thiên nhiên', icon: '🌿' },
  { id: 'festival', label: 'Lễ hội & phiêu lưu', short: 'Lễ hội', icon: '🏮' },
  { id: 'group', label: 'Nhóm & kết nối', short: 'Nhóm', icon: '👥' },
];

export const GAMES = [...gamesA, ...gamesB, ...gamesC, ...gamesD, ...gamesE, ...gamesF, ...gamesG, ...gamesH, ...gamesI];
export const CAT_MAP = Object.fromEntries(CATS.map((c) => [c.id, c]));

// Kiểm tra toàn vẹn dữ liệu trò chơi (dùng khi kiểm thử và khi khởi động).
export function validateGames(games = GAMES) {
  const errors = [];
  if (games.length !== 100) errors.push(`Cần đúng 100 trò, hiện có ${games.length}.`);
  const ids = new Set(), names = new Set();
  games.forEach((game, i) => {
    if (game.id !== i + 1) errors.push(`Trò thứ ${i + 1} có id ${game.id} (lệch thứ tự).`);
    if (ids.has(game.id)) errors.push(`Trùng id ${game.id}.`); ids.add(game.id);
    const key = game.name.trim().toLowerCase();
    if (names.has(key)) errors.push(`Trùng tên trò: ${game.name}.`); names.add(key);
    if (!CAT_MAP[game.cat]) errors.push(`Trò ${game.name} có nhóm không hợp lệ: ${game.cat}.`);
    if (typeof game.mount !== 'function') errors.push(`Trò ${game.name} thiếu hàm mount.`);
  });
  return errors;
}
