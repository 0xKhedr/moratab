import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET ?? 'moratab';

function authenticate(req, res, next) {
    const token = req.get('Authentication')?.replace('Bearer ', '');
    if (token) {
        try {
            req.user = jwt.verify(token, JWT_SECRET);
            if (req.user.access === 0) {
                res.status(403).json({
                    status: 'fail',
                    data: { jwt: "Revoked token" }
                });
            } else next();
    
        } catch (error) {
            res.status(401).json({
                status: 'fail',
                data: { jwt: "Invalid token" }
            });
        }
    } else next();
}

export default authenticate;
