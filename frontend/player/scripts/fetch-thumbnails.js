#!/usr/bin/env node
// Run once on VPS: node scripts/fetch-thumbnails.js
// Downloads game thumbnails into public/games/<provider>/<game>.jpg

const https = require('https')
const http = require('http')
const fs = require('fs')
const path = require('path')

const OUT_DIR = path.join(__dirname, '../public/games')

const THUMBNAILS = {
  // Novomatic
  'novomatic/bookofra':        'https://slotcatalog.com/userfiles/image/games/Novomatic/Book-of-Ra.jpg',
  'novomatic/sizzlinghot':     'https://slotcatalog.com/userfiles/image/games/Novomatic/Sizzling-Hot.jpg',
  'novomatic/alwayshot':       'https://slotcatalog.com/userfiles/image/games/Novomatic/Always-Hot.jpg',
  'novomatic/dolphinspearl':   'https://slotcatalog.com/userfiles/image/games/Novomatic/Dolphin-s-Pearl.jpg',
  'novomatic/ultrahot':        'https://slotcatalog.com/userfiles/image/games/Novomatic/Ultra-Hot.jpg',
  'novomatic/powerstars':      'https://slotcatalog.com/userfiles/image/games/Novomatic/Power-Stars.jpg',
  'novomatic/columbus':        'https://slotcatalog.com/userfiles/image/games/Novomatic/Columbus.jpg',
  'novomatic/fairyqueen':      'https://slotcatalog.com/userfiles/image/games/Novomatic/Fairy-Queen.jpg',
  'novomatic/roaringforties':  'https://slotcatalog.com/userfiles/image/games/Novomatic/Roaring-Forties.jpg',
  'novomatic/beetlemania':     'https://slotcatalog.com/userfiles/image/games/Novomatic/Beetle-Mania.jpg',
  'novomatic/chicago':         'https://slotcatalog.com/userfiles/image/games/Novomatic/Chicago.jpg',
  'novomatic/katana':          'https://slotcatalog.com/userfiles/image/games/Novomatic/Katana.jpg',
  'novomatic/flamedancer':     'https://slotcatalog.com/userfiles/image/games/Novomatic/Flame-Dancer.jpg',
  'novomatic/africansimba':    'https://slotcatalog.com/userfiles/image/games/Novomatic/African-Simba.jpg',
  'novomatic/dynastyofra':     'https://slotcatalog.com/userfiles/image/games/Novomatic/Dynasty-of-Ra.jpg',
  'novomatic/jewels':          'https://slotcatalog.com/userfiles/image/games/Novomatic/Jewels.jpg',
  'novomatic/megajoker':       'https://slotcatalog.com/userfiles/image/games/Novomatic/Mega-Joker.jpg',
  'novomatic/plentyontwenty':  'https://slotcatalog.com/userfiles/image/games/Novomatic/Plenty-on-Twenty.jpg',
  'novomatic/wildhorses':      'https://slotcatalog.com/userfiles/image/games/Novomatic/Wild-Horses.jpg',
  'novomatic/bookofra':        'https://slotcatalog.com/userfiles/image/games/Novomatic/Book-of-Ra.jpg',

  // NetEnt
  'netent/gonzosquest':        'https://slotcatalog.com/userfiles/image/games/NetEnt/Gonzo-s-Quest.jpg',
  'netent/arabiannights':      'https://slotcatalog.com/userfiles/image/games/NetEnt/Arabian-Nights.jpg',
  'netent/flowers':            'https://slotcatalog.com/userfiles/image/games/NetEnt/Flowers.jpg',
  'netent/fruitshop':          'https://slotcatalog.com/userfiles/image/games/NetEnt/Fruit-Shop.jpg',
  'netent/piggyriches':        'https://slotcatalog.com/userfiles/image/games/NetEnt/Piggy-Riches.jpg',
  'netent/trolls':             'https://slotcatalog.com/userfiles/image/games/NetEnt/Trolls.jpg',
  'netent/diamonddogs':        'https://slotcatalog.com/userfiles/image/games/NetEnt/Diamond-Dogs.jpg',
  'netent/simsalabim':         'https://slotcatalog.com/userfiles/image/games/NetEnt/Simsalabim.jpg',
  'netent/spellcast':          'https://slotcatalog.com/userfiles/image/games/NetEnt/Spellcast.jpg',
  'netent/tikiwonders':        'https://slotcatalog.com/userfiles/image/games/NetEnt/Tiki-Wonders.jpg',
  'netent/groovysixties':      'https://slotcatalog.com/userfiles/image/games/NetEnt/Groovy-Sixties.jpg',
  'netent/reelsteal':          'https://slotcatalog.com/userfiles/image/games/NetEnt/Reel-Steal.jpg',
  'netent/thrillspin':         'https://slotcatalog.com/userfiles/image/games/NetEnt/Thrill-Spin.jpg',

  // IGT
  'igt/cleopatra':             'https://slotcatalog.com/userfiles/image/games/IGT/Cleopatra.jpg',
  'igt/wolfrun':               'https://slotcatalog.com/userfiles/image/games/IGT/Wolf-Run.jpg',
  'igt/doublediamond':         'https://slotcatalog.com/userfiles/image/games/IGT/Double-Diamond.jpg',
  'igt/triplediamond':         'https://slotcatalog.com/userfiles/image/games/IGT/Triple-Diamond.jpg',
  'igt/richgirl':              'https://slotcatalog.com/userfiles/image/games/IGT/Rich-Girl.jpg',

  // Playtech
  'playtech/greatblue':        'https://slotcatalog.com/userfiles/image/games/Playtech/Great-Blue.jpg',
  'playtech/deserttreasure':   'https://slotcatalog.com/userfiles/image/games/Playtech/Desert-Treasure.jpg',
  'playtech/captainstreasure': 'https://slotcatalog.com/userfiles/image/games/Playtech/Captain-s-Treasure.jpg',
  'playtech/dolphinreef':      'https://slotcatalog.com/userfiles/image/games/Playtech/Dolphin-Reef.jpg',
  'playtech/panthermoon':      'https://slotcatalog.com/userfiles/image/games/Playtech/Panther-Moon.jpg',
  'playtech/goldentour':       'https://slotcatalog.com/userfiles/image/games/Playtech/Golden-Tour.jpg',

  // Play'n GO
  'playngo/firejoker':         'https://slotcatalog.com/userfiles/image/games/Play-n-GO/Fire-Joker.jpg',
  'playngo/fortuneteller':     'https://slotcatalog.com/userfiles/image/games/Play-n-GO/Fortune-Teller.jpg',
  'playngo/copsnrobbers':      'https://slotcatalog.com/userfiles/image/games/Play-n-GO/Cops-n-Robbers.jpg',

  // CT Interactive
  'ctinteractive/burningbrilliants':  'https://slotcatalog.com/userfiles/image/games/CT-Interactive/Burning-Brilliants.jpg',
  'ctinteractive/40megaslot':         'https://slotcatalog.com/userfiles/image/games/CT-Interactive/40-Mega-Slot.jpg',
  'ctinteractive/fruitfeast':         'https://slotcatalog.com/userfiles/image/games/CT-Interactive/Fruit-Feast.jpg',
  'ctinteractive/magicjewels':        'https://slotcatalog.com/userfiles/image/games/CT-Interactive/Magic-Jewels.jpg',
  'ctinteractive/halloweenhot':       'https://slotcatalog.com/userfiles/image/games/CT-Interactive/Halloween-Hot.jpg',
  'ctinteractive/purplehot2':         'https://slotcatalog.com/userfiles/image/games/CT-Interactive/Purple-Hot-2.jpg',
  'ctinteractive/50shiningjewels':    'https://slotcatalog.com/userfiles/image/games/CT-Interactive/50-Shining-Jewels.jpg',
  'ctinteractive/30treasures':        'https://slotcatalog.com/userfiles/image/games/CT-Interactive/30-Treasures.jpg',
  'ctinteractive/40fruitatawins':     'https://slotcatalog.com/userfiles/image/games/CT-Interactive/40-Fruita-Wins.jpg',

  // Aristocrat
  'aristocrat/indiandreaming':  'https://slotcatalog.com/userfiles/image/games/Aristocrat/Indian-Dreaming.jpg',
  'aristocrat/redroo':          'https://slotcatalog.com/userfiles/image/games/Aristocrat/Red-Baron.jpg',

  // Betsoft
  'betsoft/2millionbc':         'https://slotcatalog.com/userfiles/image/games/BetSoft/2-Million-B.C..jpg',
  'betsoft/atthemovies':        'https://slotcatalog.com/userfiles/image/games/BetSoft/At-The-Movies.jpg',

  // Megajack
  'megajack/aztecgold':         'https://slotcatalog.com/userfiles/image/games/Megajack/Aztec-Gold.jpg',
  'megajack/slotopol':          'https://slotcatalog.com/userfiles/image/games/Megajack/Slotopol.jpg',
}

