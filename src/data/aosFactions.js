export const AOS_FACTIONS = [
  { group: 'Order', factions: [
    'Stormcast Eternals',
    'Cities of Sigmar',
    'Daughters of Khaine',
    'Fyreslayers',
    'Idoneth Deepkin',
    'Kharadron Overlords',
    'Lumineth Realm-lords',
    'Seraphon',
    'Sylvaneth',
  ]},
  { group: 'Chaos', factions: [
    'Beasts of Chaos',
    'Blades of Khorne',
    'Disciples of Tzeentch',
    'Hedonites of Slaanesh',
    'Maggotkin of Nurgle',
    'Skaventide',
    'Slaves to Darkness',
    'Legion of the First Prince',
  ]},
  { group: 'Death', factions: [
    'Flesh-eater Courts',
    'Nighthaunt',
    'Ossiarch Bonereapers',
    'Soulblight Gravelords',
  ]},
  { group: 'Destruction', factions: [
    'Gloomspite Gitz',
    'Orruk Warclans',
    'Sons of Behemat',
    'Ogor Mawtribes',
  ]},
]

export const FLAT_FACTIONS = AOS_FACTIONS.flatMap(g => g.factions).sort()
