export const fr = {
  'app.tagline': 'Les prénoms en France depuis 1900',
  'lang.label': 'Langue',
  'search.label': 'Rechercher un prénom',
  'search.placeholder': 'Tapez un prénom…',
  'search.suggestions': 'Suggestions',
  'chart.total': 'Total',
  'chart.label': 'Naissances par année du prénom {name}',
  'chart.tooltip': '{year} : {count} naissances',
  'sex.F': 'Filles',
  'sex.M': 'Garçons',
  'color.F': 'rose',
  'color.M': 'bleu',
  'figures.year': 'année du pic',
  'figures.count': 'naissances cette année-là',
  'share.button': 'Partager la carte',
  'share.text': 'Le prénom {name} en France depuis 1900',
  'error.notFound': "Aucun résultat pour « {query} ». Ce prénom est peut-être trop rare pour être publié par l'INSEE.",
  'error.network': 'Impossible de charger les données. Vérifiez votre connexion et réessayez.',
  'note.insee':
    "Les années absentes des données de l'INSEE (prénom trop rare cette année-là) sont affichées à 0. Effectifs arrondis à 5 près par l'INSEE.",
  source: 'Source : INSEE',
  'headline.flip': 'Le prénom {name} est passé du {from} au {to} dans les années {decade}.',
  'headline.comeback': 'Le prénom {name} revient à la mode depuis les années {decade}.',
  'headline.recent': 'Le prénom {name} est apparu dans les années {decade}.',
  'headline.peak': 'Le prénom {name} a connu son pic en {year}.',
} as const;

export type MessageKey = keyof typeof fr;
