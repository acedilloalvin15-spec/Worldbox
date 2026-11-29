export const SKILL_TREES = {
  survivor: [
    { id: 'resilient', name: 'Resilient', experience: 8, defense: 1 },
    { id: 'forager', name: 'Forager', experience: 20, foodEfficiency: 1.2 },
    { id: 'hardened', name: 'Hardened', experience: 45, defense: 2 }
  ],
  predator: [
    { id: 'keen_senses', name: 'Keen Senses', experience: 8, huntRange: 2 },
    { id: 'pack_hunter', name: 'Pack Hunter', experience: 22, packAttack: 3 },
    { id: 'ferocity', name: 'Ferocity', experience: 48, attack: 4 }
  ],
  guardian: [
    { id: 'regeneration', name: 'Regeneration', experience: 12, regeneration: .08 },
    { id: 'bulwark', name: 'Bulwark', experience: 28, defense: 3 },
    { id: 'ancient_power', name: 'Ancient Power', experience: 60, attack: 5, defense: 2 }
  ]
};
