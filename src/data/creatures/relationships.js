export const RELATIONSHIP_TYPES = ['friendly', 'neutral', 'territorial', 'predator', 'prey'];

// Relations are directional. Unlisted pairs are neutral, not hostile.
export const RELATIONSHIPS = {
  wolf: {
    human: 'predator', elf: 'predator', dwarf: 'predator', orc: 'predator', sheep: 'predator'
  },
  dragon: {
    human: 'predator', elf: 'predator', dwarf: 'predator', orc: 'predator',
    sheep: 'predator', wolf: 'predator', unicorn: 'predator'
  }
};

export function relationshipBetween(first, second) {
  const direct = RELATIONSHIPS[first]?.[second];
  if (direct) return direct;
  const inverse = RELATIONSHIPS[second]?.[first];
  if (inverse === 'predator') return 'prey';
  if (inverse === 'prey') return 'predator';
  return 'neutral';
}

export const isPredatorOf = (predator, prey) => relationshipBetween(predator, prey) === 'predator';
