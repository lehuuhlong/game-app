/**
 * English word list for Keystroke Comet, grouped by approximate CEFR level (A1 -> C2).
 * Curated for this game: family-friendly, lowercase a–z only.
 */

import type { WordList } from './index';

const words = (block: string) =>
  block
    .split(/\s+/)
    .filter(Boolean)
    .map((text) => ({ text }));

export const EN_WORDS: WordList = {
  a1: words(`
    am an arm art bag ball bed big bike bird blue boat body book box boy bread brother bus
    cake car cat chair city coat cold cook cow cup day desk dog door duck ear eat egg eye face
    farm fish five flag food foot fork frog game gift girl good green hand happy hat home horse
    hot house ice jam juice key kite lamp leg lemon lion milk moon name nose orange park pen
    pig pink rain red ring road room run sea shoe shop sing sister sky small snow sock sun
    swim table tea tree van water week window yellow zoo
  `),
  a2: words(`
    autumn bakery beach bottle bridge camera candle castle cheese circle cloud coffee comb
    corner cousin dance dinner doctor dream engine evening forest garden guitar hammer
    helmet holiday honey island jacket jungle kettle kitchen ladder lake letter library lunch
    market metal minute mirror monkey morning museum music needle number ocean office
    orchard pancake parrot pepper picnic pillow pirate planet pocket puzzle rabbit river
    rocket salad sandwich school season shadow silver spoon station summer sweater ticket
    tiger tomato tunnel turtle uncle village violin wallet winter yogurt
  `),
  b1: words(`
    adventure ancient balance balloon battery blanket business cabinet calendar captain
    careful celebrate century chemistry climate collect comfort compass costume crystal
    culture customer dentist describe diamond dolphin elephant energy evidence excited
    explore factory feather festival fortune gallery giraffe glacier harvest helpful
    history horizon imagine interview journey kingdom knowledge language lantern laughter
    machine magazine medicine message mountain mystery natural neighbor notebook opinion
    painting passenger penguin perfume pilot practice program pyramid question rainbow
    recipe science shoulder signal soldier spider stadium stomach suitcase surprise
    thunder tornado traffic treasure umbrella universe vacation volcano weather whistle
  `),
  b2: words(`
    abundant accurate achievement admiration agriculture ambition analysis apparatus
    architect astronomy attitude authentic boundary brilliant calculate campaign category
    ceremony challenge character circulate colleague commitment community compromise
    confident consequence construct contribute curiosity democracy demonstrate determine
    distinguish efficient element emphasize encourage enormous environment equipment
    estimate evaluate exaggerate expedition familiar fascinate flexible frequency generous
    gradual guarantee identity illustrate immense influence innovation investigate
    landscape magnitude manuscript negotiate objective obstacle opportunity orchestra
    perspective phenomenon portfolio precious priority property publication recommend
    reluctant resource satellite significant strategy sufficient telescope temperature
    transform tremendous vocabulary
  `),
  c1: words(`
    abstraction accelerate accommodate acknowledge adaptation advocate allocate ambiguous
    analogy anticipate articulate assertion benevolent breakthrough catalyst coherent
    collaborate commemorate comprehensive conscientious consensus contemplate conventional
    credibility culminate deliberate diligent discrepancy disseminate elaborate eloquent
    empirical endeavor enhance equilibrium exemplify extraordinary facilitate feasible
    formidable fundamental hypothesis implication incentive inevitable ingenious inherent
    integrity intricate intuitive meticulous momentum notwithstanding paradigm perpetual
    persevere pragmatic precedent proficient prominent proportion reconcile resilient
    rigorous scrutiny simultaneous sophisticated spontaneous substantial sustainable
    threshold tranquil unprecedented versatile vigorous
  `),
  c2: words(`
    acquiesce alacrity ameliorate anachronism antithesis apocryphal assiduous
    circumlocution circumspect cognizant commensurate conflagration conundrum
    corroborate deleterious delineate denouement dichotomy disingenuous ebullient
    efficacious effervescent egregious enigmatic ephemeral equanimity equivocal
    esoteric exacerbate exculpate extemporaneous fastidious gregarious idiosyncrasy
    ignominious imperturbable impetuous incontrovertible indefatigable ineffable
    inexorable insouciant intransigent juxtaposition labyrinthine loquacious
    magnanimous mellifluous munificent nonchalant obfuscate obsequious omnipotent
    onomatopoeia ostentatious palimpsest paradoxical perfunctory perspicacious
    precipitous propensity quintessential recalcitrant sagacious serendipity
    surreptitious ubiquitous unequivocal verisimilitude vicissitude zealous
  `),
};
