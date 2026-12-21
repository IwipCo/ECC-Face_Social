export default {
  id: 'events', label: 'Événements', file: 'events.json',
  fields: [
    { key: 'title', label: 'Événement', type: 'text', role: 'title', required: true },
    { key: 'date', label: 'Date', type: 'date', role: 'line', required: true },
    { key: 'place', label: 'Lieu', type: 'text', role: 'line' },
    { key: 'sub', label: 'Organisateur', type: 'text', role: 'line' },
    { key: 'link', label: 'Billetterie ou infos', type: 'url', role: 'link' },
    { key: 'note', label: 'Détails', type: 'textarea', role: 'note' }
  ],
  // Prochains événements en premier
  sort: (a, b) => (a.date || '9999').localeCompare(b.date || '9999')
};