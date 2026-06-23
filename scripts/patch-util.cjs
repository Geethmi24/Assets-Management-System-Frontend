const util = require('util');

if (util && typeof util._extend === 'function') {
  try {
    // Replace deprecated implementation with Object.assign
    util._extend = function (target, source) {
      return Object.assign(target || {}, source || {});
    };
  } catch (err) {
    // ignore
  }
}