function download(url, dest) {
  return new Promise((resolve) => {
    const dir = path.dirname(dest)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    const file = fs.createWriteStream(dest)
    const client = url.startsWith('https') ? https : http
    const req = client.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        file.close()
        try { fs.unlinkSync(dest) } catch {}
        download(res.headers.location, dest).then(resolve)
        return
      }
      if (res.statusCode !== 200) {
        file.close()
        try { fs.unlinkSync(dest) } catch {}
        console.log(`✗ ${alias} (HTTP ${res.statusCode})`)
        resolve(false)
        return
      }
      res.pipe(file)
      file.on('finish', () => { file.close(); resolve(true) })
    })
    req.on('error', () => { file.close(); try { fs.unlinkSync(dest) } catch {} resolve(false) })
    req.setTimeout(10000, () => { req.destroy(); resolve(false) })
  })
}

async function main() {
  console.log(`Downloading ${Object.keys(THUMBNAILS).length} thumbnails to ${OUT_DIR}\n`)
  let ok = 0, fail = 0
  for (const [alias, url] of Object.entries(THUMBNAILS)) {
    const dest = path.join(OUT_DIR, alias + '.jpg')
    if (fs.existsSync(dest)) { console.log(`↷ skip  ${alias}`); ok++; continue }
    process.stdout.write(`↓ ${alias} ... `)
    const success = await download(url, dest)
    if (success) { console.log('✓'); ok++ } else { fail++ }
  }
  console.log(`\nDone: ${ok} downloaded, ${fail} failed`)
}

main()
