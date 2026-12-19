// Camera presets for every camera angle and shot size in the syllabus.
// Subject stands at the world origin, facing +Z. Eye height = 1.63 m.
import { MOVES } from './movements';
import { MOVE_INFO } from './moveContent';

export type Vec3 = [number, number, number];

export interface Preset {
  id: string;
  title: string;
  short: string;
  group: 'Camera Angle' | 'Shot Size' | 'Camera Framing' | 'Restaurant Scene' | 'Composition' | 'Camera Movement';
  /** Which set the scene shows. Defaults to the studio. */
  scene?: 'studio' | 'restaurant' | 'event' | 'park';
  slide: number; // 0-based slide index that teaches it
  rigMode: 'tripod' | 'free';
  position: Vec3;
  target: Vec3;
  roll?: number; // degrees
  focal: number; // mm
  fStop: number;
  focus?: number; // m (defaults to distance to target)
  info: {
    what: string;
    why: string;
    effect: string;
    position: string;
  };
}

export const SUBJECT_EYE: Vec3 = [0, 1.63, 0];

export const PRESETS: Preset[] = [
  {
    id: 'low-angle',
    title: 'Low Angle',
    short: 'LOW',
    group: 'Camera Angle',
    slide: 3,
    rigMode: 'tripod',
    position: [0.35, 0.72, 2.6],
    target: [0, 1.5, 0],
    focal: 32,
    fStop: 2.8,
    info: {
      what: 'Jab camera subject ke neeche se upar ki taraf shoot karta hai.',
      why: 'Isse character powerful, dominant aur important feel hota hai.',
      effect: 'Audience character ko neeche se dekhti hai, isliye woh bada aur strong lagta hai.',
      position:
        'Camera ko subject ke eye level se neeche (lagbhag 0.7 m height) rakho aur lens ko upward tilt karo.',
    },
  },
  {
    id: 'high-angle',
    title: 'High Angle',
    short: 'HIGH',
    group: 'Camera Angle',
    slide: 3,
    rigMode: 'tripod',
    position: [0.3, 2.55, 2.3],
    target: [0, 1.2, 0],
    focal: 28,
    fStop: 4,
    info: {
      what: 'Jab camera subject ke upar se neeche ki taraf shoot karta hai.',
      why: 'Character ko weak, vulnerable ya akela dikhane ke liye.',
      effect: 'Audience upar se dekhti hai, isliye character chhota aur helpless feel hota hai.',
      position:
        'Camera ko subject ki height se upar (lagbhag 2.5 m) rakho aur lens ko downward tilt karo.',
    },
  },
  {
    id: 'eye-level',
    title: 'Eye Level',
    short: 'EYE',
    group: 'Camera Angle',
    slide: 4,
    rigMode: 'tripod',
    position: [0, 1.63, 2.7],
    target: [0, 1.63, 0],
    focal: 50,
    fStop: 2.8,
    info: {
      what: 'Camera bilkul subject ki aankhon ke level par hota hai.',
      why: 'Natural, neutral aur realistic perspective create karne ke liye.',
      effect: 'Audience character ko barabari se dekhti hai, jaise real life mein baat kar rahe hon.',
      position: 'Lens ki height subject ki eye line (yahan 1.63 m) ke barabar rakho, tilt zero.',
    },
  },
  {
    id: 'ots',
    title: 'Over the Shoulder',
    short: 'OTS',
    group: 'Camera Angle',
    slide: 4,
    rigMode: 'tripod',
    position: [0.0, 1.57, 2.2],
    target: [-0.12, 1.56, 0.05],
    focal: 40,
    fStop: 2.8,
    info: {
      what: 'Camera ek character ke kandhe ke peeche se doosre character ko dikhata hai. Foreground mein kandha aur sir ka hissa dikhta hai.',
      why: 'Do characters ke beech connection, conversation aur unki position ka sense dene ke liye.',
      effect: 'Audience ko lagta hai ki woh conversation ke andar khadi hai. Foreground wala kandha depth deta hai.',
      position: 'Camera ko doosre actor ke peeche, uske kandhe ki height par rakho, aur saamne wale actor ke chehre par focus karo.',
    },
  },
  {
    id: 'overhead',
    title: 'Overhead Shot',
    short: 'OVHD',
    group: 'Camera Angle',
    slide: 5,
    rigMode: 'free',
    position: [0.35, 4.3, 0.12],
    target: [0.35, 0, 0.12],
    focal: 24,
    fStop: 5.6,
    info: {
      what: 'Camera subject ke bilkul upar se, lagbhag 90-degree neeche ki taraf shoot karta hai.',
      why: 'Subject aur uske aas-paas ki space ko top-down perspective mein dikhane ke liye.',
      effect: 'Audience ko ek map jaisa, graphic aur clean view milta hai.',
      position: 'Camera ko subject ke seedha upar (lagbhag 4.3 m) rakho aur tilt -90 degree karo.',
    },
  },
  {
    id: 'dutch-angle',
    title: 'Dutch Angle',
    short: 'DUTCH',
    group: 'Camera Angle',
    slide: 5,
    rigMode: 'tripod',
    position: [0, 1.6, 2.6],
    target: [0, 1.5, 0],
    roll: 18,
    focal: 40,
    fStop: 2.8,
    info: {
      what: 'Camera ko horizontal axis par jaan-boojh kar tilt (roll) kiya jata hai.',
      why: 'Uneasiness, confusion, tension aur psychological instability dikhane ke liye.',
      effect: 'Horizon tedha ho jata hai, isliye audience ko lagta hai ki kuch theek nahi hai.',
      position: 'Camera eye level ke paas rakho aur roll ko 15 se 25 degree tak ghumao.',
    },
  },
  {
    id: 'worms-eye',
    title: "Worm's Eye View",
    short: 'WORM',
    group: 'Camera Angle',
    slide: 6,
    rigMode: 'free',
    position: [0.1, 0.1, 1.25],
    target: [0, 1.6, 0],
    focal: 16,
    fStop: 5.6,
    info: {
      what: 'Camera ground ke bahut paas se subject ki taraf upward direction mein shoot karta hai.',
      why: 'Subject ko massive, powerful aur visually dominant dikhane ke liye.',
      effect: 'Subject aasmaan jitna bada lagta hai, perspective extreme aur dramatic ho jata hai.',
      position: 'Camera ko lagbhag zameen par (0.1 m) rakho, wide lens lagao aur strongly upward tilt karo.',
    },
  },
  {
    id: 'birds-eye',
    title: "Bird's Eye View",
    short: 'BIRD',
    group: 'Camera Angle',
    slide: 6,
    rigMode: 'free',
    position: [7, 16, 12],
    target: [0, 0, 0],
    focal: 24,
    fStop: 8,
    info: {
      what: 'Camera bahut high position se ek large area ko aerial perspective mein capture karta hai.',
      why: 'Location, geography aur poore environment ko establish karne ke liye.',
      effect: 'Audience ko poori jagah ka layout samajh aata hai, subject bahut chhota dikhta hai.',
      position: 'Camera ko bahut upar (yahan 16 m) le jao, jaise drone ya crane, aur area ki taraf neeche tilt karo.',
    },
  },
  {
    id: 'ews',
    title: 'Extreme Wide Shot',
    short: 'EWS',
    group: 'Shot Size',
    slide: 8,
    rigMode: 'tripod',
    position: [2.5, 1.8, 24],
    target: [0, 1.6, 0],
    focal: 24,
    fStop: 8,
    info: {
      what: 'Subject frame mein bahut chhota hota hai aur environment dominate karta hai.',
      why: 'Location aur scale establish karne ke liye.',
      effect: 'Audience ko lagta hai ki character ek badi duniya mein akela hai.',
      position: 'Camera ko subject se bahut door (lagbhag 24 m) le jao aur wide lens use karo.',
    },
  },
  {
    id: 'wide',
    title: 'Wide Shot',
    short: 'WS',
    group: 'Shot Size',
    slide: 8,
    rigMode: 'tripod',
    position: [0.2, 1.5, 7.2],
    target: [0, 1.0, 0],
    focal: 35,
    fStop: 5.6,
    info: {
      what: 'Subject ki full body aur uske aas-paas ka environment visible hota hai.',
      why: 'Character ki body language aur surroundings dikhane ke liye.',
      effect: 'Audience character aur location ka relation ek saath samajhti hai.',
      position: 'Camera ko itna door rakho ki sir se pair tak poora subject frame mein aaye (yahan 7 m).',
    },
  },
  {
    id: 'mws',
    title: 'Medium Wide Shot',
    short: 'MWS',
    group: 'Shot Size',
    slide: 9,
    rigMode: 'tripod',
    position: [0.1, 1.5, 4.6],
    target: [0, 1.22, 0],
    focal: 50,
    fStop: 4,
    info: {
      what: 'Subject lagbhag knees ya thighs se upar tak visible hota hai.',
      why: 'Body language aur expressions dono ek saath capture karne ke liye.',
      effect: 'Audience character ke actions aur face dono ko clearly follow kar sakti hai.',
      position: 'Camera ko lagbhag 4.5 m door rakho, 50mm lens ke saath knees se upar frame karo.',
    },
  },
  {
    id: 'ms',
    title: 'Medium Shot',
    short: 'MS',
    group: 'Shot Size',
    slide: 9,
    rigMode: 'tripod',
    position: [0, 1.55, 3.3],
    target: [0, 1.42, 0],
    focal: 50,
    fStop: 2.8,
    info: {
      what: 'Subject generally waist se upar tak visible hota hai.',
      why: 'Dialogue aur natural character interaction dikhane ke liye.',
      effect: 'Audience ko normal conversation distance jaisa comfortable feel hota hai.',
      position: 'Camera ko lagbhag 3.3 m door rakho aur frame waist se upar rakho.',
    },
  },
  {
    id: 'mcu',
    title: 'Medium Close-Up',
    short: 'MCU',
    group: 'Shot Size',
    slide: 10,
    rigMode: 'tripod',
    position: [0, 1.6, 2.4],
    target: [0, 1.56, 0],
    focal: 50,
    fStop: 2,
    info: {
      what: 'Subject generally chest ya shoulders se upar tak visible hota hai.',
      why: 'Facial expressions aur upper-body reactions capture karne ke liye.',
      effect: 'Audience character ke emotions ke kareeb aa jati hai, par body bhi thodi dikhti hai.',
      position: 'Camera ko lagbhag 2.4 m door, eye level par rakho, frame chest se upar.',
    },
  },
  {
    id: 'cu',
    title: 'Close-Up',
    short: 'CU',
    group: 'Shot Size',
    slide: 10,
    rigMode: 'tripod',
    position: [0, 1.65, 2.0],
    target: [0, 1.64, 0],
    focal: 85,
    fStop: 2,
    info: {
      what: 'Subject ka face ya koi important object frame mein prominently visible hota hai.',
      why: 'Emotion, reaction aur important details highlight karne ke liye.',
      effect: 'Audience directly character ki feelings ko mehsoos karti hai.',
      position: 'Camera ko 2 m door rakho aur 85mm lens se sirf face frame karo.',
    },
  },
  {
    id: 'ecu',
    title: 'Extreme Close-Up',
    short: 'ECU',
    group: 'Shot Size',
    slide: 11,
    rigMode: 'tripod',
    position: [0, 1.632, 0.64],
    target: [0, 1.632, 0.09],
    focal: 100,
    fStop: 4,
    info: {
      what: 'Face ya object ki ek extremely chhoti detail frame mein capture hoti hai.',
      why: 'Intense emotion ya critical detail highlight karne ke liye.',
      effect: 'Audience ka poora attention sirf ek detail par lock ho jata hai, tension badh jati hai.',
      position: 'Camera ko aankhon se lagbhag 0.55 m door rakho, long lens (100mm) aur precise focus ke saath.',
    },
  },
  {
    id: 'insert',
    title: 'Insert Shot',
    short: 'INS',
    group: 'Shot Size',
    slide: 11,
    rigMode: 'tripod',
    position: [0.92, 1.2, 0.68],
    target: [0.92, 0.752, 0.38],
    focal: 60,
    fStop: 2.8,
    info: {
      what: 'Story ke liye important kisi specific object ya detail ka focused shot.',
      why: 'Audience ko important information dene ke liye (jaise watch ka time).',
      effect: 'Audience samajh jati hai ki yeh object story mein matter karta hai.',
      position: 'Camera ko table par rakhi pocket watch ke upar-saamne, close distance par rakho.',
    },
  },
  {
    id: 'single',
    title: 'Dirty Single (Restaurant)',
    short: 'DRT',
    group: 'Restaurant Scene',
    scene: 'restaurant',
    slide: 18,
    rigMode: 'tripod',
    position: [0.36, 1.27, 2.22],
    target: [0.02, 1.2, 0.06],
    focal: 40,
    fStop: 2.8,
    info: {
      what: 'Ek main character focus mein hai aur saamne baithe character ka kandha ya sir foreground ke corner mein thoda sa dikhta hai.',
      why: 'Audience ka dhyan ek character par rakhna, aur saath mein yeh bhi batana ki saamne koi baitha hai.',
      effect: 'Foreground ka kandha depth deta hai aur audience ko lagta hai ki woh bhi table par baithi hai.',
      position: 'Camera ko saamne wale actor ke kandhe ke peeche rakho, main actor ke chehre par focus karo.',
    },
  },
  {
    id: 'clean-single',
    title: 'Clean Single (Restaurant)',
    short: 'CLN',
    group: 'Restaurant Scene',
    scene: 'restaurant',
    slide: 18,
    rigMode: 'tripod',
    position: [0.62, 1.22, 1.62],
    target: [0.02, 1.2, 0.06],
    focal: 32,
    fStop: 2.8,
    info: {
      what: 'Frame mein sirf ek character saaf dikhta hai. Foreground mein koi kandha ya sir nahi hota.',
      why: 'Character ke emotion aur reaction ko bina kisi rukawat ke dikhana.',
      effect: 'Frame clean lagta hai aur audience sirf us character ke chehre ko dekhti hai.',
      position: 'Camera ko saamne wale actor ke bagal mein le jao, taaki woh frame se bahar rahe. Same restaurant, same character.',
    },
  },
  {
    id: 'fr-single',
    title: 'Single Shot',
    short: '1',
    group: 'Camera Framing',
    scene: 'event',
    slide: 14,
    rigMode: 'tripod',
    position: [0.12, 1.58, 3.0],
    target: [0, 1.42, 0],
    focal: 35,
    fStop: 2.8,
    info: {
      what: 'Frame mein sirf ek character hota hai. Event mein bhi camera sirf Arjun ko dikhata hai.',
      why: 'Character introduction, dialogue, reaction aur emotional moments ke liye.',
      effect: 'Audience ka poora dhyan ek insaan par jaata hai: wo important ya akela feel hota hai.',
      position: 'Camera eye level par, character ke saamne. Frame mein koi doosra insaan nahi.',
    },
  },
  {
    id: 'two-shot',
    title: 'Two Shot',
    short: '2',
    group: 'Camera Framing',
    scene: 'event',
    slide: 14,
    rigMode: 'tripod',
    position: [0, 1.56, 3.7],
    target: [0, 1.36, 0],
    focal: 35,
    fStop: 2.8,
    info: {
      what: 'Do characters ek hi frame mein hote hain. Arjun aur Meera saath khade baat kar rahe hain.',
      why: 'Conversation, dosti, relationship ya bahas dikhane ke liye.',
      effect: 'Dono ke beech connection ya conflict ek hi frame mein dikhta hai.',
      position: 'Camera thoda peeche, taaki dono characters aaram se frame mein aa jayein.',
    },
  },
  {
    id: 'three-shot',
    title: 'Three Shot',
    short: '3',
    group: 'Camera Framing',
    scene: 'event',
    slide: 15,
    rigMode: 'tripod',
    position: [0, 1.55, 4.5],
    target: [0, 1.32, 0.06],
    focal: 32,
    fStop: 4,
    info: {
      what: 'Teen characters ek frame mein hote hain: teen dost ek saath baat kar rahe hain.',
      why: 'Group conversation, family scene aur team interaction ke liye.',
      effect: 'Group ke andar ka rishta dikhta hai: kaun beech mein hai, kaun side mein.',
      position: 'Camera aur peeche, lens thoda wide (32mm), teeno ke chehre saaf dikhein.',
    },
  },
  {
    id: 'four-shot',
    title: 'Four Shot',
    short: '4',
    group: 'Camera Framing',
    scene: 'event',
    slide: 15,
    rigMode: 'tripod',
    position: [0, 1.55, 5.3],
    target: [0, 1.28, 0.1],
    focal: 30,
    fStop: 4,
    info: {
      what: 'Chaar characters ek frame mein: ek family event par saath khadi hai.',
      why: 'Chhota group, family moment aur teamwork dikhane ke liye.',
      effect: 'Unity aur togetherness feel hoti hai.',
      position: 'Camera aur peeche (lagbhag 5 m), sab log ek line mein frame mein.',
    },
  },
  {
    id: 'five-shot',
    title: 'Five Shot',
    short: '5',
    group: 'Camera Framing',
    scene: 'event',
    slide: 16,
    rigMode: 'tripod',
    position: [0, 1.55, 6.0],
    target: [0, 1.25, 0.15],
    focal: 28,
    fStop: 4,
    info: {
      what: 'Paanch characters ek frame mein: poori team ek saath khadi hai.',
      why: 'Team meeting, group scene aur family interaction ke liye.',
      effect: 'Collective energy aur teamwork ka feel aata hai.',
      position: 'Camera kaafi peeche (6 m) aur wide lens (28mm), paancho log frame mein.',
    },
  },
  {
    id: 'crowd-shot',
    title: 'Crowd Shot',
    short: 'CRW',
    group: 'Camera Framing',
    scene: 'event',
    slide: 16,
    rigMode: 'free',
    position: [6.2, 4.3, 9.6],
    target: [-0.4, 1.0, -2.2],
    focal: 24,
    fStop: 5.6,
    info: {
      what: 'Bahut saare log ek frame mein: event mein stage ke saamne poori bheed.',
      why: 'Concert, rally, celebration ya bade public event ka scale dikhane ke liye.',
      effect: 'Energy, scale aur public atmosphere feel hota hai. Insaan chhote, event bada lagta hai.',
      position: 'Camera bheed ke peeche, upar (lagbhag 4 m) aur wide lens: stage aur bheed dono dikhein.',
    },
  },
  {
    id: 'pov-shot',
    title: 'POV Shot',
    short: 'POV',
    group: 'Camera Framing',
    scene: 'event',
    slide: 17,
    rigMode: 'tripod',
    position: [0.04, 1.64, 1.2],
    target: [0, 1.5, 0],
    focal: 24,
    fStop: 2.8,
    info: {
      what: 'Audience wahi dekhti hai jo character apni aankhon se dekh raha hai. Yahan camera Arjun ki aankhein hai.',
      why: 'Horror, suspense, discovery aur first-person storytelling ke liye.',
      effect: 'Audience khud character ban jaati hai: immersion, curiosity aur tension.',
      position: 'Camera character ki aankhon ki height (1.64 m) par, wahi direction jahan woh dekh raha hai. Arjun khud live view mein nahi dikhta.',
    },
  },
  {
    id: 'fr-ots',
    title: 'Over the Shoulder (OTS)',
    short: 'OTS',
    group: 'Camera Framing',
    scene: 'event',
    slide: 17,
    rigMode: 'tripod',
    position: [0.0, 1.57, 2.2],
    target: [-0.12, 1.56, 0.05],
    focal: 40,
    fStop: 2.8,
    info: {
      what: 'Meera ka kandha aur sir foreground mein hai, aur Arjun focus mein hai.',
      why: 'Conversation, interview aur confrontation ke liye.',
      effect: 'Audience conversation ke andar khadi feel karti hai: perspective aur connection.',
      position: 'Camera Meera ke kandhe ke peeche, kandhe ki height par. Focus saamne wale ke chehre par.',
    },
  },
  {
    id: 'dirty-single',
    title: 'Dirty Single',
    short: 'DRT',
    group: 'Camera Framing',
    scene: 'event',
    slide: 18,
    rigMode: 'tripod',
    position: [0.04, 1.58, 2.25],
    target: [-0.03, 1.57, 0.05],
    focal: 50,
    fStop: 2.8,
    info: {
      what: 'Ek main character focus mein hai, aur doosre character ka thoda sa kandha frame ke corner mein dikhta hai.',
      why: 'Dialogue scene, tension aur emotional baat-cheet ke liye.',
      effect: 'Depth aati hai aur yaad rehta hai ki saamne koi aur bhi hai.',
      position: 'OTS se thoda side aur lens thoda long (50mm): kandha sirf corner mein bache.',
    },
  },
  {
    id: 'fr-clean-single',
    title: 'Clean Single',
    short: 'CLN',
    group: 'Camera Framing',
    scene: 'event',
    slide: 18,
    rigMode: 'tripod',
    position: [0.82, 1.56, 2.0],
    target: [0.02, 1.57, 0.02],
    focal: 50,
    fStop: 2.8,
    info: {
      what: 'Ek character saaf dikhta hai. Foreground mein kisi doosre character ka kandha ya sir nahi.',
      why: 'Solo dialogue, reaction aur emotional moment ke liye.',
      effect: 'Clear focus: audience sirf is chehre ko dekhti hai, koi rukawat nahi.',
      position: 'Camera aur side mein le jao taaki saamne wala character frame se bahar ho jaye. Same jagah, same log.',
    },
  },
];


