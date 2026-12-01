// sort-ips.js — sort the IPs in ips.txt and save them to ips-sorted.txt
//
// Run:  node sort-ips.js
//
// THE PLAN
//   Step 1. Read ips.txt piece by piece (one line at a time).
//           Put each IP into a small file chosen by its FIRST part:
//             "5.20.1.1"   goes to buckets/5.txt
//             "192.168.1.1" goes to buckets/192.txt
//           That makes 256 files (0.txt ... 255.txt).
//
//   Step 2. Every IP in 5.txt is smaller than every IP in 6.txt.
//           So we sort each small file on its own, from 0.txt to 255.txt,
//           and add the result to ips-sorted.txt. Then the whole file is sorted.
//
//           Each small file is only about 1/256 of the data
//           (about 4,000 IPs for 1,000,000), so it easily fits in RAM.
//
// HOW WE COMPARE IPs
//   We turn each IP into a number: pad every part to 3 digits, remove the dots.
//     "192.168.1.1" -> "192.168.001.001" -> 192168001001
//   Bigger number = bigger IP, so we can sort numbers instead of text.

const fs = require('fs');
const readline = require('readline');

const INPUT = 'ips.txt';
const OUTPUT = 'ips-sorted.txt';
const FOLDER = 'buckets';


// "192.168.1.1" -> 192168001001
function ipToNumber(ip) {
  const parts = ip.split('.');                         // ["192", "168", "1", "1"]
  const padded = parts.map(p => p.padStart(3, '0'));   // ["192", "168", "001", "001"]
  return Number(padded.join(''));                      // 192168001001
}

// 192168001001 -> "192.168.1.1"
function numberToIp(n) {
  const s = String(n).padStart(12, '0');               // "192168001001" (12 digits)
  const parts = [s.slice(0, 3), s.slice(3, 6), s.slice(6, 9), s.slice(9, 12)];
  return parts.map(Number).join('.');                  // Number("001") = 1 removes the zeros
}

// The file for bucket b, e.g. bucketFile(5) = "buckets/5.txt"
function bucketFile(b) {
  return FOLDER + '/' + b + '.txt';
}


async function main() {

  // ---------------------------------------------------------------
  // STEP 1: split ips.txt into 256 small files by the first part
  // ---------------------------------------------------------------

  fs.mkdirSync(FOLDER, { recursive: true });
  for (let b = 0; b < 256; b++) {
    fs.writeFileSync(bucketFile(b), '');   // start with 256 empty files
  }

  // Writing to a file for every single line is slow, so each bucket
  // collects up to 1,000 IPs in memory first, then writes them together.
  const waiting = [];
  for (let b = 0; b < 256; b++) waiting.push([]);

  // readline gives us ips.txt one line at a time (piece by piece),
  // so the whole file is never loaded into RAM.
  const lines = readline.createInterface({ input: fs.createReadStream(INPUT) });

  let total = 0;
  for await (const line of lines) {
    const ip = line.trim();
    if (ip === '') continue;                   // skip empty lines

    const first = Number(ip.split('.')[0]);    // "192.168.1.1" -> 192
    waiting[first].push(ip);
    total++;

    if (waiting[first].length === 1000) {      // bucket's waiting list is full
      fs.appendFileSync(bucketFile(first), waiting[first].join('\n') + '\n');
      waiting[first] = [];
    }
  }

  // Write what is still waiting in each bucket.
  for (let b = 0; b < 256; b++) {
    if (waiting[b].length > 0) {
      fs.appendFileSync(bucketFile(b), waiting[b].join('\n') + '\n');
    }
  }
  console.log('Step 1 done: ' + total + ' IPs split into 256 files');


  // ---------------------------------------------------------------
  // STEP 2: sort each small file and add it to ips-sorted.txt
  // ---------------------------------------------------------------

  fs.writeFileSync(OUTPUT, '');   // start with an empty output file

  for (let b = 0; b < 256; b++) {
    // This file is small, so we can read all of it at once.
    const text = fs.readFileSync(bucketFile(b), 'utf8');
    const ips = text.split('\n').filter(line => line !== '');

    if (ips.length > 0) {
      const numbers = ips.map(ipToNumber);     // "1.2.3.4" -> 1002003004
      numbers.sort((a, z) => a - z);           // sort smallest to biggest
      const sorted = numbers.map(numberToIp);  // back to "1.2.3.4"
      fs.appendFileSync(OUTPUT, sorted.join('\n') + '\n');
    }

    fs.unlinkSync(bucketFile(b));              // small file not needed any more
  }

  fs.rmdirSync(FOLDER);                        // remove the empty folder
  console.log('Step 2 done: sorted IPs saved to ' + OUTPUT);

  const ramMB = Math.round(process.memoryUsage().rss / 1024 / 1024);
  console.log('RAM used at the end: about ' + ramMB + ' MB');
}

main();
