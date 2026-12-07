/** Seeded mulberry32 PRNG, helpers, and original flavour lists. */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngRange(rng, min, max) {
  return min + (max - min) * rng();
}

export function rngInt(rng, min, max) {
  return Math.floor(rngRange(rng, min, max + 1));
}

export function rngPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function rngChance(rng, p) {
  return rng() < p;
}

export function rngShuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

export const NAME_STEMS = [
  "Aurel",
  "Brin",
  "Calyx",
  "Dene",
  "Ember",
  "Fael",
  "Gossamer",
  "Helion",
  "Iskar",
  "Jasp",
  "Kael",
  "Lumen",
  "Marrow",
  "Nere",
  "Orin",
  "Pell",
  "Quill",
  "Ravel",
  "Sable",
  "Tess",
  "Umbra",
  "Vesper",
  "Wisp",
  "Yarrow",
  "Zeph",
  "Hollow",
  "Prism",
  "Cinder",
  "Dusk",
  "Frost",
  "Glimmer",
  "Harb",
  "Iori",
  "Loam",
  "Nox",
  "Opal",
  "Pith",
  "Rook",
  "Solace",
  "Thorn",
  "Veil",
  "Wold",
  "Xant",
  "Ylva",
  "Zaffre",
  "Ashen",
  "Boreal",
  "Cobalt",
  "Drift",
  "Etch",
];

export const NAME_TAILS = [
  "ara",
  "ion",
  "eth",
  "os",
  "une",
  "ix",
  "ora",
  "eon",
  "holm",
  "mere",
  "gate",
  "fall",
  "well",
  "reach",
  "shade",
  "spire",
  "cove",
  "rift",
  "vale",
  "march",
  "holt",
  "wick",
  "barrow",
  "fen",
  "crest",
  "shoal",
  "mire",
  "ridge",
  "haven",
  "watch",
];

export const NAME_SECONDS = [
  "Reach",
  "Shroud",
  "Basin",
  "Cairn",
  "Expanse",
  "Hollow",
  "Marches",
  "Anvil",
  "Choir",
  "Fold",
  "Wake",
  "Thicket",
  "Mirror",
  "Lanterns",
  "Quarry",
];

export const ATMOSPHERES = [
  "thin nitrogen veil",
  "dense carbon dioxide",
  "methane haze",
  "breathable mix",
  "trace argon",
  "sulfuric overcast",
  "ionized shimmer",
  "water-vapour banks",
  "ammonia fog",
  "vacuum-thin",
  "chlorine bite",
  "helium-rich",
  "perpetual storm deck",
  "night-side frost air",
  "spore-laden",
  "crystal-dust wind",
  "brine mist",
  "silent vacuum skin",
  "violet aurora sheet",
  "soot-choked",
  "dry ozone bite",
  "long-wave infrared haze",
  "pink hydrogen blush",
  "static-charged grit",
];

