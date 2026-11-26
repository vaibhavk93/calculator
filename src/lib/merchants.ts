/**
 * A small, curated, ON-DEVICE table of Indian merchants: the readable name, the starter category it belongs in, and the other names the
 * same company shows up under in bank messages (its legal name on a card slip, its UPI handle). Nothing here is fetched or sent anywhere.
 *
 * Used for three things: a readable payee ("BUNDL TECHNOLOGIES" and "swiggystores@icici" are both Swiggy), a category guess, and telling
 * two messages about one payment apart from two payments (dupes.ts compares the readable names).
 *
 * HONESTY NOTE: the legal names and handles are from general knowledge of who runs which app (Bundl Technologies = Swiggy, ANI
 * Technologies = Ola, Innovative Retail Concepts = BigBasket, Kiranakart = Zepto, Avenue Supermarts = DMart). They are not checked against
 * a registry; a wrong alias only mislabels a payee the person can correct, and a correction always wins (see reviewHints.categoryChoices).
 *
 * `cat` is a STARTER category name (budget.ts STARTER_CATEGORIES) or null when no starter category fits (a cinema, a game). It is only a
 * suggestion: it is mapped onto the person's own categories by name, and never decides anything without a tap.
 */

export type StarterCat = 'Rent' | 'Food' | 'Groceries' | 'Transport' | 'Bills' | 'Health' | 'Shopping' | 'Travel' | 'Loan EMI' | 'Savings'

export interface Merchant {
  /** The readable name shown as the payee. */
  name: string
  cat: StarterCat | null
  /** Lower-case words that name it, matched as whole words in a payee or in a UPI handle's letters (dots and dashes count as spaces). */
  also: string[]
}

const m = (name: string, cat: StarterCat | null, ...also: string[]): Merchant => ({ name, cat, also: [name.toLowerCase(), ...also] })

