// Creature art metadata (pure data, so Node tests can import it).
// w/h = trimmed PNG size in px (1px headroom row for the walk bob); scale = on-screen scale;
// faceLeft = the source art faces left, so it is flipped the opposite way.
export const ART = {
  "human": {
    "w": 19,
    "h": 22,
    "scale": 0.667,
    "faceLeft": false
  },
  "elf": {
    "w": 20,
    "h": 23,
    "scale": 0.682,
    "faceLeft": false
  },
  "dwarf": {
    "w": 20,
    "h": 19,
    "scale": 0.667,
    "faceLeft": false
  },
  "orc": {
    "w": 20,
    "h": 18,
    "scale": 0.824,
    "faceLeft": false
  },
  "sheep": {
    "w": 18,
    "h": 15,
    "scale": 0.643,
    "faceLeft": false
  },
  "chicken": {
    "w": 13,
    "h": 18,
    "scale": 0.471,
    "faceLeft": false
  },
  "rabbit": {
    "w": 17,
    "h": 18,
    "scale": 0.412,
    "faceLeft": false
  },
  "fox": {
    "w": 17,
    "h": 19,
    "scale": 0.5,
    "faceLeft": false
  },
  "wolf": {
    "w": 16,
    "h": 13,
    "scale": 0.833,
    "faceLeft": false
  },
  "bear": {
    "w": 17,
    "h": 16,
    "scale": 0.933,
    "faceLeft": true
  },
  "unicorn": {
    "w": 21,
    "h": 24,
    "scale": 0.609,
    "faceLeft": false
  },
  "dragon": {
    "w": 21,
    "h": 21,
    "scale": 1.3,
    "faceLeft": false
  }
};
