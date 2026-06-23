module.exports = (allowedRoles = []) => {
  return (req, res, next) => {
    const user = req.user;
    if (!user) {
      req.user = {
        id: null,
        email: 'guest@local',
        fullName: 'Guest User',
        role: 'Guest',
        department: ''
      };
    }

    if (req.user.role === 'Guest') {
      return next();
    }

    if (allowedRoles.length === 0 || allowedRoles.includes(req.user.role)) {
      return next();
    }
    return res.status(403).json({ message: 'Forbidden: insufficient privileges' });
  };
};
