const ChangeHistory = require('../models/ChangeHistory');

exports.createChange = async ({ entityType, entityId, previousData, newData, changeType = 'update', changedBy = 'System', notes = '' }) => {
  try {
    const entry = new ChangeHistory({ entityType, entityId, previousData, newData, changeType, changedBy, notes });
    await entry.save();
    return entry;
  } catch (err) {
    console.error('createChange error:', err.message || err);
    return null;
  }
};

exports.getChanges = async (req, res) => {
  try {
    const { entityType, entityId } = req.query;
    const filter = {};
    if (entityType) filter.entityType = entityType;
    if (entityId) filter.entityId = entityId;

    const changes = await ChangeHistory.find(filter).sort({ createdAt: -1 }).lean();
    res.json(changes);
  } catch (error) {
    console.error('getChanges error:', error.message || error);
    res.status(500).json({ message: 'Failed to fetch change history' });
  }
};
