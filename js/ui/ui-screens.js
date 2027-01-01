// All the full screens, by name: what ui.open(name, data) can show.
// ui-menus.js: warning title terms watch daily pause controls options bench dead ending    ui-book.js: book page number    ui-shop.js: shop
import { clock } from './ui-kit.js'; import { createMenus } from './ui-menus.js'; import { createBook } from './ui-book.js'; import { createShop } from './ui-shop.js';
export const createScreens = (ctx, ui) => ({ ...createMenus(ctx, ui), ...createBook(ctx, ui), ...createShop(ctx, ui), clock });
