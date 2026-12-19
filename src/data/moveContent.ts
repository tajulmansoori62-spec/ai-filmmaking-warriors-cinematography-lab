// Camera Movement teaching content (headings in English, explanations in Roman Hinglish).
// Shared by the slides and the 3D lab info panel. These are POSSIBLE storytelling effects, not fixed rules:
// the real feeling depends on context, performance, editing, sound, composition and pacing.
import type { MoveId } from './movements';

export type PerspectiveKey = 'Emotional' | 'Narrative' | 'Character' | 'Environmental' | 'Dramatic';
export interface MoveInfo {
  /** 0-based slide index that teaches it (filled to match SlideRenderer) */
  slide: number;
  title: string;
  tagline: string;
  /** one-line definition */
  what: string;
  /** physically what changes / what stays fixed */
  changes: string;
  fixed: string;
  equipment: string;
  /** directions explained (Pan Left vs Right etc.) */
  directions: [string, string][];
  // ---- WHY DO FILMMAKERS USE THIS MOVEMENT?
  emotion: string; // A. Emotional impact
  story: string; // B. Storytelling purpose
  psychology: string; // C. Audience psychology
  uses: string[]; // D. Filmmaking use cases
  perspectives: { k: PerspectiveKey; t: string }[]; // E. Creative perspectives
  example: string; // real-life example
  // ---- lab info panel
  why: string;
  effect: string;
  lab: string;
}