export const FINDS = {
  rocky: [
    " basalt terraces cut by dry riverbeds",
    " a field of stacked cairns no wind could raise",
    " iron-glass pebbles that tick toward the ship",
    " a canyon wall scored with radial tool marks",
    " a silent quarry of hexagonal stone",
  ],
  desert: [
    " dune glass fused into long singing ridges",
    " a buried antenna farm still warm at noon",
    " salt pans that flash survey lasers back",
    " wind-carved arches hiding a dry harbour",
    " ochre dust that holds bootprints for hours",
  ],
  ocean: [
    " bioluminescent tides in slow figure-eights",
    " a raft-forest of buoyant kelp towers",
    " warm upwellings that spell a grid from orbit",
    " an atoll ring of pale, hollow stones",
    " midnight shoals that glow when scanned",
  ],
  ice: [
    " lattice caves under the south ice",
    " ice shelves ringing like struck glass",
    " a buried heat pulse on a 19-second loop",
    " frost spires grown around a dark seed",
    " meltwater lenses full of slow silver motes",
  ],
  volcanic: [
    " a chain of calderas breathing in unison",
    " obsidian fans still flexing as they cool",
    " lava tubes mapped as a lantern-bright web",
    " sulfur terraces stacked like choir stalls",
    " a night-side river of slow glass",
  ],
  garden: [
    " canopy strata in four distinct greens",
    " pollinator storms that follow the terminator",
    " a meadow of seed-kites tethered to rock",
    " root-bridges spanning a misted rift",
    " orchards of wind-tuned hollow trunks",
  ],
  fungal: [
    " fungal forests in the dark hemisphere",
    " spore clocks that burst on a shared beat",
    " a mycelial mat conducting faint current",
    " cap-cities stacked over warm vents",
    " violet gills that drink starlight",
  ],
  crystal: [
    " crystal fields that ring like glass",
    " a geode canyon throwing hard echoes",
    " prism faults splitting the survey beam",
    " walking twins of slow-growing quartz",
    " a plate of clear stone holding a frozen eddy",
    " a choir of needles that answer the lantern",
  ],
  storm: [
    " a standing eye that has not moved in years",
    " lightning roots that write in the cloud deck",
    " hail of hollow iron beads",
    " a pressure wall you can lean a ship against",
    " stacked cyclones sharing one warm core",
  ],
  relic: [
    " ancient ruins along the equator",
    " a hollow mountain with a lantern-bright core",
    " collapsed galleries of unreadable script",
    " a silent plaza aimed at a dead star",
    " survey cairns older than the sector chart",
    " night-side windows that still keep a watch",
    " a buried orrery ticking in stone",
  ],
  glass: [
    " a sea of fused silica still cooling at dusk",
    " mirror tides that copy the starfield late",
    " glassbergs calving with a low chord",
    " a transparent shelf over a dark trench",
    " wind-etched panes stacked like pages",
  ],
  ash: [
    " ash dunes hiding a warm basalt road",
    " a grey forest of heat-killed spires",
    " cinder cones in a perfect nine-point ring",
    " a basin of powder that swallows radio",
    " last light pooling in black glass bowls",
  ],
};

export const GENERIC_FINDS = [
  " a magnetic anomaly that bends radio",
  " abandoned survey cairns",
  " a collapsed orbital ring, now a debris rainbow",
  " warm vents under a quiet crust",
  " petrified forests of silica",
  " a radio ghost repeating a three-note call",
];

export const SIGNALS = [
  "Steady thermal bloom on the night side.",
  "Broadband hiss peaks every 41 seconds.",
  "Optical return is cleaner than the starfield.",
  "Compass needle leans toward the pole.",
  "Mass reading sits a fraction heavy.",
  "A faint lantern-code on the old survey band.",
  "No biosign, but the dust is sorted.",
  "Echo delay implies a hollow under the crust.",
];

export const CLASS_NOTES = {
  rocky: "Craters layer older impacts; the crust is tired and honest.",
  desert: "Day-side glare hides the interesting work in the long shadows.",
  ocean: "Most of the mass is weather wearing a thin stone mask.",
  ice: "Albedo is a liar — the heat is under the white.",
  volcanic: "The world is still arguing with itself.",
  garden: "Chlorophyll shows as a survey-green even from the ring.",
  fungal: "Nothing here waits for sunlight to begin.",
  crystal: "Returns come back sharper than they left.",
  storm: "Do not trust a clear lane; it is a pause, not a path.",
  relic: "Someone charted this place before the Driftline existed.",
  glass: "Every reflection is a second, slightly wrong sector.",
  ash: "The last fire wrote its name across the whole disc.",
};

export function makePlanetName(rng) {
  const stem = rngPick(rng, NAME_STEMS);
  const style = rngInt(rng, 0, 3);
  if (style === 0) return stem + rngPick(rng, NAME_TAILS);
  if (style === 1) return `${stem} ${rngInt(rng, 2, 9)}`;
  if (style === 2) return `${stem} ${rngPick(rng, NAME_SECONDS)}`;
  return `${stem}${rngPick(rng, NAME_TAILS)} ${rngInt(rng, 1, 4)}`;
}
