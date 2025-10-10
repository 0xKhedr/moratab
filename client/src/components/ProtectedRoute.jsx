//- React Ecosystem
import { Navigate } from 'react-router';

//- Globals
import Cookies from 'js-cookie';

export default function ProtectedRoute({ children }) {
    const token = Cookies.get('jwt');
    
    if (!token) {
        return <Navigate to="/auth" replace />;
    }
    
    return children;
}