/** More specific names first: "Swiggy Instamart" must win over "Swiggy", "Amazon Pay" over "Amazon". */
export const MERCHANTS: readonly Merchant[] = [
  // food and groceries
  m('Swiggy Instamart', 'Groceries', 'instamart'),
  m('Swiggy', 'Food', 'swiggystores', 'bundl technologies', 'bundl'),
  m('Zomato', 'Food', 'zomato ltd', 'zomato order', 'zomatoonline'),
  m('Blinkit', 'Groceries', 'grofers', 'blink commerce'),
  m('Zepto', 'Groceries', 'kiranakart', 'kiranakart technologies', 'zeptonow'),
  m('BigBasket', 'Groceries', 'big basket', 'innovative retail concepts', 'bigbasket rzp', 'bbnow', 'bb now'),
  m('DMart', 'Groceries', 'd mart', 'avenue supermarts', 'dmart avenue', 'dmart ready'),
  m('JioMart', 'Groceries', 'jio mart'),
  m('Reliance Fresh', 'Groceries', 'reliance smart', 'reliance retail'),
  m('More Supermarket', 'Groceries', 'more retail'),
  m('Nature\'s Basket', 'Groceries', 'natures basket', 'nature basket'),
  m('Country Delight', 'Groceries', 'countrydelight'),
  m('Milkbasket', 'Groceries', 'milk basket'),
  m('Domino\'s', 'Food', 'dominos', 'dominos pizza', 'domino', 'jubilant foodworks'),
  m('McDonald\'s', 'Food', 'mcdonalds', 'mcdonald', 'hardcastle restaurants', 'westlife'),
  m('KFC', 'Food'),
  m('Pizza Hut', 'Food', 'pizzahut'),
  m('Burger King', 'Food', 'burgerking'),
  m('Starbucks', 'Food', 'starbucks coffee', 'tata starbucks'),
  m('Chai Point', 'Food', 'chaipoint', 'mountain trail foods'),
  m('Chaayos', 'Food'),
  m('Cafe Coffee Day', 'Food', 'ccd', 'coffee day'),
  m('Haldiram\'s', 'Food', 'haldirams', 'haldiram'),
  m('EatSure', 'Food', 'eat sure', 'rebel foods', 'faasos', 'box8'),
  m('Barbeque Nation', 'Food', 'barbeque', 'barbecue nation'),
  // transport
  m('Uber', 'Transport', 'uber india', 'uber india systems', 'uber rides'),
  m('Ola', 'Transport', 'olacabs', 'ola cabs', 'ani technologies', 'ola money'),
  m('Rapido', 'Transport', 'rapido bike', 'roppen transportation'),
  m('Namma Yatri', 'Transport', 'nammayatri'),
  m('Namma Metro', 'Transport', 'bmrcl', 'bangalore metro'),
  m('Delhi Metro', 'Transport', 'dmrc'),
  m('Mumbai Metro', 'Transport', 'mmrda', 'mmopl'),
  m('Indian Oil', 'Transport', 'indian oil corporati', 'indian oil corporation', 'iocl', 'indianoil'),
  m('Bharat Petroleum', 'Transport', 'bpcl', 'bharat petroleum corporation'),
  m('HP Petrol', 'Transport', 'hpcl', 'hindustan petroleum', 'hp pay'),
  m('Shell', 'Transport', 'shell india'),
  m('FASTag', 'Transport', 'fastag', 'netc fastag'),
  m('BMTC', 'Transport'),
  // travel
  m('IRCTC', 'Travel', 'irctc ticketing', 'irctc e ticketing', 'indian railway'),
  m('MakeMyTrip', 'Travel', 'make my trip', 'mmt'),
  m('Goibibo', 'Travel', 'ibibo'),
  m('Cleartrip', 'Travel', 'clear trip'),
  m('Yatra', 'Travel', 'yatra online'),
  m('ixigo', 'Travel', 'le travenues'),
  m('redBus', 'Travel', 'red bus'),
  m('IndiGo', 'Travel', 'indigo airlines', 'interglobe aviation', 'goindigo'),
  m('Air India', 'Travel', 'airindia', 'air india express'),
  m('Akasa Air', 'Travel', 'akasa'),
  m('SpiceJet', 'Travel', 'spice jet'),
  m('Taj Hotels', 'Travel', 'taj', 'indian hotels'),
  m('OYO', 'Travel', 'oyo rooms', 'oravel stays'),
  m('Airbnb', 'Travel'),
  // shopping
  m('Amazon Pay', 'Shopping', 'amazon pay india', 'amazon pay india private', 'amazonpay'),
  m('Amazon', 'Shopping', 'amazon in', 'amazon seller services', 'amazon india'),
  m('Flipkart', 'Shopping', 'flipkart internet', 'fkrt'),
  m('Myntra', 'Shopping', 'myntra designs'),
  m('Ajio', 'Shopping'),
  m('Nykaa', 'Shopping', 'nykaa e retail', 'fsn e commerce'),
  m('Meesho', 'Shopping'),
  m('Tata CLiQ', 'Shopping', 'tata cliq', 'tatacliq'),
  m('Croma', 'Shopping', 'infiniti retail'),
  m('Reliance Digital', 'Shopping'),
  m('Decathlon', 'Shopping', 'decathlon sports'),
  m('IKEA', 'Shopping'),
  m('Lifestyle', 'Shopping', 'lifestyle international'),
  m('Shoppers Stop', 'Shopping'),
  m('Pantaloons', 'Shopping'),
  m('Westside', 'Shopping', 'trent'),
  m('Zudio', 'Shopping'),
  m('Reliance Trends', 'Shopping', 'trends'),
  m('Max Fashion', 'Shopping', 'max fashions'),
  // bills
  m('Jio', 'Bills', 'jio recharge', 'reliance jio', 'jio prepaid', 'jio postpaid', 'jiofiber', 'jio fiber'),
  m('Airtel', 'Bills', 'airtel postpaid', 'airtel prepaid', 'bharti airtel', 'airtel payments', 'airtel xstream'),
  m('Vi', 'Bills', 'vodafone idea', 'vodafone', 'vi postpaid'),
  m('BSNL', 'Bills'),
  m('ACT Fibernet', 'Bills', 'act fibernet', 'atria convergence'),
  m('Tata Play', 'Bills', 'tata play limited', 'tatasky', 'tata sky'),
  m('BESCOM', 'Bills'),
  m('MSEDCL', 'Bills', 'mahadiscom', 'mahavitaran'),
  m('Tata Power', 'Bills', 'tata power ddl'),
  m('Adani Electricity', 'Bills', 'adani electricity mumbai'),
  m('TNEB', 'Bills', 'tangedco'),
  m('BSES', 'Bills', 'bses rajdhani', 'bses yamuna'),
  m('Mahanagar Gas', 'Bills', 'mgl'),
  m('Indane Gas', 'Bills', 'indane', 'indane gas'),
  m('Bharat Gas', 'Bills', 'bharatgas', 'bharat gas'),
  m('HP Gas', 'Bills', 'hp gas', 'hpgas'),
  m('Indraprastha Gas', 'Bills', 'igl'),
  m('Netflix', 'Bills', 'netflix com', 'netflix.com'),
  m('Spotify', 'Bills', 'spotify india'),
  m('JioHotstar', 'Bills', 'jio hotstar', 'hotstar', 'disney hotstar', 'disney plus hotstar'),
  m('Prime Video', 'Bills', 'amazon prime', 'prime membership'),
  m('YouTube Premium', 'Bills', 'youtube', 'google youtube'),
  m('Google Play', 'Bills', 'google play store'),
  m('Apple Services', 'Bills', 'apple com bill', 'apple media services', 'itunes'),
  m('SonyLIV', 'Bills', 'sony liv'),
  m('ZEE5', 'Bills', 'zee5'),
  m('LIC', 'Bills', 'lic premium', 'life insurance corporation', 'lic of india'),
  // before ICICI Pru Life: 'icici prudential' alone must not turn a mutual fund SIP into an insurance bill
  m('ICICI Prudential MF', 'Savings', 'icici prudential mutual fund', 'icici pru mf', 'icici prudential mf', 'icici prudential amc'),
  m('ICICI Pru Life', 'Bills', 'icici prudential life', 'icici pru life', 'icici prudential'),
  m('HDFC Life', 'Bills', 'hdfc standard life'),
  m('SBI Life', 'Bills'),
  m('Max Life', 'Bills', 'max life insurance'),
  // health
  m('Apollo Pharmacy', 'Health', 'apollo', 'apollo pharmacies', 'apollo hospitals', 'apollo 24 7'),
  m('MedPlus', 'Health', 'medplus mart', 'optival health'),
  m('PharmEasy', 'Health', 'pharm easy', 'axelia solutions'),
  m('Tata 1mg', 'Health', '1mg', 'tata one mg'),
  m('Netmeds', 'Health', 'netmeds com'),
  m('Practo', 'Health'),
  m('Cultfit', 'Health', 'cult fit', 'cult.fit', 'cult', 'curefit', 'cure fit'),
  m('Star Health', 'Health', 'star health insurance'),
  m('Niva Bupa', 'Health', 'max bupa'),
  m('HDFC Ergo', 'Health', 'hdfc ergo', 'hdfc ergo health'),
  m('Care Health', 'Health', 'care health insurance', 'religare health'),
  m('Dr Lal PathLabs', 'Health', 'lal pathlabs', 'lalpathlabs'),
  m('Thyrocare', 'Health'),
  // loans and investments
  m('Bajaj Finance', 'Loan EMI', 'bajaj finance ltd', 'bajaj finserv', 'bajajfinance'),
  m('HDFC Credila', 'Loan EMI', 'credila'),
  m('Tata Capital', 'Loan EMI'),
  m('Home Credit', 'Loan EMI', 'home credit india'),
  m('Zerodha', 'Savings', 'zerodha broking', 'zerodha coin'),
  m('Groww', 'Savings', 'nextbillion technology', 'groww invest'),
  m('Upstox', 'Savings', 'rksv'),
  m('Kuvera', 'Savings'),
  m('Smallcase', 'Savings'),
  m('Axis Mutual Fund', 'Savings', 'axis bluechip fund', 'axis mf', 'axis mutual'),
  m('SBI Mutual Fund', 'Savings', 'sbi mf', 'sbi mutual'),
  m('HDFC Mutual Fund', 'Savings', 'hdfc mf', 'hdfc mutual'),
  m('NPS', 'Savings', 'national pension system', 'nps trust', 'protean nps'),
  // rent
  m('NoBroker', 'Rent', 'nobroker rent', 'no broker', 'nobroker technologies'),
  m('NestAway', 'Rent'),
  // no starter category fits
  m('BookMyShow', null, 'book my show', 'bigtree entertainment'),
  m('PVR INOX', null, 'pvr', 'pvr cinemas', 'inox', 'pvr inox'),
  m('OpenAI', null, 'openai com', 'chatgpt'),
]

