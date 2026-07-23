const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeTrackNumber, buildAnnouncementNotificationData } = require('../utils/announcementNotifications');

test('normalizeTrackNumber removes spaces and uppercases', () => {
  assert.equal(normalizeTrackNumber('  ab 12 '), 'AB12');
  assert.equal(normalizeTrackNumber('xyz'), 'XYZ');
});

test('buildAnnouncementNotificationData carries announcement metadata', () => {
  const announcement = {
    _id: 'announcement-1',
    title: 'Welcome',
    message: 'Hello',
    image: '/img.png',
    link: '/news'
  };

  const data = buildAnnouncementNotificationData(announcement, 'user-1');

  assert.equal(data.userId, 'user-1');
  assert.equal(data.type, 'announcements');
  assert.equal(data.title, 'Welcome');
  assert.equal(data.message, 'Hello');
  assert.deepEqual(data.data, {
    announcementId: 'announcement-1',
    image: '/img.png',
    actionUrl: '/news'
  });
});
