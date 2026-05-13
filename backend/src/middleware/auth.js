const { getAuth } = require('../config/firebase');

/**
 * Firebase ID token verification middleware.
 * Attaches decoded user info to req.user.
 *
 * Usage: add `authenticate` to any route that requires a logged-in user.
 * The React frontend should send: Authorization: Bearer <firebase_id_token>
 */
async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }

  const idToken = authHeader.split('Bearer ')[1];

  try {
    const decoded = await getAuth().verifyIdToken(idToken);
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      name: decoded.name,
    };
    next();
  } catch (err) {
    console.error('Auth error:', err.message);
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/**
 * Optional auth — attaches user if token present, continues either way.
 * Use for endpoints that work both authenticated and anonymous.
 */
async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return next();

  try {
    const decoded = await getAuth().verifyIdToken(authHeader.split('Bearer ')[1]);
    req.user = { uid: decoded.uid, email: decoded.email, name: decoded.name };
  } catch (_) {
    // silently ignore bad tokens for optional auth
  }
  next();
}

module.exports = { authenticate, optionalAuth };