export const MOVE_INFO: Record<MoveId, MoveInfo> = {
  'mv-pan': {
    slide: 0,
    title: 'Pan Left / Right',
    tagline: 'Camera ek jagah khada rehkar left ya right ghoomta hai',
    what: 'Camera tripod par ek hi jagah rehta hai aur fluid head par horizontally (left ya right) ghoomta hai.',
    changes: 'Sirf camera ki direction (horizontal rotation).',
    fixed: 'Camera ki position, height aur tripod. Tripod ki legs bilkul nahi hilti.',
    equipment: 'Tripod + fluid head (pan handle se)',
    directions: [['Pan Right', 'Lens right side ki taraf ghoomta hai'], ['Pan Left', 'Lens left side ki taraf ghoomta hai']],
    emotion: 'Curiosity: "frame ke bahar kya hai?" Dheere pan = suspense, tez pan (whip pan) = energy ya shock.',
    story: 'Naya information reveal karta hai aur do characters ya objects ko ek hi shot mein connect karta hai.',
    psychology: 'Audience ko lagta hai woh khud gardan ghuma kar dekh rahi hai, jaise koi observer ek jagah khada ho. Space ka idea milta hai: kaun kahan hai.',
    uses: ['Do characters ko connect karna (dialogue, confrontation)', 'Location mein movement follow karna (car, runner)', 'Reveal: koi frame ke bahar khada tha', 'Landscape ya room ka view dikhana'],
    perspectives: [
      { k: 'Narrative', t: 'Hero ki taraf se pan karke darwaze par khade villain ko reveal karna: audience ko naya information milta hai.' },
      { k: 'Character', t: 'Ek character se doosre tak pan: dono ka rishta ek continuous space mein dikhta hai, cut nahi hota.' },
      { k: 'Environmental', t: 'Pahadon par slow pan: jagah kitni badi hai, audience mehsoos karti hai.' },
    ],
    example: 'Cricket match mein camera ek jagah se ball ke saath left-right ghoomta hai: yeh Pan hai.',
    why: 'Reveal karne, do cheezon ko connect karne aur movement follow karne ke liye.',
    effect: 'Camera ki jagah same rehti hai, isliye foreground aur background ka rishta (parallax) nahi badalta.',
    lab: 'Play dabao: tripod ki legs same jagah rehti hain, sirf head ghoomta hai. Compare se Pan vs Truck saath-saath dekho.',
  },
  'mv-tilt': {
    slide: 0,
    title: 'Tilt Up / Down',
    tagline: 'Camera ek jagah rehkar upar ya neeche ghoomta hai',
    what: 'Camera apni jagah par rehta hai aur vertically (upar ya neeche) rotate karta hai.',
    changes: 'Sirf camera ki vertical direction (rotation).',
    fixed: 'Camera ki position aur height. Lens sirf nod karta hai, camera upar-neeche move nahi hota.',
    equipment: 'Tripod + fluid head (tilt lock khol kar)',
    directions: [['Tilt Up', 'Lens neeche se upar dekhta hai'], ['Tilt Down', 'Lens upar se neeche dekhta hai']],
    emotion: 'Tilt Up: wonder, awe, power. Tilt Down: discovery, kabhi kabhi vulnerability ya udaasi.',
    story: 'Height, scale ya importance dikhata hai. Character ko introduce karta hai (pairon se chehre tak).',
    psychology: 'Audience ki nazar ek detail se doosri detail par jaati hai, ek order mein. Pehle joote, phir kapde, phir chehra: character ke baare mein dheere dheere pata chalta hai.',
    uses: ['Hero ka introduction (shoes to face)', 'Building ya mountain ki height dikhana', 'Chehre se haath mein pakdi cheez tak (letter, ring)', 'Upar se neeche girti cheez follow karna'],
    perspectives: [
      { k: 'Character', t: 'Pairon se chehre tak tilt up: character ka entry moment, audience usko "build up" hote dekhti hai.' },
      { k: 'Narrative', t: 'Chehre se haath tak tilt down: haath mein gun ya letter hai, ab kahani badal gayi.' },
      { k: 'Dramatic', t: 'Building ki height par tilt up: villain ka hideout kitna bada aur khatarnak hai.' },
    ],
    example: 'Kisi oonchi building ke saamne khade hokar neeche se upar tak dekhna: yeh Tilt Up hai.',
    why: 'Height, importance aur introduction dikhane ke liye.',
    effect: 'Nazar ek order mein move hoti hai: neeche se upar ya upar se neeche.',
    lab: 'Play dabao: camera ki height same rehti hai, sirf lens upar/neeche ghoomta hai. Compare se Tilt vs Pedestal dekho.',
  },
  'mv-zoom': {
    slide: 0,
    title: 'Zoom In / Out',
    tagline: 'Camera wahi rehta hai, sirf lens ki focal length badalti hai',
    what: 'Camera bilkul nahi hilta. Lens ki focal length badalti hai: zoom in = subject bada, zoom out = subject chhota.',
    changes: 'Focal length (jaise 35mm se 115mm). Field of view chhota ya bada hota hai.',
    fixed: 'Camera ki position. Isliye perspective nahi badalta: foreground aur background ka rishta same rehta hai.',
    equipment: 'Zoom lens (zoom ring) ya zoom motor',
    directions: [['Zoom In', 'Focal length badhti hai: frame tight, subject bada'], ['Zoom Out', 'Focal length ghatti hai: frame wide, surroundings dikhte hain']],
    emotion: 'Zoom In: tension, intensity, psychological focus. Zoom Out: isolation, scale, context.',
    story: 'Zoom In kisi detail ya reaction ko highlight karta hai. Zoom Out surroundings reveal karke scene ka matlab badal deta hai.',
    psychology: 'Zoom feel hota hai jaise attention khud kheench rahi ho, body nahi chal rahi. Isliye yeh thoda "artificial" ya documentary jaisa lag sakta hai, aur yahi uski taakat hai.',
    uses: ['Reaction par sudden zoom (comedy ya drama)', 'Documentary / news / sports', 'Horror mein dheere zoom in: kuch galat hai', 'Zoom out se pata chale character akela hai'],
    perspectives: [
      { k: 'Dramatic', t: 'Shocking news sunte hi chehre par fast zoom in: emotion ek second mein intense.' },
      { k: 'Environmental', t: 'Character se zoom out karke pura khaali stadium: woh kitna akela hai.' },
      { k: 'Emotional', t: 'Slow zoom in jab character kuch yaad kar raha hai: audience uske dimaag ke andar jaati hai.' },
    ],
    example: 'Phone camera mein do ungliyon se zoom karna: aap wahi khade ho, sirf image badi hoti hai.',
    why: 'Attention kisi detail par lane ya surroundings reveal karne ke liye, bina camera hilaye.',
    effect: 'Background bhi utna hi bada hota hai jitna subject: parallax nahi hota, image flat feel karti hai.',
    lab: 'Play dabao: tripod same jagah, lens ka zoom ring ghoomta hai. Compare se Zoom vs Dolly ka background farq dekho.',
  },
  'mv-dolly': {
    slide: 0,
    title: 'Dolly In / Out',
    tagline: 'Poora camera rig track par subject ki taraf ya door jaata hai',
    what: 'Camera dolly (pahiyon wali trolley) par track ke upar subject ki taraf (in) ya door (out) physically move karta hai.',
    changes: 'Camera ki position (aage ya peeche). Perspective aur parallax badalta hai.',
    fixed: 'Focal length (lens same, jaise 35mm). Camera ki height.',
    equipment: 'Dolly + track rails (ya slider)',
    directions: [['Dolly In', 'Camera subject ke paas jaata hai'], ['Dolly Out', 'Camera subject se door jaata hai']],
    emotion: 'Dolly In: intimacy, suspense, realization. Dolly Out: emotional distance, isolation, ya badi duniya ka ehsaas.',
    story: 'Dolly In audience ko character ke experience ke paas laata hai. Dolly Out character aur uske surroundings ka rishta dikhata hai.',
    psychology: 'Audience ko lagta hai woh khud chal kar paas ja rahi hai. Foreground aur background alag speed se move karte hain, isliye depth real lagti hai.',
    uses: ['Important realization par slow push-in', 'Interview / monologue mein intimacy', 'Ending mein dolly out: character akela reh gaya', 'Thriller mein darwaze ki taraf slow dolly'],
    perspectives: [
      { k: 'Emotional', t: 'Character ko sach pata chalta hai aur camera dheere paas aata hai: audience bhi uske saath "realize" karti hai.' },
      { k: 'Character', t: 'Dolly out jab dost chala gaya: character frame mein chhota aur akela hota jaata hai.' },
      { k: 'Dramatic', t: 'Bandh darwaze ki taraf dheere dolly in: andar kya hai? Suspense badhta hai.' },
    ],
    example: 'Kisi dost ki taraf chal kar jaana: dost bada dikhta hai aur peeche ki deewar bhi naturally badalti hai. Yeh Dolly hai.',
    why: 'Emotional closeness ya distance banane ke liye, real depth ke saath.',
    effect: 'Paas ki cheezein tez aur door ki cheezein dheere move karti hain: real 3D depth.',
    lab: 'Play dabao: dolly rails par chalti hai, lens 35mm hi rehta hai. Compare mein Zoom wala ghost rig saath chalega.',
  },
  'mv-truck': {
    slide: 0,
    title: 'Truck Left / Right',
    tagline: 'Poora camera rig sideways (left ya right) physically move karta hai',
    what: 'Camera rig track ya slider par left ya right side mein physically chalta hai. Lens seedha aage hi dekhta rehta hai.',
    changes: 'Camera ki position (sideways). Foreground aur background ka rishta (parallax) badalta hai.',
    fixed: 'Camera ki direction (lens kahan dekh raha hai), height aur focal length.',
    equipment: 'Dolly on side track, slider, ya camera car',
    directions: [['Truck Right', 'Camera right side ko chalta hai'], ['Truck Left', 'Camera left side ko chalta hai']],
    emotion: 'Flow, energy aur discovery. Foreground cheezein "wipe" karti hain, isliye frame alive lagta hai.',
    story: 'Moving subject ko follow karta hai aur lateral movement se naye elements reveal karta hai.',
    psychology: 'Audience ko lagta hai woh scene ke saath saath chal rahi hai, jaise train ki khidki se dekhna: paas ki cheezein tez, door ki dheere.',
    uses: ['Saath chalte do characters', 'Long table ya line mein khade logon ko dikhana', 'Foreground pillars ke peeche se reveal', 'Action mein side-on energy'],
    perspectives: [
      { k: 'Environmental', t: 'Market ke saamne truck: dukaanein ek ke baad ek reveal hoti hain, location ka map ban jaata hai.' },
      { k: 'Narrative', t: 'Pillar ke peeche se truck karke chhupa hua character reveal karna.' },
      { k: 'Dramatic', t: 'Line mein khade suspects ke saamne slow truck: har chehra ek sawaal.' },
    ],
    example: 'Chalti train ki khidki se bahar dekhna: paas ke pole tez bhaagte hain, door ke pahad dheere. Yeh Truck jaisa hai.',
    why: 'Sideways reveal, saath chalne ka feel aur strong parallax ke liye.',
    effect: 'Lamp post (foreground) tezi se frame cross karta hai, background dheere: yahi Truck ki pehchaan hai.',
    lab: 'Play dabao: dolly sideways rails par chalti hai, lens seedha aage dekhta hai. Compare mein Pan ka ghost saath ghoomega.',
  },
  'mv-pedestal': {
    slide: 0,
    title: 'Pedestal Up / Down',
    tagline: 'Poora camera seedha upar ya neeche physically uthta / girta hai',
    what: 'Camera pedestal (studio column) par seedha upar ya neeche move karta hai. Lens level rehta hai, tilt nahi hota.',
    changes: 'Camera ki height (physical position).',
    fixed: 'Camera ki direction (level), aage-peeche ki jagah aur focal length.',
    equipment: 'Studio pedestal, jib column ya slider vertical',
    directions: [['Pedestal Up', 'Camera seedha upar uthta hai'], ['Pedestal Down', 'Camera seedha neeche aata hai']],
    emotion: 'Discovery aur nayi level ka ehsaas. Smooth aur calm, kyunki angle nahi badalta.',
    story: 'Different physical levels reveal karta hai: table ke upar, wall ke peeche, fence ke paar.',
    psychology: 'Audience ko lagta hai woh khud khadi ho rahi hai ya baith rahi hai. Viewer aur subject ka visual rishta (eye level) badal jaata hai.',
    uses: ['Table ke neeche se upar uthkar dinner scene reveal', 'Bachche ki eye level se adult ki eye level', 'Fence ya wall ke upar se reveal', 'News studio moves'],
    perspectives: [
      { k: 'Narrative', t: 'Deewar ke peeche se pedestal up: deewar ke us paar kya hai, ab pata chala.' },
      { k: 'Character', t: 'Bachche ki height se adult ki height tak: kahani kis ki nazar se dekhi ja rahi hai, badal gaya.' },
      { k: 'Environmental', t: 'Ground level se uthkar park ka bada view: jagah ki layers dikhti hain.' },
    ],
    example: 'Lift (elevator) ke glass se bahar dekhna: aap seedha upar jaate ho, sir nahi ghumaate. Yeh Pedestal hai.',
    why: 'Bina angle badle level badalne aur vertical reveal ke liye.',
    effect: 'Horizon aur subject frame mein neeche-upar slide karte hain, perspective level rehta hai.',
    lab: 'Play dabao: pedestal ka column upar uthta hai, lens level rehta hai. Compare se Tilt ka ghost dekho.',
  },
  'mv-tracking': {
    slide: 0,
    title: 'Tracking / Follow Shot',
    tagline: 'Camera moving subject ke saath saath travel karta hai',
    what: 'Camera chalte hue subject ko follow karta hai: peeche se, saamne se, side se ya curved path par. Yeh ek broad category hai.',
    changes: 'Camera ki position, subject ke saath saath (koi bhi direction).',
    fixed: 'Subject aur camera ki doori aur framing lagbhag same rehti hai.',
    equipment: 'Dolly + track, Steadicam, gimbal, camera car',
    directions: [['Follow (behind)', 'Subject ke peeche peeche chalna'], ['Side Tracking', 'Subject ke parallel sideways chalna (Truck + Tracking)']],
    emotion: 'Immersion aur energy: audience character ke saath journey par hai.',
    story: 'Character kahan ja raha hai, raste mein kya hai: journey aur anticipation build hota hai.',
    psychology: 'Audience character ki duniya mein "andar" hoti hai, bahar se nahi dekh rahi. Peeche se follow karne par hum wahi dekhte hain jo character dekhne wala hai.',
    uses: ['Chase aur action scenes', 'Character ka naye place mein entry', 'Walk-and-talk dialogue', 'Long take (one-shot) scenes'],
    perspectives: [
      { k: 'Character', t: 'Peeche se follow jab character pehli baar school mein enter karta hai: hum uski ghabrahat share karte hain.' },
      { k: 'Dramatic', t: 'Chase mein tez tracking: energy aur danger badhta hai.' },
      { k: 'Environmental', t: 'Side tracking market mein: character aur uske aas-paas ki duniya ek saath.' },
    ],
    example: 'Dost ke saath baat karte hue chalna aur phone se uska video banana: aap usi speed se saath chalte ho. Yeh Tracking hai.',
    why: 'Journey, immersion aur energy ke liye.',
    effect: 'Character frame mein lagbhag same jagah rehta hai, jabki duniya peeche se guzarti hai.',
    lab: 'Follow aur Side Tracking chuno. Side Tracking = Truck movement jo subject ko follow karti hai (dono ek saath).',
  },
  'mv-arc': {
    slide: 0,
    title: 'Arc Shot',
    tagline: 'Camera subject ke chaaron taraf curved path par ghoomta hai',
    what: 'Camera subject ke around semi-circle ya circle mein move karta hai aur lens hamesha subject par rehta hai.',
    changes: 'Camera ki position (curve par) aur direction dono, taaki subject center mein rahe.',
    fixed: 'Subject se doori (radius) aur subject par focus.',
    equipment: 'Curved dolly track, Steadicam ya gimbal',
    directions: [['Arc Right', 'Camera subject ke right side ki taraf ghoomta hai'], ['Arc Left', 'Camera subject ke left side ki taraf ghoomta hai']],
    emotion: 'Dramatic emphasis aur intensity. Romantic ya heroic moment mein energy.',
    story: 'Subject ke alag alag sides dikhata hai aur character ki importance establish karta hai.',
    psychology: 'Background subject ke peeche ghoomta hai, subject center mein "stable" rehta hai. Isse lagta hai poori duniya is ek pal ke around ghoom rahi hai.',
    uses: ['Hero ka big moment', 'Couple ka romantic moment', 'Team ka plan banana (circle mein)', 'Character ki badalti feelings'],
    perspectives: [
      { k: 'Dramatic', t: 'Hero ke jeetne par arc: moment bada aur yaadgaar lagta hai.' },
      { k: 'Emotional', t: 'Couple ke around slow arc: duniya ghoom rahi hai, sirf yeh dono important hain.' },
      { k: 'Character', t: 'Arc ke saath background badalta hai: character ki soch bhi badal rahi hai.' },
    ],
    example: 'Birthday cake ke around ghoom kar video banana: cake center mein, peeche ki deewar badalti rehti hai. Yeh Arc hai.',
    why: 'Importance, intensity aur subject ke alag pehlu dikhane ke liye.',
    effect: 'Subject ki size same, background uske peeche ghoomta hai.',
    lab: 'Play dabao: dolly curved track par subject ke around ghoomti hai.',
  },
  'mv-dollyzoom': {
    slide: 0,
    title: 'Dolly Zoom (Vertigo Effect)',
    tagline: 'Dolly aur zoom ulti direction mein, ek saath',
    what: 'Camera dolly in karta hai aur saath hi lens zoom out karta hai (ya ulta). Subject same size rehta hai, background stretch ya compress hota hai.',
    changes: 'Camera ki position aur focal length dono, ek doosre ke against.',
    fixed: 'Subject ka frame mein size.',
    equipment: 'Dolly + track + zoom lens (focus puller ke saath)',
    directions: [['Dolly In + Zoom Out', 'Background door aur bada failta hai'], ['Dolly Out + Zoom In', 'Background paas aur compress hota hai']],
    emotion: 'Disorientation, shock, darr ya sudden realization.',
    story: 'Character ki mental state visually dikhata hai: uski duniya hil gayi hai.',
    psychology: 'Dimaag ko conflicting signal milta hai: subject wahi hai par duniya badal rahi hai. Isliye environment unstable aur ajeeb lagta hai.',
    uses: ['Shock ya bad news ka moment', 'Horror aur thriller', 'Darr ya chakkar (vertigo)', 'Badi realization'],
    perspectives: [
      { k: 'Emotional', t: 'Character ko pata chalta hai dost hi villain hai: background stretch hota hai, uski duniya hil gayi.' },
      { k: 'Dramatic', t: 'Horror mein corridor lamba hota hua dikhe: escape mushkil lagta hai.' },
    ],
    example: 'Jaise sudden shock mein lage ki kamra ghoom raha hai aur aap ek jagah jam gaye ho.',
    why: 'Shock, fear ya realization ko visual banane ke liye.',
    effect: 'Subject same size, par background ki doori aur size badalti hai.',
    lab: 'Play dabao: dolly aage aati hai aur zoom ring ulta ghoomta hai. Peeche gazebo aur trees ka size dekho.',
  },
  'mv-crane': {
    slide: 0,
    title: 'Crane Up / Down',
    tagline: 'Lambi mechanical arm camera ko bahut upar ya neeche le jaati hai',
    what: 'Camera ek bade crane ki lambi arm (boom) ke end par hota hai. Arm upar-neeche (aur ghoom kar) move karti hai.',
    changes: 'Camera ki height aur position, ek bade arc mein. Saath mein aksar tilt bhi.',
    fixed: 'Crane ka base zameen par (wheels ya track par). Arm ki length fixed (telescopic crane mein badal sakti hai).',
    equipment: 'Camera crane: base, post, lambi arm, counterweight, remote head',
    directions: [['Crane Up', 'Close shot se upar uthkar wide view'], ['Crane Down', 'Upar ke wide view se neeche aakar subject par']],
    emotion: 'Grandeur, scale aur kabhi emotional distance. Ending mein crane up = "kahani khatam, duniya chalti rahegi".',
    story: 'Location establish karta hai aur intimate shot se wide geography tak transition karta hai.',
    psychology: 'Audience ko lagta hai woh character ke paas se uthkar "God\'s view" mein aa gayi hai. Character chhota aur duniya badi dikhti hai.',
    uses: ['Opening establishing shot', 'Film ki ending', 'Bade crowd ya event ka reveal', 'Grand entry'],
    perspectives: [
      { k: 'Environmental', t: 'Crane down from city skyline to hero: pehle jagah, phir insaan.' },
      { k: 'Emotional', t: 'Ending mein crane up: character akela, duniya badi, kahani khatam.' },
      { k: 'Dramatic', t: 'Battle field par crane up: kitni badi fauj hai, tab pata chalta hai.' },
    ],
    example: 'Ferris wheel (jhoola) mein upar jaana: neeche ke log chhote aur poora mela dikhne lagta hai.',
    why: 'Grand reveal, location aur scale ke liye.',
    effect: 'Camera close se 7 m upar tak smoothly jaata hai, park aur lake reveal hote hain.',
    lab: 'Play dabao: crane ki 7 m arm upar uthti hai, counterweight neeche aata hai. Compare se Crane vs Jib.',
  },
  'mv-jib': {
    slide: 0,
    title: 'Jib Movement',
    tagline: 'Chhoti, halki crane arm: smooth vertical reveal',
    what: 'Jib ek chhoti crane arm hai (lagbhag 2-4 m) jo tripod par lagti hai. Ek operator use smoothly upar-neeche aur side mein move karta hai.',
    changes: 'Camera ki height aur position ek chhote arc mein.',
    fixed: 'Jib ka tripod base. Arm ki length.',
    equipment: 'Jib arm + tripod + counterweight (one-person operation)',
    directions: [['Jib Up', 'Neeche se upar smooth arc'], ['Jib Down', 'Upar se neeche smooth arc']],
    emotion: 'Elegance aur smoothness. Grand nahi, par cinematic aur graceful.',
    story: 'Subject ya location ko dheere dheere reveal karta hai, do visual levels ke beech transition.',
    psychology: 'Movement itna smooth hota hai ki audience ko camera nahi, sirf flow mehsoos hota hai. Shot "premium" lagta hai.',
    uses: ['Wedding films aur music videos', 'Product reveal', 'Chhote sets aur indoor shoots', 'Low budget mein crane jaisa feel'],
    perspectives: [
      { k: 'Narrative', t: 'Table ke flowers se jib up karke bride ka chehra: detail se emotion tak.' },
      { k: 'Environmental', t: 'Jib up se room ke furniture ke upar se poora set reveal.' },
    ],
    example: 'Shaadi ke video mein camera dheere se upar uthkar stage dikhata hai: aksar yeh Jib hota hai.',
    why: 'Smooth vertical reveal aur cinematic elegance ke liye, chhoti jagah mein.',
    effect: 'Camera 0.5 m se 2.7 m tak chhote arc mein uthta hai.',
    lab: 'Play dabao: tripod par lagi jib arm upar uthti hai. Crane ke saath compare karo: size aur reach ka farq.',
  },
  'mv-drone': {
    slide: 0,
    title: 'Drone Movements',
    tagline: 'Camera hawa mein udta hai: koi arm ya track nahi',
    what: 'Camera ek drone (flying platform) ke gimbal par lagta hai aur hawa mein freely udta hai: upar, aage, peeche, ghoom kar.',
    changes: 'Camera ki position kisi bhi direction mein, bahut zyada height aur distance tak.',
    fixed: 'Kuch bhi mechanically fixed nahi. Gimbal camera ko stable rakhta hai.',
    equipment: 'Drone + 3-axis gimbal + remote pilot (aur permissions)',
    directions: [['Pull Back + Rise', 'Subject se peeche aur upar udna: isolation'], ['Fly Over', 'Subject ke upar se aage udna: exploration']],
    emotion: 'Freedom, exploration, kabhi isolation ya distance.',
    story: 'Geography aur scale establish karta hai, landscape reveal karta hai, aerial journey follow karta hai.',
    psychology: 'Audience panchhi ki tarah dekhti hai: insaan chhota, duniya bahut badi. Character ki journey ek map jaisi dikhti hai.',
    uses: ['Opening aerial shots', 'Road trip / travel films', 'Character ki isolation (khaali jagah mein akela)', 'Action chase from above'],
    perspectives: [
      { k: 'Environmental', t: 'Pahadon ke upar fly over: kahani kis duniya mein hai, ek shot mein pata.' },
      { k: 'Emotional', t: 'Subject se pull back aur rise: woh bade khaali landscape mein akela hai.' },
      { k: 'Narrative', t: 'Car ko upar se follow karna: woh kahan ja rahi hai, raasta kitna lamba hai.' },
    ],
    example: 'Shaadi ya travel video mein upar se pura venue ya pahad dikhana: yeh Drone shot hai.',
    why: 'Scale, geography aur aerial freedom ke liye.',
    effect: 'Camera 24 m tak upar aur 30 m peeche: crane jahan ruk jaata hai, drone wahan se aage jaata hai.',
    lab: 'Pull Back ya Fly Over chuno. Compare se Drone vs Crane: crane ki reach limited, drone ki nahi.',
  },
};

