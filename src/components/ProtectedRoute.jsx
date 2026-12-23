import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

// ProtectedRoute — wajib auth admin untuk seluruh rute /admin/*.
export default function ProtectedRoute({ children }) {
  const { isAdmin } = useAuth();
  const location = useLocation();

  if (!isAdmin) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}
