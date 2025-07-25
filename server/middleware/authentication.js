import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET ?? 'moratab';

function authenticate(req, res, next) {
    // Check for token in Authorization header
    const authHeader = req.headers.authorization;
    let token = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
    } else {
        // Fallback to cookie
        token = req.cookies.jwt;
    }

    if (!token) {
        return res.status(401).json({
            status: 'fail',
            data: { jwt: "No token provided" }
        });
    }

    try {
        req.user = jwt.verify(token, JWT_SECRET);
        if (req.user?.access === 0) {
            return res.status(403).json({
                status: 'fail',
                data: { jwt: "Revoked token" }
            });
        }
        next();
    } catch (error) {
        return res.status(401).json({
            status: 'fail',
            data: { jwt: "Invalid token" }
        });
    }
}

export default authenticate;