/** Slide order: each movement has a HOW slide and a WHY slide, starting at MOVE_SLIDE0. */
export const MOVE_ORDER: MoveId[] = ['mv-pan', 'mv-tilt', 'mv-zoom', 'mv-dolly', 'mv-truck', 'mv-pedestal', 'mv-tracking', 'mv-arc', 'mv-dollyzoom', 'mv-crane', 'mv-jib', 'mv-drone'];
export const MOVE_SLIDE0 = 39;
MOVE_ORDER.forEach((id, i) => { MOVE_INFO[id].slide = MOVE_SLIDE0 + i * 2; });

// ---------------------------------------------------------------------------- comparisons
export interface CompareSide {
  title: string;
  move: MoveId;
  variant: string;
  photo: string; // still key: photos/move/<key>-a (start) and -b (end)
  how: string;
  changes: string;
  fixed: string;
}
export interface MoveCompare {
  id: string;
  title: string;
  hook: string;
  a: CompareSide;
  b: CompareSide;
  key: string;
  example: string;
  revision: string;
  extra?: { t: string; d: string; tag: string }[];
}

export const MOVE_COMPARES: MoveCompare[] = [
  {
    id: 'track-truck',
    title: 'Tracking Shot vs Truck Shot',
    hook: 'Students ka sabse common confusion: dono mein camera chalta hai, par sawaal alag hai.',
    a: { title: 'Tracking Shot', move: 'mv-tracking', variant: 'follow', photo: 'track', how: 'Camera moving subject ko follow karta hai, ya uske saath travel karta hai. Direction koi bhi: aage, peeche, side, curve.', changes: 'Camera subject ke saath chalta hai', fixed: 'Subject se doori aur framing' },
    b: { title: 'Truck Shot', move: 'mv-truck', variant: 'right', photo: 'truck', how: 'Ek specific physical direction: poora camera rig sideways, left ya right chalta hai. Subject ka chalna zaroori nahi.', changes: 'Camera ki sideways position', fixed: 'Lens ki direction, height, focal length' },
    key: 'Tracking batata hai KYA kar rahe ho (subject ke saath travel). Truck batata hai KIS DIRECTION mein camera physically chal raha hai (sideways).',
    example: 'Dost peeche se follow karna = Tracking. Shop ke shelves ke saamne side mein chalna = Truck.',
    revision: 'Har Truck tracking nahi hota, aur har Tracking truck nahi hota. Sideways camera jo subject ko follow kare = dono.',
    extra: [
      { t: 'Character aage chal raha hai, camera peeche follow karta hai', d: 'Subject ko follow kiya, direction aage ki', tag: 'Tracking / Follow Shot' },
      { t: 'Character khada hai, camera sideways parallel chalta hai', d: 'Sirf sideways physical movement', tag: 'Truck Movement' },
      { t: 'Character side mein chal raha hai, camera usi ke saath sideways chalta hai', d: 'Sideways movement + subject ko follow', tag: 'Truck + Tracking (dono)' },
    ],
  },
  {
    id: 'pan-truck',
    title: 'Pan vs Truck',
    hook: 'Dono mein frame left-right jaata hai. Farq: camera ghooma ya chala?',
    a: { title: 'Pan', move: 'mv-pan', variant: 'right', photo: 'pan', how: 'Tripod wahi rehta hai, sirf head horizontally ghoomta hai.', changes: 'Sirf direction (rotation)', fixed: 'Camera ki position, tripod legs' },
    b: { title: 'Truck', move: 'mv-truck', variant: 'right', photo: 'truck', how: 'Poora rig track par sideways chalta hai, lens seedha aage dekhta hai.', changes: 'Camera ki position (sideways)', fixed: 'Lens ki direction' },
    key: 'Pan = fixed position se ROTATION. Truck = physical sideways TRANSLATION.',
    example: 'Kursi par baithe baithe gardan ghumana = Pan. Kursi ke saath side mein khisakna = Truck.',
    revision: 'Parallax dekho: Truck mein foreground (lamp post) tezi se frame cross karta hai, Pan mein foreground-background ka rishta same rehta hai.',
  },
  {
    id: 'zoom-dolly',
    title: 'Zoom vs Dolly',
    hook: 'Dono mein subject bada hota hai. Par background ka behaviour bilkul alag hai.',
    a: { title: 'Zoom In', move: 'mv-zoom', variant: 'in', photo: 'zoom', how: 'Camera wahi rehta hai, lens ki focal length 35mm se 115mm hoti hai.', changes: 'Focal length / field of view', fixed: 'Camera ki position, isliye perspective' },
    b: { title: 'Dolly In', move: 'mv-dolly', variant: 'in', photo: 'dolly', how: 'Poora rig track par 8.6 m se 2.6 m tak subject ki taraf jaata hai. Lens 35mm hi rehta hai.', changes: 'Camera ki position, perspective, parallax', fixed: 'Focal length' },
    key: 'Zoom = lens badla, camera nahi. Dolly = camera chala, lens nahi.',
    example: 'Phone mein pinch zoom = Zoom. Phone haath mein lekar aage chalna = Dolly.',
    revision: 'Same start frame, lagbhag same end size: Zoom mein gazebo bhi bada ho jaata hai (flat), Dolly mein gazebo chhota reh jaata hai (depth).',
  },
  {
    id: 'tilt-pedestal',
    title: 'Tilt vs Pedestal',
    hook: 'Dono mein frame upar-neeche jaata hai. Farq: lens nod kiya ya camera utha?',
    a: { title: 'Tilt Up', move: 'mv-tilt', variant: 'up', photo: 'tilt', how: 'Camera ki height same, lens neeche se upar ghoomta hai.', changes: 'Vertical direction (rotation)', fixed: 'Camera ki height aur position' },
    b: { title: 'Pedestal Up', move: 'mv-pedestal', variant: 'up', photo: 'ped', how: 'Poora camera column par seedha upar uthta hai, lens level rehta hai.', changes: 'Camera ki height', fixed: 'Lens ki direction (level)' },
    key: 'Tilt = vertical ROTATION. Pedestal = vertical TRANSLATION.',
    example: 'Khade khade sir utha kar upar dekhna = Tilt. Seedhiyan chadh kar upar jaana = Pedestal.',
    revision: 'Tilt mein angle badalta hai (low angle feel aata hai). Pedestal mein angle level rehta hai, sirf eye level badalta hai.',
  },
  {
    id: 'crane-jib',
    title: 'Crane vs Jib',
    hook: 'Dono arm wale tools hain. Farq size, setup aur reach ka hai.',
    a: { title: 'Crane', move: 'mv-crane', variant: 'up', photo: 'crane', how: 'Bada heavy base (wheels / track), lambi arm (yahan 7 m), counterweight, remote head. Team operate karti hai.', changes: 'Bahut badi height aur arc (7 m+)', fixed: 'Base zameen par' },
    b: { title: 'Jib', move: 'mv-jib', variant: 'up', photo: 'jib', how: 'Chhoti arm (yahan 2.5 m) tripod par. Ek operator chala sakta hai. Jaldi set ho jaati hai.', changes: 'Chhoti height aur arc (2-3 m)', fixed: 'Tripod base' },
    key: 'Crane = bada scale, heavy setup, grand reveal. Jib = chhota, portable, smooth elegant reveal.',
    example: 'Film ki opening mein shehar ke upar se aata shot = Crane. Shaadi mein stage par smoothly uthta shot = Jib.',
    revision: 'Movement ka type same (arm se arc), par scale alag: Crane duniya dikhata hai, Jib scene.',
  },
  {
    id: 'drone-crane',
    title: 'Drone vs Crane',
    hook: 'Dono upar se dikhate hain. Farq: mechanical support vs hawa mein freedom.',
    a: { title: 'Drone', move: 'mv-drone', variant: 'pullback', photo: 'drone', how: 'Camera drone ke gimbal par hawa mein udta hai. Koi arm, track ya base nahi.', changes: 'Koi bhi direction, 24 m+ height, 30 m+ distance', fixed: 'Kuch nahi (gimbal stable rakhta hai)' },
    b: { title: 'Crane', move: 'mv-crane', variant: 'up', photo: 'crane', how: 'Camera zameen par khade crane ki arm se juda hai. Path arm ki length tak limited.', changes: 'Arc mein height (arm ki reach tak)', fixed: 'Base, arm length' },
    key: 'Crane = mechanically supported, repeatable, precise. Drone = aerial, free, bahut zyada reach.',
    example: 'Crane = ek jagah se upar uthne wala jhoola. Drone = panchhi jo kahin bhi ud sakta hai.',
    revision: 'Crane 7 m par ruk jaata hai aur har take same repeat karta hai. Drone 24 m upar aur 30 m peeche chala jaata hai, par wind aur rules ka dhyaan.',
  },
];

