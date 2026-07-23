const normalizeTrackNumber = (value = '') => String(value).replace(/\s+/g, '').toUpperCase();

const getTrackDisplayStatus = (track) => {
  const history = Array.isArray(track?.history) ? track.history : [];
  if (history.length === 0) {
    return 'Неизвестен';
  }

  const lastEntry = history[history.length - 1];
  if (lastEntry?.status?.statusText) {
    return lastEntry.status.statusText;
  }

  if (lastEntry?.statusText) {
    return lastEntry.statusText;
  }

  if (typeof lastEntry?.status === 'string') {
    return lastEntry.status;
  }

  return 'Неизвестен';
};

module.exports = {
  normalizeTrackNumber,
  getTrackDisplayStatus
};
