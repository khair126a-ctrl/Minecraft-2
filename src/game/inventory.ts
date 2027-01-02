import {
  ArmorSlotKind,
  CRAFTING_RECIPES,
  CraftingRecipe,
  ITEM_DEFS,
  ItemId,
  NullableSlot,
} from './types';

export const HOTBAR_SIZE = 9;
export const BAG_SIZE = 27;
export const CRAFT_SIZE = 9;
export const ARMOR_SIZE = 4;
export const ARMOR_SLOT_ORDER: ArmorSlotKind[] = [
  'helmet',
  'chestplate',
  'leggings',
  'boots',
];

export class InventoryManager {
  public hotbar: NullableSlot[] = Array(HOTBAR_SIZE).fill(null);
  public bag: NullableSlot[] = Array(BAG_SIZE).fill(null);
  public armor: NullableSlot[] = Array(ARMOR_SIZE).fill(null);
  public craftGrid: NullableSlot[] = Array(CRAFT_SIZE).fill(null);
  public cursor: NullableSlot = null;
  public selectedHotbarIndex = 0;

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.hotbar = Array(HOTBAR_SIZE).fill(null);
    this.bag = Array(BAG_SIZE).fill(null);
    this.armor = Array(ARMOR_SIZE).fill(null);
    this.craftGrid = Array(CRAFT_SIZE).fill(null);
    this.cursor = null;
    this.selectedHotbarIndex = 0;
    // Give the explorer a welcoming starter kit: 2 Camp Torches
    this.hotbar[0] = { itemId: 'torch', count: 2 };
  }

  public getHeldItem(): NullableSlot {
    return this.hotbar[this.selectedHotbarIndex];
  }

  public getArmorDefense(): number {
    let total = 0;
    for (const s of this.armor) {
      if (s) total += ITEM_DEFS[s.itemId]?.armorPoints ?? 0;
    }
    return total;
  }

  public addItem(itemId: ItemId, amount: number): number {
    let remaining = amount;
    const maxStack = ITEM_DEFS[itemId].maxStack;

    // 1. Merge into existing hotbar stacks
    for (let i = 0; i < HOTBAR_SIZE && remaining > 0; i++) {
      const slot = this.hotbar[i];
      if (slot && slot.itemId === itemId && slot.count < maxStack) {
        const take = Math.min(remaining, maxStack - slot.count);
        slot.count += take;
        remaining -= take;
      }
    }
    // 2. Merge into existing bag stacks
    for (let i = 0; i < BAG_SIZE && remaining > 0; i++) {
      const slot = this.bag[i];
      if (slot && slot.itemId === itemId && slot.count < maxStack) {
        const take = Math.min(remaining, maxStack - slot.count);
        slot.count += take;
        remaining -= take;
      }
    }
    // 3. Place into empty hotbar slots
    for (let i = 0; i < HOTBAR_SIZE && remaining > 0; i++) {
      if (!this.hotbar[i]) {
        const take = Math.min(remaining, maxStack);
        this.hotbar[i] = { itemId, count: take };
        remaining -= take;
      }
    }
    // 4. Place into empty bag slots
    for (let i = 0; i < BAG_SIZE && remaining > 0; i++) {
      if (!this.bag[i]) {
        const take = Math.min(remaining, maxStack);
        this.bag[i] = { itemId, count: take };
        remaining -= take;
      }
    }

    return amount - remaining;
  }

  public consumeHeldItem(amount = 1): boolean {
    const slot = this.hotbar[this.selectedHotbarIndex];
    if (!slot || slot.count < amount) return false;
    slot.count -= amount;
    if (slot.count <= 0) {
      this.hotbar[this.selectedHotbarIndex] = null;
    }
    return true;
  }

  public dropHeldItem(entireStack = false): { itemId: ItemId; count: number } | null {
    const slot = this.hotbar[this.selectedHotbarIndex];
    if (!slot || slot.count <= 0) return null;
    const count = entireStack ? slot.count : 1;
    const itemId = slot.itemId;
    slot.count -= count;
    if (slot.count <= 0) {
      this.hotbar[this.selectedHotbarIndex] = null;
    }
    return { itemId, count };
  }

  public getItemCount(itemId: ItemId): number {
    let total = 0;
    for (const s of this.hotbar) if (s && s.itemId === itemId) total += s.count;
    for (const s of this.bag) if (s && s.itemId === itemId) total += s.count;
    for (const s of this.armor) if (s && s.itemId === itemId) total += s.count;
    for (const s of this.craftGrid) if (s && s.itemId === itemId) total += s.count;
    if (this.cursor && this.cursor.itemId === itemId) total += this.cursor.count;
    return total;
  }

  public consumeItemById(itemId: ItemId, amount = 1): boolean {
    if (this.getItemCount(itemId) < amount) return false;
    let rem = amount;
    for (let i = 0; i < this.hotbar.length && rem > 0; i++) {
      const s = this.hotbar[i];
      if (s && s.itemId === itemId) {
        const take = Math.min(rem, s.count);
        s.count -= take;
        rem -= take;
        if (s.count <= 0) this.hotbar[i] = null;
      }
    }
    for (let i = 0; i < this.bag.length && rem > 0; i++) {
      const s = this.bag[i];
      if (s && s.itemId === itemId) {
        const take = Math.min(rem, s.count);
        s.count -= take;
        rem -= take;
        if (s.count <= 0) this.bag[i] = null;
      }
    }
    return rem === 0;
  }

  public matchRecipe(usingCraftingTable = true): CraftingRecipe | null {
    for (const recipe of CRAFTING_RECIPES) {
      if (recipe.requiresTable && !usingCraftingTable) continue;

      if (recipe.shapeless) {
        const needed = new Map<ItemId, number>();
        for (const req of recipe.pattern) {
          if (req) needed.set(req, (needed.get(req) ?? 0) + 1);
        }
        const present = new Map<ItemId, number>();
        let valid = true;
        for (const cell of this.craftGrid) {
          if (cell) {
            present.set(cell.itemId, (present.get(cell.itemId) ?? 0) + 1);
          }
        }
        if (needed.size !== present.size) continue;
        for (const [k, v] of needed.entries()) {
          if (present.get(k) !== v) {
            valid = false;
            break;
          }
        }
        if (valid) return recipe;
      } else if (recipe.pattern.length === 9) {
        if (this.matches3x3WithVariants(recipe.pattern)) return recipe;
      } else {
        // Match 2x2 pattern at any 2x2 sub-window inside the 3x3 crafting grid
        if (this.matchesShaped2x2In3x3(recipe.pattern)) return recipe;
        // If recipe only uses left column (indices 0 & 2), allow right column shift
        if (recipe.pattern[1] === null && recipe.pattern[3] === null) {
          const shifted: (ItemId | null)[] = [
            null,
            recipe.pattern[0],
            null,
            recipe.pattern[2],
          ];
          if (this.matchesShaped2x2In3x3(shifted)) return recipe;
        }
        // Also support classic 3x3 tool patterns on the Crafting Table
        if (usingCraftingTable && this.matchesClassic3x3Recipe(recipe.id)) return recipe;
      }
    }
    return null;
  }

  private matchesExact3x3(pattern: (ItemId | null)[]): boolean {
    for (let i = 0; i < CRAFT_SIZE; i++) {
      const cell = this.craftGrid[i];
      const req = pattern[i] ?? null;
      if (req === null) {
        if (cell !== null) return false;
      } else {
        if (!cell || cell.itemId !== req) return false;
      }
    }
    return true;
  }

  private matches3x3WithVariants(pattern: (ItemId | null)[]): boolean {
    if (this.matchesExact3x3(pattern)) return true;

    // Allow shifting a 3x2 recipe (bottom row empty) down by 1 row
    const bottomEmpty =
      pattern[6] === null && pattern[7] === null && pattern[8] === null;
    if (bottomEmpty) {
      const shiftedDown: (ItemId | null)[] = [
        null, null, null,
        pattern[0], pattern[1], pattern[2],
        pattern[3], pattern[4], pattern[5],
      ];
      if (this.matchesExact3x3(shiftedDown)) return true;
    }

    // Allow horizontally mirrored 3x3 recipes (e.g. Diamond Axe facing right or left)
    const mirrored: (ItemId | null)[] = [
      pattern[2], pattern[1], pattern[0],
      pattern[5], pattern[4], pattern[3],
      pattern[8], pattern[7], pattern[6],
    ];
    if (this.matchesExact3x3(mirrored)) return true;

    return false;
  }

  private matchesClassic3x3Recipe(recipeId: string): boolean {
    if (recipeId === 'wood_pickaxe' || recipeId === 'stone_pickaxe') {
      const head: ItemId = recipeId === 'wood_pickaxe' ? 'oak_planks' : 'cobblestone';
      return this.matchesExact3x3([
        head, head, head,
        null, 'stick', null,
        null, 'stick', null,
      ]);
    }
    if (recipeId === 'wood_axe' || recipeId === 'stone_axe') {
      const head: ItemId = recipeId === 'wood_axe' ? 'oak_planks' : 'cobblestone';
      return (
        this.matchesExact3x3([
          head, head, null,
          head, 'stick', null,
          null, 'stick', null,
        ]) ||
        this.matchesExact3x3([
          null, head, head,
          null, 'stick', head,
          null, 'stick', null,
        ])
      );
    }
    return false;
  }

  private matchesShaped2x2In3x3(pattern: (ItemId | null)[]): boolean {
    for (let ro = 0; ro <= 1; ro++) {
      for (let co = 0; co <= 1; co++) {
        let ok = true;
        for (let r = 0; r < 3 && ok; r++) {
          for (let c = 0; c < 3; c++) {
            const cell = this.craftGrid[r * 3 + c];
            const inWindow = r >= ro && r < ro + 2 && c >= co && c < co + 2;
            const req = inWindow ? pattern[(r - ro) * 2 + (c - co)] : null;
            if (req === null) {
              if (cell !== null) {
                ok = false;
                break;
              }
            } else if (!cell || cell.itemId !== req) {
              ok = false;
              break;
            }
          }
        }
        if (ok) return true;
      }
    }
    return false;
  }

  public craftOutputPreview(usingCraftingTable = true): NullableSlot {
    const match = this.matchRecipe(usingCraftingTable);
    return match ? { ...match.output } : null;
  }

  public takeCraftOutput(usingCraftingTable = true): CraftingRecipe | null {
    const match = this.matchRecipe(usingCraftingTable);
    if (!match) return null;

    const maxStack = ITEM_DEFS[match.output.itemId].maxStack;
    if (this.cursor) {
      if (this.cursor.itemId !== match.output.itemId) return null;
      if (this.cursor.count + match.output.count > maxStack) return null;
      this.cursor.count += match.output.count;
    } else {
      this.cursor = { ...match.output };
    }

    for (let i = 0; i < CRAFT_SIZE; i++) {
      const cell = this.craftGrid[i];
      if (cell) {
        cell.count -= 1;
        if (cell.count <= 0) this.craftGrid[i] = null;
      }
    }
    return match;
  }

  public canQuickCraft(
    recipe: CraftingRecipe,
    usingCraftingTable = false
  ): boolean {
    if (recipe.requiresTable && !usingCraftingTable) return false;
    const needed = new Map<ItemId, number>();
    for (const req of recipe.pattern) {
      if (req) needed.set(req, (needed.get(req) ?? 0) + 1);
    }
    for (const [itemId, qty] of needed.entries()) {
      let have = 0;
      for (const s of this.hotbar) if (s && s.itemId === itemId) have += s.count;
      for (const s of this.bag) if (s && s.itemId === itemId) have += s.count;
      if (have < qty) return false;
    }
    return true;
  }

  public quickCraft(
    recipe: CraftingRecipe,
    usingCraftingTable = false
  ): boolean {
    if (!this.canQuickCraft(recipe, usingCraftingTable)) return false;

    const needed = new Map<ItemId, number>();
    for (const req of recipe.pattern) {
      if (req) needed.set(req, (needed.get(req) ?? 0) + 1);
    }

    // Consume from bag first, then hotbar
    for (const [itemId, qty] of needed.entries()) {
      let rem = qty;
      for (let i = 0; i < BAG_SIZE && rem > 0; i++) {
        const s = this.bag[i];
        if (s && s.itemId === itemId) {
          const take = Math.min(rem, s.count);
          s.count -= take;
          rem -= take;
          if (s.count <= 0) this.bag[i] = null;
        }
      }
      for (let i = 0; i < HOTBAR_SIZE && rem > 0; i++) {
        const s = this.hotbar[i];
        if (s && s.itemId === itemId) {
          const take = Math.min(rem, s.count);
          s.count -= take;
          rem -= take;
          if (s.count <= 0) this.hotbar[i] = null;
        }
      }
    }

    this.addItem(recipe.output.itemId, recipe.output.count);
    return true;
  }

  public clickSlot(
    zone: 'hotbar' | 'bag' | 'craft' | 'armor' | 'chest',
    index: number,
    rightClick: boolean,
    chestSlots?: NullableSlot[]
  ): void {
    const arr =
      zone === 'hotbar'
        ? this.hotbar
        : zone === 'bag'
          ? this.bag
          : zone === 'armor'
            ? this.armor
            : zone === 'chest'
              ? chestSlots
              : this.craftGrid;
    if (!arr || index < 0 || index >= arr.length) return;

    const expectedArmorSlot =
      zone === 'armor' ? ARMOR_SLOT_ORDER[index] : undefined;

    if (expectedArmorSlot && this.cursor) {
      const def = ITEM_DEFS[this.cursor.itemId];
      if (def.armorSlot !== expectedArmorSlot) {
        return;
      }
    }

    const current = arr[index];

    if (!rightClick) {
      if (!this.cursor && current) {
        this.cursor = { ...current };
        arr[index] = null;
      } else if (this.cursor && !current) {
        if (expectedArmorSlot) {
          arr[index] = { itemId: this.cursor.itemId, count: 1 };
          this.cursor.count -= 1;
          if (this.cursor.count <= 0) this.cursor = null;
        } else {
          arr[index] = { ...this.cursor };
          this.cursor = null;
        }
      } else if (this.cursor && current) {
        if (this.cursor.itemId === current.itemId) {
          const maxStack = ITEM_DEFS[current.itemId].maxStack;
          const room = maxStack - current.count;
          if (room > 0) {
            const transfer = Math.min(room, this.cursor.count);
            current.count += transfer;
            this.cursor.count -= transfer;
            if (this.cursor.count <= 0) this.cursor = null;
          }
        } else {
          arr[index] = { ...this.cursor };
          this.cursor = { ...current };
        }
      }
    } else {
      // Right click: pick up half or drop 1
      if (!this.cursor && current) {
        const half = Math.ceil(current.count / 2);
        this.cursor = { itemId: current.itemId, count: half };
        current.count -= half;
        if (current.count <= 0) arr[index] = null;
      } else if (this.cursor && !current) {
        arr[index] = { itemId: this.cursor.itemId, count: 1 };
        this.cursor.count -= 1;
        if (this.cursor.count <= 0) this.cursor = null;
      } else if (
        this.cursor &&
        current &&
        this.cursor.itemId === current.itemId
      ) {
        const maxStack = ITEM_DEFS[current.itemId].maxStack;
        if (current.count < maxStack) {
          current.count += 1;
          this.cursor.count -= 1;
          if (this.cursor.count <= 0) this.cursor = null;
        }
      }
    }
  }

  public transferAllFromChest(chestSlots: NullableSlot[]): number {
    let moved = 0;
    for (let i = 0; i < chestSlots.length; i++) {
      const slot = chestSlots[i];
      if (!slot) continue;
      const added = this.addItem(slot.itemId, slot.count);
      if (added > 0) {
        moved += added;
        slot.count -= added;
        if (slot.count <= 0) chestSlots[i] = null;
      }
    }
    return moved;
  }

  public returnCraftingAndCursorToBag(): void {
    if (this.cursor) {
      const added = this.addItem(this.cursor.itemId, this.cursor.count);
      if (added >= this.cursor.count) {
        this.cursor = null;
      } else {
        this.cursor.count -= added;
      }
    }
    for (let i = 0; i < CRAFT_SIZE; i++) {
      const cell = this.craftGrid[i];
      if (cell) {
        const added = this.addItem(cell.itemId, cell.count);
        if (added >= cell.count) {
          this.craftGrid[i] = null;
        } else {
          cell.count -= added;
        }
      }
    }
  }

  public cloneState(usingCraftingTable = true) {
    return {
      hotbar: this.hotbar.map((s) => (s ? { ...s } : null)),
      bag: this.bag.map((s) => (s ? { ...s } : null)),
      armor: this.armor.map((s) => (s ? { ...s } : null)),
      armorDefense: this.getArmorDefense(),
      craftGrid: this.craftGrid.map((s) => (s ? { ...s } : null)),
      craftOutput: this.craftOutputPreview(usingCraftingTable),
      cursorSlot: this.cursor ? { ...this.cursor } : null,
      selectedHotbarIndex: this.selectedHotbarIndex,
    };
  }
}
