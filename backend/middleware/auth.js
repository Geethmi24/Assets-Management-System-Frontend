const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const authHeader = req.header('Authorization');
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;

  if (!token || token === 'guest') {
    req.user = {
      id: null,
      email: 'guest@local',
      fullName: 'Guest User',
      role: 'Guest',
      department: ''
    };
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    req.user = {
      id: null,
      email: 'guest@local',
      fullName: 'Guest User',
      role: 'Guest',
      department: ''
    };
    next();
  }
};