// ---------------------------------------------------------------------------
// Composition Lab (outdoor park set). The camera aim is solved by the composition controller so the
// subject lands exactly on the lesson's frame position; position/target here are the starting setup.
const comp = (id: string, title: string, short: string, slide: number, position: Vec3, target: Vec3, focal: number, fStop: number, info: Preset['info']): Preset => ({
  id, title, short, group: 'Composition', scene: 'park', slide, rigMode: 'tripod', position, target, focal, fStop, info,
});

PRESETS.push(
  comp('comp-basics', 'Composition Basics', 'BASICS', 20, [0.6, 1.55, 4.6], [0, 1.5, 0], 35, 5.6, {
    what: 'Ek hi park, ek hi Meera: Poor, Balanced aur Cinematic arrangement. Saath mein Shot Size, placement aur background badalne ke examples.',
    why: 'Composition samajhne ka sabse aasaan tarika: same scene ko alag tarah arrange karke dekho ki feel kaise badalti hai.',
    effect: 'Poor frame confuse karta hai, Balanced aaram deta hai, Cinematic kahani jaisa lagta hai.',
    position: 'Neeche strip se arrangement chuno. Camera khud move hota hai, phir tum manually adjust kar sakte ho.',
  }),
  comp('comp-thirds', 'Rule of Thirds', 'THIRDS', 22, [0.3, 1.5, 5.4], [0, 1.5, 0], 40, 4, {
    what: 'Frame ko 3x3 grid mein baanto. Subject ko lines ya 4 intersection points ke paas rakho.',
    why: 'Subject ko center se thoda hatane par frame balanced aur interesting lagta hai.',
    effect: 'Aankhein upper third par, horizon upper ya lower third par: nazar naturally subject par jaati hai.',
    position: 'Grid ON karo. Arrow buttons se subject ko left / right / up / down karo, ya horizon ko upper / lower third par rakho.',
  }),
  comp('comp-center', 'Center vs Off-Center', 'CENTER', 23, [0, 1.5, 4.6], [0, 1.5, 0], 35, 4, {
    what: 'Same character, same camera, same park. Sirf subject ki frame position badalti hai: beech mein ya side mein.',
    why: 'Center = stability, symmetry, power. Off-center = natural look aur environment ke liye jagah.',
    effect: 'Off-center mein right side ka playground bhi kahani ka hissa ban jaata hai.',
    position: 'Center / Off-Center button dabao aur Live Camera View mein farq dekho.',
  }),
  comp('comp-breathing', 'Breathing Space', 'SPACE', 25, [0.15, 1.5, 2.7], [0, 1.55, 0], 50, 2.8, {
    what: 'Character ke aas-paas ki khaali jagah: Headroom (sir ke upar), Look Room (dekhne ki direction), Lead Room (chalne ki direction).',
    why: 'Sahi jagah frame ko comfortable banati hai; kam ya zyada jagah uncomfortable feel deti hai.',
    effect: 'Guide lines live view mein batati hain ki jagah Too Little, Good ya Too Much hai.',
    position: 'Headroom, Look Room, Lead Room chuno, phir More / Less space buttons se adjust karo.',
  }),
  comp('comp-lines', 'Leading Lines', 'LINES', 26, [-0.9, 1.4, -10.6], [1.6, 1.5, -15.9], 28, 8, {
    what: 'Aisi lines jo audience ki nazar ko subject tak le jaati hain: Horizontal, Vertical, Diagonal, Curved aur Converging.',
    why: 'Lines nazar ko guide karti hain aur har type ki apni feeling hoti hai.',
    effect: 'Lake horizon = shaanti, pillars = power, seedhiyaan = energy, path = softness, railway = depth.',
    position: 'Line type chuno. Camera us jagah jaata hai aur orange guide lines live view mein dikhti hain.',
  }),
  comp('comp-depth', 'Visual Depth', 'DEPTH', 31, [0.35, 1.45, 4.9], [0, 1.5, 0], 40, 4, {
    what: 'Frame mein teen layers: Foreground (flowers), Midground (Meera), Background (gazebo, trees, lake).',
    why: 'Layers se flat image mein bhi distance aur 3D feel aata hai.',
    effect: 'Paas wala foreground blur, Meera sharp, aur door ka background halka soft: aankh depth mehsoos karti hai.',
    position: 'Foreground / Midground / Background select karo, uski camera se doori dekho aur Forward / Back se move karo.',
  }),
  comp('comp-fourth', 'Fourth Wall', 'WALL', 32, [0.1, 1.52, 3.7], [0.05, 1.45, 0], 35, 4, {
    what: 'Characters aur audience ke beech ek imaginary deewar. Workspace mein orange transparent wall dikhti hai.',
    why: 'Normal scene mein characters camera ko ignore karte hain. Fourth Wall Break mein woh seedha camera se baat karte hain.',
    effect: 'Maintained = audience chhupke dekh rahi hai. Broken = character audience se direct connect karta hai.',
    position: 'Maintained / Broken button dabao. Meera Arjun se mudkar camera ki taraf dekhti hai.',
  }),
  comp('comp-story', 'Visual Storytelling', 'STORY', 34, [2.4, 2.3, 4.2], [-3.2, 1.1, -4.6], 24, 8, {
    what: 'Ek hi situation: Meera bench par akeli kisi ka wait kar rahi hai. Char treatments: Loneliness, Anxiety, Hope, Peace.',
    why: 'Composition, space, lines aur light milkar audience ko emotion feel karwaate hain.',
    effect: 'Same scene, alag arrangement: akelapan, ghabrahat, umeed ya shaanti.',
    position: 'Treatment chuno. Camera, framing aur light teeno badalte hain.',
  }),
);

