import type { ArmorSetBonus } from '../types/destiny.ts';

// Complete Bungie DestinyEquipableItemSetDefinition catalog (synced live via /api/destiny/armor-sets when manifest loads)
export const ARMOR_SETS_CATALOG: ArmorSetBonus[] = [
  {
    "setHash": "894715166",
    "setName": "AION Adapter",
    "twoPieceName": "Force Absorption",
    "twoPieceDesc": "Final blows with a Rocket Launcher, Grenade Launcher, or micro-missile temporarily decrease incoming area-of-effect damage.",
    "fourPieceName": "Reactive Shock",
    "fourPieceDesc": "When Force Absorption is active, taking melee damage causes you to emit a disorienting burst once."
  },
  {
    "setHash": "1223381128",
    "setName": "AION Renewal",
    "twoPieceName": "Force Converter",
    "twoPieceDesc": "After a final blow with a Rocket Launcher, Grenade Launcher, or micro-missile, sprint for a short time to gain Speed Booster.",
    "fourPieceName": "Reactive Booster",
    "fourPieceDesc": "Once per activation of Force Converter, sprinting while at critical health, being suspended, or being slowed by a Stasis effect will immediately grant Speed Booster for a short duration."
  },
  {
    "setHash": "1439803506",
    "setName": "Apostate's Blade",
    "twoPieceName": "Regenerative Threshold",
    "twoPieceDesc": "Performing a finisher stores power. The next time your shields are broken, consume stored power to immediately heal and start health regeneration.",
    "fourPieceName": "Melee Conduction",
    "fourPieceDesc": "While you have Radiant, Restoration, or Cure, your melee hits release a burst that will scorch the target."
  },
  {
    "setHash": "741162535",
    "setName": "Atheon's Memory",
    "twoPieceName": "Radiolaria Breach",
    "twoPieceDesc": "After picking up an Orb of Power, the next time your shields are broken, gain a bonus to Health stat for a short duration and release a burst of radiolaria around you.",
    "fourPieceName": "Collective Power",
    "fourPieceDesc": "While you have a subclass buff, dealing sustained damage creates an Orb of Power."
  },
  {
    "setHash": "1083114430",
    "setName": "Bushido",
    "twoPieceName": "Iaido",
    "twoPieceDesc": "Final blows with freshly drawn or reloaded weapons heal you.",
    "fourPieceName": "Unfaltering Focus",
    "fourPieceDesc": "Bow, Shotgun, or Sword final blows temporarily reduce incoming damage. Damaging targets with those weapons extends the effect."
  },
  {
    "setHash": "2032049849",
    "setName": "Circuit",
    "twoPieceName": "Revving Up",
    "twoPieceDesc": "Fast movement builds up a charge that gradually increases your health regeneration speed. Once you are Fully Revved, sprinting grants Speed Booster.",
    "fourPieceName": "Dielectric Drift",
    "fourPieceDesc": "Sliding while Speed Booster is active jolts combatants in front of you."
  },
  {
    "setHash": "1490136267",
    "setName": "CODA",
    "twoPieceName": "Between Poles",
    "twoPieceDesc": "Final blows with Light weapons grants stacks of Light Polarity, which grants Grenade stat. Final blows with Darkness or Kinetic weapons grants stacks of Dark Polarity, which grants stacks of Melee stat.",
    "fourPieceName": "So Very Thin",
    "fourPieceDesc": "Final blows with Light weapons grants additional grenade energy. Final blows with Dark or Kinetic weapons grants additional melee energy. Rapid final blows that alternate between Light and Darkness grant a short period of damage resistance."
  },
  {
    "setHash": "1007956300",
    "setName": "Collective Psyche",
    "twoPieceName": "Accretion",
    "twoPieceDesc": "Picking up an ammo brick gives you a stacking bonus to weapon swap and stow speeds until you die.",
    "fourPieceName": "Doppler Effect",
    "fourPieceDesc": "Suspend, unravel, and sever effects applied to targets, and radiant and restoration effects applied to you have increased duration."
  },
  {
    "setHash": "2620550053",
    "setName": "Crota's Memory",
    "twoPieceName": "Cursed Fist",
    "twoPieceDesc": "Melee final blows trigger a Cursed Thrall explosion.",
    "fourPieceName": "Power of the Son",
    "fourPieceDesc": "Being in combat for a duration grants progressively more flinch resistance and damage resistance versus combatants."
  },
  {
    "setHash": "742845781",
    "setName": "Cruel Electrum",
    "twoPieceName": "Primary Survivor",
    "twoPieceDesc": "When an ally is defeated, Primary ammo weapons gain increased handling, reload speed, target acquisition, and reduced flinch. Bonus increases when multiple allies are dead at the same time or when you are running solo.",
    "fourPieceName": "Primary Phantom",
    "fourPieceDesc": "Final blows with Primary ammo weapons remove you from radar for a short time. Drawing a weapon that does not use Primary ammo will immediately end this effect."
  },
  {
    "setHash": "3090557911",
    "setName": "Crystocrene",
    "twoPieceName": "Resupply",
    "twoPieceDesc": "After being out of combat for a moderate duration, your next final blow grants additional ammo progress and creates an Orb of Power.",
    "fourPieceName": "From the Storm",
    "fourPieceDesc": "After being out of combat for a moderate duration, slowly gain Frost Armor until you reenter combat."
  },
  {
    "setHash": "1790308978",
    "setName": "Cyberserpent Null",
    "twoPieceName": "Adrenal Rush",
    "twoPieceDesc": "Sprinting for a short time grants a period of improved reload speed and handling. Final blows extend this period.",
    "fourPieceName": "Bountiful Munitions",
    "fourPieceDesc": "While Adrenal Rush is active, final blows grant Special Ammo progress. Final Blows against powerful combatants, Guardians, and Taken grants additional progress."
  },
  {
    "setHash": "1658353742",
    "setName": "Dark Age",
    "twoPieceName": "Taking Initiative",
    "twoPieceDesc": "Hitting combatants with melee attacks or Sword strikes grants a stack of Initiative, giving bonus handling and reload. Stacks decay slowly over time.",
    "fourPieceName": "Healing Initiative",
    "fourPieceDesc": "While you have Initiative, using your class ability creates a stationary healing aura. The aura gains increased healing based on the number of Initiative stacks."
  },
  {
    "setHash": "1557540933",
    "setName": "Deep Explorer",
    "twoPieceName": "Built Bitter",
    "twoPieceDesc": "Taking damage increases the reload speed of your equipped weapon until it is stowed. Taking more damage increases the effect.",
    "fourPieceName": "Bittersweet",
    "fourPieceDesc": "When you stow a weapon, restore health based on the number of Built Bitter stacks lost."
  },
  {
    "setHash": "2947197258",
    "setName": "Disaster Corps Set",
    "twoPieceName": "Pleas Heard",
    "twoPieceDesc": "Reloading an Auto Rifle, Scout Rifle, or Sidearm after a final blow slowly restores health until you reenter combat.",
    "fourPieceName": "Magnificent Duty",
    "fourPieceDesc": "When you reach critical health or heal an ally at critical health, Auto Rifles, Scout Rifles, and Sidearms gain a period of increased range, stability, and reload speed."
  },
  {
    "setHash": "2250480800",
    "setName": "Dreambane",
    "twoPieceName": "Nightmarish Power",
    "twoPieceDesc": "Final blows to a challenging combatant or higher-ranked target grant Unstable Essence. When you have Unstable Essence, you receive grenade and melee stat bonuses.",
    "fourPieceName": "Nightmarish Resilience",
    "fourPieceDesc": "When you have Unstable Essence, rapid weapon damage or final blows heal you and begin health regeneration."
  },
  {
    "setHash": "2461275960",
    "setName": "Eutechnology",
    "twoPieceName": "Gift of the Ley Lines",
    "twoPieceDesc": "Rapidly defeating combatants with Void energy spawns a Void breach.",
    "fourPieceName": "Techeun's Foresight",
    "fourPieceDesc": "After collecting a Void breach, your next final blow with a Void weapon triggers a detonation. The detonation is more powerful if it is triggered quickly after collecting a Void breach."
  },
  {
    "setHash": "3120219904",
    "setName": "Exodus Down",
    "twoPieceName": "Emergency Electromagnet",
    "twoPieceDesc": "When your shields become broken, collect all nearby Orbs of Power and ammo bricks.",
    "fourPieceName": "Repurposed Charge",
    "fourPieceDesc": "Whenever you gain, lose, or spend an Armor Charge, heal and gain damage reduction for a short time. This effect scales with the amount of Armor Charge gained, lost, or spent."
  },
  {
    "setHash": "3734029045",
    "setName": "Ferropotent",
    "twoPieceName": "Rapid Repair",
    "twoPieceDesc": "When your shields begin to regenerate, you gain flinch resistance and damage resistance for a short time.",
    "fourPieceName": "Built from Scratch",
    "fourPieceDesc": "While your reserves are low, combatant final blows with weapons provide additional ammo progress based on their ammo type. Primary ammo weapons boost Special ammo progress, and Special ammo weapons boost Heavy ammo progress."
  },
  {
    "setHash": "1625535837",
    "setName": "First Ascent",
    "twoPieceName": "Stack 'Em Up",
    "twoPieceDesc": "Defeating targets with unique elemental damage grants a stacking bonus to Transcendence energy gains while Transcendence is inactive.",
    "fourPieceName": "Burn 'Em Down",
    "fourPieceDesc": "While Transcendence is active, using your grenade ability consumes all stacks of Stack 'Em Up to grant an escalating amount of grenade energy."
  },
  {
    "setHash": "3656317458",
    "setName": "Flain",
    "twoPieceName": "Sinew Stitching",
    "twoPieceDesc": "Taking damage from combatants sometimes spawns a Threadling.",
    "fourPieceName": "Knit Together",
    "fourPieceDesc": "For a short time after your shields break, your next several Threadling hits restore health."
  },
  {
    "setHash": "673904900",
    "setName": "Great Hunt",
    "twoPieceName": "Taken Barrier",
    "twoPieceDesc": "Grenade final blows temporarily reduce incoming damage.",
    "fourPieceName": "Taken Armaments",
    "fourPieceDesc": "Grenade final blows grant additional Heavy ammo progress."
  },
  {
    "setHash": "1777208707",
    "setName": "Iron Battalion Set",
    "twoPieceName": "Primary Honing",
    "twoPieceDesc": "Increases handling and reload speed for Primary ammo weapons. Primary ammo weapons gain increased damage against non-boss combatants based on your Weapons stat.",
    "fourPieceName": "Supercyclical",
    "fourPieceDesc": "Final blows while your Super is active refund Super energy when it ends."
  },
  {
    "setHash": "305966751",
    "setName": "Iron Panoply Set",
    "twoPieceName": "Vigilant Watch",
    "twoPieceDesc": "As your health gets lower, your weapons gain increased stability and handling. Weapon final blows while your shields are depleted heal you.",
    "fourPieceName": "Iron Conviction",
    "fourPieceDesc": "When your shields become broken, you gain increased ammo generation, flinch resistance, and damage resistance against nearby combatants for a short time. Final blows extend this effect."
  },
  {
    "setHash": "640349758",
    "setName": "Kentarch 3",
    "twoPieceName": "Network Admin",
    "twoPieceDesc": "Being near allies creates a relay network that gives the wearer improved handling and reload speed. Being near other allied Network Admins additionally grants the wearer a bonus to Health stat.",
    "fourPieceName": "Network Upload",
    "fourPieceDesc": "Weapon final blows grant the wearer and nearby allies melee energy."
  },
  {
    "setHash": "3252452908",
    "setName": "Last Discipline",
    "twoPieceName": "Terminal Velocity",
    "twoPieceDesc": "Final blows with primary ammo weapons grant your primary ammo weapons temporarily increased reload speed.",
    "fourPieceName": "Power Loader",
    "fourPieceDesc": "Picking up an Orb of Power grants Special ammo progress."
  },
  {
    "setHash": "774717709",
    "setName": "Legacy's Oath",
    "twoPieceName": "Augmented Servos",
    "twoPieceDesc": "Powered melees release an additional disorienting pulse when used to defeat a target.",
    "fourPieceName": "God-like Judgment",
    "fourPieceDesc": "When your shields are broken by a combatant, or upon casting your Super, release a swarm of heat seeking micro-missiles."
  },
  {
    "setHash": "499993704",
    "setName": "Luminopotent",
    "twoPieceName": "Ionic Overclock",
    "twoPieceDesc": "While amplified, your Fusion Rifles, Linear Fusion Rifles, and Heat weapons gain increased handling, reload, and vent speeds.",
    "fourPieceName": "Shock and Clear",
    "fourPieceDesc": "Final blows with Jolt or against jolted combatants create Ionic Traces."
  },
  {
    "setHash": "3737690559",
    "setName": "Lustrous",
    "twoPieceName": "Photogalvanic",
    "twoPieceDesc": "Receiving healing temporarily grants your Solar weapons increased flinch resistance, handling, and reload speed.",
    "fourPieceName": "Cauterize",
    "fourPieceDesc": "Rapid Solar final blows heal you."
  },
  {
    "setHash": "2132906400",
    "setName": "New Demotic",
    "twoPieceName": "Paroli",
    "twoPieceDesc": "Primary ammo weapons gain a bonus to flinch resistance after sliding.",
    "fourPieceName": "Martingale",
    "fourPieceDesc": "Your weapons gain a temporary increase to handling and aim-down-sights speed when an ally is defeated or you revive an ally."
  },
  {
    "setHash": "2586994783",
    "setName": "Nezarec's Nightmare",
    "twoPieceName": "Bad Dreams",
    "twoPieceDesc": "Final blows versus subclass-debuffed targets have an escalating chance to spawn an Orb of Power.",
    "fourPieceName": "Dream-Devourer",
    "fourPieceDesc": "Performing a finisher versus a powerful combatant grants Devour. While you have Devour, gain damage resistance versus combatants."
  },
  {
    "setHash": "305091568",
    "setName": "Oryx's Memory",
    "twoPieceName": "Iron Sharpens Iron",
    "twoPieceDesc": "Final blows on Guardians and powerful combatants generate additional ammo progress.",
    "fourPieceName": "Ascendant Escape",
    "fourPieceDesc": "After a final blow on a powerful combatant, the next time your shields are broken, you become invisible."
  },
  {
    "setHash": "2386215115",
    "setName": "Pantheos Resplendent",
    "twoPieceName": "Well Prepared",
    "twoPieceDesc": "Picking up ammo grants Armor Charge. Grants a bonus to Health stat per Armor Charge you have.",
    "fourPieceName": "Down the Line",
    "fourPieceDesc": "Sustained damage on minibosses, Champions, and bosses increases weapon damage versus base and powerful combatants. Weapon final blows consume one stack each."
  },
  {
    "setHash": "2618364783",
    "setName": "Per Audacia",
    "twoPieceName": "Primary Chain",
    "twoPieceDesc": "Primary ammo weapon final blows grant a stacking bonus to mobility and Primary weapon range and handling until you are defeated.",
    "fourPieceName": "Sublime Transit",
    "fourPieceDesc": "Increases mobility and grants enhanced sprint speed and slide distance."
  },
  {
    "setHash": "2687807560",
    "setName": "Promised",
    "twoPieceName": "Stable Resonance",
    "twoPieceDesc": "Defeating a powerful combatant generates Stable Resonance, which grants damage resistance and increased weapon damage for the duration.",
    "fourPieceName": "Resonance Redirection",
    "fourPieceDesc": "While you have Stable Resonance, continued weapon damage occasionally generates a resonance burst that damages and exhausts targets."
  },
  {
    "setHash": "338646742",
    "setName": "Resonant Fury",
    "twoPieceName": "Resonant Plating",
    "twoPieceDesc": "Your health begins regenerating immediately after taking melee damage from a powerful combatant.",
    "fourPieceName": "Siphoning Touch",
    "fourPieceDesc": "Gain stacks of Siphoning Touch for weapon or Glaive melee hits. Switching weapons heals you and consumes all stacks."
  },
  {
    "setHash": "428813981",
    "setName": "Reverie Dawn",
    "twoPieceName": "A Wish for Protection",
    "twoPieceDesc": "Taking significant damage in a short time generates a Protective Wish that makes it harder for combatants to hit you, and grants increased reload speed and flinch resistance.",
    "fourPieceName": "A Wish Fulfilled",
    "fourPieceDesc": "When the Protective Wish expires, it cures you. Rapid final blows prematurely end the Protective Wish."
  },
  {
    "setHash": "4222859846",
    "setName": "Sage Protector",
    "twoPieceName": "Combat Meditation",
    "twoPieceDesc": "Sword hits return grenade and class energy. Bonus energy is granted if Blade Focus is active.",
    "fourPieceName": "Blade Focus",
    "fourPieceDesc": "Briefly guard with a Sword to ready Blade Focus. While Blade Focus is readied, hitting a target with your sword increases Sword damage and lunge distance for a moderate duration."
  },
  {
    "setHash": "222121557",
    "setName": "Seventh Seraph",
    "twoPieceName": "Rasputin's Wrath",
    "twoPieceDesc": "Final blows with area-of-effect damage, Solar abilities, Seventh Seraph weapons, or IKELOS weapons grant Warmind Charges. Each stack of Warmind Charge increases your Weapons and Grenade stats.",
    "fourPieceName": "Rasputin's Reprisal",
    "fourPieceDesc": "While you have Warmind Charges, defeating powerful combatants, destroying a construct, or destroying a Tangle releases a Solar detonation that damages combatants and heals allies. Constructs include barricades, turrets, Stasis crystals, and other objects created in the field."
  },
  {
    "setHash": "2839368623",
    "setName": "Shrewd Survivor",
    "twoPieceName": "Reflex Action",
    "twoPieceDesc": "Swapping to a Heat weapon, Submachine Gun, or Hand Cannon grants a short period of increased handling and accuracy. This effect is extended by dealing damage with that weapon.",
    "fourPieceName": "Hotshot",
    "fourPieceDesc": "Dealing final blows while Reflex Action is active grants a bonus to weapon stat and increases stability, reload, and aim assist for Heat weapons, Submachine Guns, and Hand Cannons for a moderate duration."
  },
  {
    "setHash": "2751989785",
    "setName": "Smoke Jumper Set",
    "twoPieceName": "Ride Together, Die Together",
    "twoPieceDesc": "When you pick up an Orb of Power, gain a brief period of rapidly decaying damage reduction.",
    "fourPieceName": "Too Old for This",
    "fourPieceDesc": "Defeating a powerful combatant with a finisher grants you Special ammo progress and replenishes a small amount of health."
  },
  {
    "setHash": "3639539903",
    "setName": "Spacewalk",
    "twoPieceName": "Augmented Armaments",
    "twoPieceDesc": "Primary ammo weapons deal increased damage to disoriented combatants.",
    "fourPieceName": "Augmented Explosives",
    "fourPieceDesc": "Your grenade abilities release an additional disorienting pulse shortly after detonating."
  },
  {
    "setHash": "2391762223",
    "setName": "Swordmaster",
    "twoPieceName": "Balestra",
    "twoPieceDesc": "Damaging a target with a Sword, Glaive, or any melee attack exhausts them. Exhausted targets deal reduced outgoing damage.",
    "fourPieceName": "Stesso Tempo",
    "fourPieceDesc": "Blocking attacks with a Sword or Glaive grants a short period of damage resistance against targets when you next drop your guard."
  },
  {
    "setHash": "1624798568",
    "setName": "Taken King",
    "twoPieceName": "The Ceremony",
    "twoPieceDesc": "Finishing combatants or reviving allies initiates a Lucent Hive ritual. While the ritual is active, gain increased Super stat.",
    "fourPieceName": "Lucent Swarm",
    "fourPieceDesc": "Collecting Orbs of Power extends the Ceremony. While it is active, ability final blows occasionally spawn allied Arc moths."
  },
  {
    "setHash": "1339137760",
    "setName": "Techeun's Regalia",
    "twoPieceName": "Queensfoil Rush",
    "twoPieceDesc": "Gain a powerful overshield while performing your finisher. When you finish a target, release a slowing burst around you.",
    "fourPieceName": "Truth to Power",
    "fourPieceDesc": "Gain increasing damage resistance when you deal damage or land final blows. Finishers grant accelerated progress. At max stacks, the recharge rate of your abilities is also increased."
  },
  {
    "setHash": "239346083",
    "setName": "Techsec",
    "twoPieceName": "Wrecker",
    "twoPieceDesc": "You deal significantly increased Kinetic damage to combatant shields, overshields, vehicles, and constructs. Constructs include barricades, turrets, Stasis crystals, and other objects created in the field.",
    "fourPieceName": "Concussive Rounds",
    "fourPieceDesc": "Defeating powerful combatants or breaking a combatant shield with Kinetic damage releases a disorienting Kinetic shockwave."
  },
  {
    "setHash": "2151917545",
    "setName": "Thriving Survivor",
    "twoPieceName": "Opening Act",
    "twoPieceDesc": "Final blows with grenades grant Heat weapons bonus stability and vent speed and grant Primary ammo weapons bonus stability and reload speed.",
    "fourPieceName": "Room Clearing",
    "fourPieceDesc": "Multiple final blows with Heat weapons or Primary ammo weapons grant bonuses to weapon and grenade stats and increased ammo generation for Heat weapons and Primary ammo weapons."
  },
  {
    "setHash": "3283637820",
    "setName": "Thunderhead",
    "twoPieceName": "License to Thrill",
    "twoPieceDesc": "Activating your grenade or the Nanotech Tracer Missiles Origin Trait provides stacking resistance to incoming damage at point-blank range.",
    "fourPieceName": "Lethal Weave",
    "fourPieceDesc": "Defeating an unraveled combatant grants grenade ability energy. If you have max grenade energy, you are granted Special ammo meter progress instead."
  },
  {
    "setHash": "1523985791",
    "setName": "TM Custom",
    "twoPieceName": "Old Martian Diplomacy",
    "twoPieceDesc": "Stowing a weapon after defeating a powerful combatant or a Guardian heals you a small amount and disorients nearby combatants.",
    "fourPieceName": "High Noon",
    "fourPieceDesc": "Freshly drawn weapons deal increased precision damage to combatants for a short period. Weapons with the Tex Balanced Stock Origin Trait equipped or Exotics manufactured by the Tex Mechanica Foundry gain further increased benefits."
  },
  {
    "setHash": "50540439",
    "setName": "Triumphal Anthem",
    "twoPieceName": "Scoot to Loot",
    "twoPieceDesc": "Sliding collects nearby ammo and temporarily grants enhanced reload speed and handling to your weapons.",
    "fourPieceName": "Shoot to Scoot",
    "fourPieceDesc": "Dealing damage with your weapons temporarily grants enhanced sliding. Sliding provides damage resistance."
  },
  {
    "setHash": "3259216565",
    "setName": "Twofold Crown",
    "twoPieceName": "Crook and Flail",
    "twoPieceDesc": "Picking up an ammo brick heals you.",
    "fourPieceName": "Gift of Sight",
    "fourPieceDesc": "Final blows with Primary ammo weapons grant you briefly increased radar resolution."
  },
  {
    "setHash": "2481896422",
    "setName": "Veritas",
    "twoPieceName": "Lucent Transmutation",
    "twoPieceDesc": "Performing a finisher on a combatant, or landing successive powered melee final blows, generates an Elemental pickup based on your Light subclass.",
    "fourPieceName": "Lucent Tithes",
    "fourPieceDesc": "Performing a finisher on powerful combatants heals you and generates loyal Void moths."
  },
  {
    "setHash": "2450108908",
    "setName": "Wayward Psyche Set",
    "twoPieceName": "Special Relativity",
    "twoPieceDesc": "Picking up ammo reloads stowed Special weapons from reserves.",
    "fourPieceName": "Superluminal Motion",
    "fourPieceDesc": "After dealing damage with your Super, health and shields regenerate over time while you are in motion. Additional Super damage refreshes this effect."
  },
  {
    "setHash": "2258577662",
    "setName": "Wild Anthem",
    "twoPieceName": "Fanfare",
    "twoPieceDesc": "Gain increased reload speed for the bottom half of your equipped weapon's magazine.",
    "fourPieceName": "Suros Harmony",
    "fourPieceDesc": "Reloading a weapon grants it a bonus to handling and reduces incoming flinch for a short time. Weapons with the SUROS Synergy Origin Trait are granted increased range instead."
  },
  {
    "setHash": "2554324129",
    "setName": "Wildwood",
    "twoPieceName": "Watchtower",
    "twoPieceDesc": "Precision final blows while aiming down sights grant damage resistance until you stop aiming down sights.",
    "fourPieceName": "Field Expertise",
    "fourPieceDesc": "Precision final blows with any weapon grant a stacking bonus to reload speed, target acquisition, and weapon damage against non-boss combatants for a short duration. Weapon final blows with non-precision direct hits end this effect early."
  },
  {
    "setHash": "1507061013",
    "setName": "Yearning Echo",
    "twoPieceName": "Untold Greed",
    "twoPieceDesc": "Picking up ammo, Orbs of Power, Elemental pickups, or destroying a Strand Tangle grants stacks of Untold Greed, slightly reducing damage taken and providing reload speed to equipped weapons. When your shields are broken, some stacks are lost.",
    "fourPieceName": "Overflowing Coffers",
    "fourPieceDesc": "While you have stacks of Untold Greed, Orbs of Power and Elemental pickups provide more of their respective energy, and Strand Tangles deal increased damage. When your shields are broken, all stacks are converted into a fountain of Orbs of Power."
  }
];
