const normalizeTrackNumber = (value = '') => String(value).replace(/\s+/g, '').toUpperCase();

const buildAnnouncementNotificationData = (announcement, userId) => ({
  userId,
  type: 'announcements',
  title: announcement.title,
  message: announcement.message,
  data: {
    announcementId: announcement._id,
    image: announcement.image,
    actionUrl: announcement.link
  },
  isRead: false,
  createdAt: new Date()
});

module.exports = {
  normalizeTrackNumber,
  buildAnnouncementNotificationData
};