// ---------------------------------------------------------------------------
// Camera Movement Lab (park set). The movement controller (state/moves.ts) animates these; the
// position / target here are the first frame of the first variant.
PRESETS.push(
  ...MOVES.map((m): Preset => {
    const s0 = m.sample(0, m.variants[0].id);
    const c = MOVE_INFO[m.id];
    return {
      id: m.id, title: m.title, short: m.short, group: 'Camera Movement', scene: 'park', slide: c.slide,
      rigMode: m.equip === 'tripod' ? 'tripod' : 'free', position: s0.pos, target: s0.target, focal: s0.focal, fStop: s0.fStop,
      info: { what: c.what, why: c.why, effect: c.effect, position: c.lab },
    };
  }),
);

export const PRESET_MAP: Record<string, Preset> = Object.fromEntries(PRESETS.map((p) => [p.id, p]));

// Neutral "reset" position: a calm eye-level setup.
export const NEUTRAL = {
  rigMode: 'tripod' as const,
  position: [0.6, 1.6, 3.6] as Vec3,
  target: [0, 1.4, 0] as Vec3,
  focal: 35,
  fStop: 4,
};

/** Set shown for a preset (no preset = studio). */
export const sceneOf = (id: string | null) => (id && PRESET_MAP[id]?.scene) || 'studio';
/** Presets that need the second actor on set (studio + restaurant). */
export const needsSecondActor = (id: string | null) => id === 'ots' || sceneOf(id) === 'restaurant';
