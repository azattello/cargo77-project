const Track = require('../models/Track');
const Settings = require('../models/Settings');
const User = require('../models/User');
const Notification = require('../models/Notification');
const Status = require('../models/Status');
const { sendPushToUser } = require('../utils/pushHelper');
const { normalizeTrackNumber } = require('../utils/announcementNotifications');

const normalize = (s = '') => String(s).replace(/\s+/g, '').toUpperCase();

const updateTrack = async (req, res, next) => {
    try {
        const { track, status, date, userPhone } = req.body;

        const normalizedTrack = normalizeTrackNumber(track);

        let statusObj = null;
        if (status) {
            statusObj = await Status.findById(status);
        }

        let existingTrack = await Track.findOne({ trackNormalized: normalizedTrack });

        if (!existingTrack) {
            const newTrack = new Track({
                track,
                trackNormalized: normalizedTrack,
                status,
                user: userPhone ? String(userPhone).replace(/\D/g, '') : undefined,
                history: [{ status, date }]
            });
            await newTrack.save();
            return res.status(201).json({ message: 'Новая запись трека успешно создана' });
        } else {
            existingTrack.status = status;
            existingTrack.track = track;
            existingTrack.trackNormalized = normalizedTrack;
            if (userPhone) {
                existingTrack.user = String(userPhone).replace(/\D/g, '');
            }
            if (!existingTrack.history.some(entry => String(entry.status) === String(status) && String(entry.date || '') === String(date || ''))) {
                existingTrack.history.push({ status, date });
            }
            await existingTrack.save();

            if (statusObj) {
                await sendTrackNotifications(normalizedTrack, statusObj, date);
            }

            return res.status(200).json({ message: 'Данные трека успешно обновлены' });
        }

    } catch (error) {
        console.error('Ошибка при обновлении или создании трека:', error);
        return res.status(500).json({ message: 'Произошла ошибка при обновлении или создании трека' });
        next(error);
    }
};

// Функция для отправки уведомлений пользователям
async function sendTrackNotifications(trackNumber, statusObj, historyDate) {
    try {
        // Проверяем, прошла ли уже дата статуса
        if (historyDate) {
            const statusDate = new Date(historyDate);
            const now = new Date();
            if (statusDate > now) {
                console.log(`⏳ Статус ${statusObj?.statusText} для трека ${trackNumber} имеет будущую дату ${historyDate}, уведомление не отправляется`);
                return; // Не отправляем уведомление, так как дата еще не наступила
            }
        }

        const normalizedTrack = normalizeTrackNumber(trackNumber);

        // Находим всех пользователей, у которых этот трек в закладках
        const users = await User.find({
            $or: [
                { 'bookmarks.trackNumber': { $in: [trackNumber, normalizedTrack] } },
                { 'bookmarks.trackNormalized': normalizedTrack }
            ]
        });

        if (!users || users.length === 0) {
            console.log(`🔍 Пользователи с треком ${trackNumber} не найдены`);
            return;
        }

        console.log(`📦 Найдено ${users.length} пользователей с треком ${trackNumber}`);

        const statusText = statusObj?.statusText || 'Статус обновлён';
        const message = `трек ${trackNumber} - добавлен новый статус ${statusText}`;

        for (const user of users) {
            // Создаем уведомление
            const notification = new Notification({
                userId: user._id,
                type: 'parcels',
                title: 'Обновление статуса посылки',
                message,
                isRead: false,
                data: {
                    trackNumber,
                    status: statusText,
                    statusId: statusObj?._id
                }
            });

            await notification.save();
            console.log(`✅ Уведомление создано для пользователя ${user._id}`);
            
            // Отправляем push уведомление
            await sendPushToUser(user, 'Обновление статуса посылки', message, {
                trackNumber,
                status: statusText
            });
        }
    } catch (error) {
        console.error('❌ Ошибка при отправке уведомлений:', error);
    }
}




const excelTrack = async (req, res, next) => {
    try {
        const { tracks, status, date } = req.body;

        const normalizedTracks = (tracks || []).map(track => normalizeTrackNumber(track)).filter(Boolean);
        console.log(`📊 Массовое обновление треков: ${normalizedTracks.length} шт`);

        let statusObj = null;
        if (status) {
            statusObj = await Status.findById(status);
        }

        const existingTracks = await Track.find({ trackNormalized: { $in: normalizedTracks } });
        const existingTrackNumbers = existingTracks.map(track => track.trackNormalized);
        const newTracksData = normalizedTracks.filter(trackNormalized => !existingTrackNumbers.includes(trackNormalized))
            .map(trackNormalized => ({
                track: trackNormalized,
                trackNormalized,
                status,
                history: [{ status, date }]
            }));

        await Track.updateMany({ trackNormalized: { $in: existingTrackNumbers } }, {
            $set: { status },
            $push: { history: { status, date } }
        });

        if (newTracksData.length > 0) {
            await Track.insertMany(newTracksData);
        }

        if (statusObj && normalizedTracks.length > 0) {
            const notificationPromises = normalizedTracks.map(trackNumber => 
                sendTrackNotifications(trackNumber, statusObj, date).catch(err => {
                    console.error(`❌ Ошибка при отправке уведомлений для трека ${trackNumber}:`, err.message);
                })
            );

            await Promise.all(notificationPromises);
        }

        return res.status(200).json({ message: 'Данные треков успешно обновлены или созданы' });

    } catch (error) {
        console.error('❌ Ошибка при обновлении или создании треков:', error);
        return res.status(500).json({ message: 'Произошла ошибка при обновлении или создании треков' });
        next(error);
    }
};



module.exports = { updateTrack, excelTrack};