// ---------------------------------------------------------------------------- psychology slides
export const PERSPECTIVES: { k: PerspectiveKey; q: string; d: string }[] = [
  { k: 'Emotional', q: 'Audience kya feel kare?', d: 'Darr, pyaar, akelapan, josh: movement mood set karti hai.' },
  { k: 'Narrative', q: 'Audience kya discover kare?', d: 'Kya reveal hoga, kya chhupa rahega, kis order mein.' },
  { k: 'Character', q: 'Character se rishta kaise badle?', d: 'Paas jaayein (intimacy) ya door hon (distance)?' },
  { k: 'Environmental', q: 'Jagah kaise reveal ho?', d: 'Location, scale, geography aur surroundings.' },
  { k: 'Dramatic', q: 'Tension ya importance kaise badhe?', d: 'Suspense, surprise, power ka moment.' },
];

export const SAME_MOVE: { move: string; id: MoveId; variant: string; from: string; to: string; a: { t: string; d: string }; b: { t: string; d: string } }[] = [
  {
    move: 'Dolly Out', id: 'mv-dolly', variant: 'out', from: 'dolly-b', to: 'dolly-a',
    a: { t: 'Loneliness', d: 'Dost chala gaya, camera peeche hat-ta hai: character frame mein chhota aur akela.' },
    b: { t: 'Beautiful Location', d: 'Travel film mein dolly out: pehle traveller, phir pura sundar lake aur park.' },
  },
  {
    move: 'Zoom In', id: 'mv-zoom', variant: 'in', from: 'zoom-a', to: 'zoom-b',
    a: { t: 'Tension', d: 'Thriller mein dheere zoom in: kuch galat hone wala hai.' },
    b: { t: 'Comedy', d: 'Funny reaction par sudden, fast zoom: audience hasti hai.' },
  },
  {
    move: 'Crane Up', id: 'mv-crane', variant: 'up', from: 'crane-a', to: 'crane-b',
    a: { t: 'Grand Opening', d: 'Film ki shuruaat: duniya kitni badi hai, establish karna.' },
    b: { t: 'Sad Ending', d: 'Ending mein crane up: character akela reh gaya, duniya chalti rahegi.' },
  },
];
