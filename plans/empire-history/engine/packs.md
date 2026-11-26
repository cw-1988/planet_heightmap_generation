# Data packs

Part of the [empire history design](../README.md).

## Data packs: the code knows only general ideas

A pack is one folder that describes a whole setting:

```
v2/data/packs/earth-castle/
  pack.tsv      name, eras, which climate fields it reads, which pack it extends
  goods.tsv     the ~30 tradeable goods and their properties
  sources.tsv   flavour names and where they appear (conditions), rarity, quality range, wild range
  recipes.tsv   refined goods: output, inputs, needs (fuel / mill / town), skill
  edges.tsv     military advantages: comes from, strong on, weak against
  techs.tsv     the tech tree
  titles.tsv    title ladders per culture flavour
  cultures.tsv  culture flavours: way of life, structure, name style
  traits.tsv    holders' traits and which rolls each one weights
```

- **An alien planet** = a new pack, same code.
- **A later era** = a pack that *extends* `earth-castle` (adds gunpowder, new recipes, new techs) without editing it.
- Loaded with one `fetch` in the States worker (ES modules already need a local server, so no new friction, no build
  step).
- **One checker for the whole pack (decided 2026-11-26):** `node v2/tools/check-pack.mjs [pack]`, silent when the pack
  is clean, like `check-style`. Run it after any edit to a pack and before a run.
  - Each file: missing columns; condition and effect codes outside the code's two vocabularies.
  - Across files: every good, tech, structure, title rank, trait and culture flavour a row names exists; an extending
    pack only adds to its parent; a feature's or module's needs are met (`war.sack` needs sieges by assault).
  - The tech tree: needs and unlocks that name no tech, edges no tech grants, stats nothing modifies
    ([coverage](../tech/coverage.md)).
  - Not chosen: one checker per file (typos across files slip through), or checking only at load (the typo shows after a
    build).
- Caveat: editing a pack changes what an old seed builds. Fine for the fork; a pack version could pin it later.

**The rule: data in the files, logic in the code.** A TSV can't hold rules, so the code fixes two small vocabularies and
the files only use them.

### Conditions (where something appears, who can discover or use it)

Temperature, rain, dry-season length, height, slope, coast, river flow, rock type, deposit, way of life, owns good X,
knows tech Y. Prefer the **raw climate fields** over Köppen codes so packs work on alien worlds; Köppen can stay as a
shorthand.

### Effects (what a good or tech does)

`unlock_good`, `unlock_recipe`, `unlock_way_of_life`, `unlock_structure`, `unlock_title_tier`, `grant_edge`,
`counter_edge` and `modify <stat> <amount> [where]`. The full list, with the stats a tech can modify, is in the [tech
tree](../tech/README.md).

A new effect type is a code change; new goods, techs, cultures or eras never are.
