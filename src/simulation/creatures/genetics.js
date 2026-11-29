export const MUTATION_TRAITS = ['swift', 'tough', 'frail', 'glutton', 'wise', 'brave', 'resilient', 'venomous', 'fireproof'];

export function inheritTraits(first, second, species, random = Math.random) {
  const traits = new Set();
  for (const trait of first.traits || []) if (random() < .65) traits.add(trait);
  for (const trait of second.traits || []) if (random() < .65) traits.add(trait);

  let mutation = null;
  if (random() < (species.mutationRate ?? .025)) {
    mutation = MUTATION_TRAITS[Math.floor(random() * MUTATION_TRAITS.length)];
    traits.add(mutation);
  }
  return { traits: [...traits], mutation };
}