const words = (s: string): string => ` ${s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()} `

/**
 * The merchant a payee name or UPI handle names, or null. Whole words only ("ola" is not in "cola"; "taj" is not in "tajmahal tea"), and an
 * alias of 3 letters or fewer must be the WHOLE name ("vi", "mmt", "kfc"), so a person called "Vinod" or "Ravi" never matches.
 */
export function merchantFor(text: string): Merchant | null {
  const t = words(text)
  if (t.trim() === '') return null
  for (const x of MERCHANTS) {
    for (const a of x.also) {
      const w = words(a)
      if (a.replace(/[^a-z0-9]/g, '').length <= 3 ? t === w : t.includes(w)) return x
    }
  }
  return null
}

/**
 * The merchant a UPI handle's letters START with, for handles written as one glued word ("zeptomarketplace", "zerodhabroking",
 * "nykaafashion"). Only aliases of 5 letters or more, written as one word, and only when what follows is nothing or a business word, so
 * a person's handle never matches ("shellysharma" is not Shell). Use after merchantFor has found nothing.
 */
export function merchantAtStart(handle: string): Merchant | null {
  const t = handle.toLowerCase().replace(/[^a-z]/g, '')
  if (t.length < 5) return null
  for (const x of MERCHANTS) {
    for (const a of x.also) {
      if (/\s/.test(a.trim())) continue
      const w = a.replace(/[^a-z0-9]/g, '')
      if (w.length >= 5 && t.startsWith(w) && BUSINESS_TAIL.test(t.slice(w.length))) return x
    }
  }
  return null
}

const BUSINESS_TAIL = /^(?:|online|now|india|in|app|pay|payments?|marketplace|stores?|retail|tech|technologies|broking|fashion|official|merchant|biz|rzp|razorpay|pg|upi|order|orders|ltd|pvt)$/
