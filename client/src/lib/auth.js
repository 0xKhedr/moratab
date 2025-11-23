import Cookies from 'js-cookie';
import { jwtDecode } from 'jwt-decode';

/**
 * Get the current user's data from the JWT token
 * @returns {Object|null} User data including id, username, and authority, or null if no token
 */
export function getCurrentUser() {
    const token = Cookies.get('jwt');
    if (!token) return null;
    
    try {
        const decoded = jwtDecode(token);
        return {
            id: decoded.id,
            username: decoded.username,
            authority: decoded.authority,
        };
    } catch (error) {
        console.error('Failed to decode JWT:', error);
        return null;
    }
}

/**
 * Check if the current user has admin authority (authority === 3)
 * @returns {boolean} True if user is admin, false otherwise
 */
export function isAdmin() {
    const user = getCurrentUser();
    return user?.authority === 3;
}

/**
 * Check if the current user can perform actions (authority >= 2)
 * @returns {boolean} True if user can perform actions, false if read-only
 */
export function canPerformActions() {
    const user = getCurrentUser();
    return user?.authority >= 2;
}

/**
 * Get the current user's authority level
 * @returns {number|null} Authority level (0 = revoked, 1 = read-only, 2 = user, 3 = admin) or null
 */
export function getUserAuthority() {
    const user = getCurrentUser();
    return user?.authority ?? null;
}
