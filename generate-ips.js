// generate-ips.js — write 1,000,000 random IPs to ips.txt (not in order)
//
// Run:  node generate-ips.js

const fs = require('fs');

const COUNT = 1000000;      // how many IPs to make
const FILE = 'ips.txt';     // where to save them

// A random whole number from 0 to 255 (one part of an IP).
function randomPart() {
  return Math.floor(Math.random() * 256);
}

// Start with an empty file.
fs.writeFileSync(FILE, '');

// We don't keep all 1,000,000 IPs in memory.
// We collect 10,000 at a time, add them to the file, then start again.
let piece = [];

for (let i = 0; i < COUNT; i++) {
  // Build one IP like "192.168.1.1"
  const ip = randomPart() + '.' + randomPart() + '.' + randomPart() + '.' + randomPart();
  piece.push(ip);

  // Piece is full -> add it to the end of the file, empty the piece.
  if (piece.length === 10000) {
    fs.appendFileSync(FILE, piece.join('\n') + '\n');
    piece = [];
  }
}

// Add whatever is left (if COUNT isn't a multiple of 10,000).
if (piece.length > 0) {
  fs.appendFileSync(FILE, piece.join('\n') + '\n');
}

console.log('Done: ' + COUNT + ' random IPs written to ' + FILE);
