import { useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router-dom";
import { Skeleton, ShopState } from "../../shared/components/ShopState";
import { useAuth } from "../hooks/useAuth";

export default function Protected({children,role}) {
  const {user,loading,error} = useSelector(state => state.auth);
  const location = useLocation();
  const {handleGetMe} = useAuth();
  if (loading) return <div className="shop-shell selection-section"><Skeleton label="Loading your account"/></div>;
  if (!user && error === "session-unavailable") return <ShopState title="We couldn’t check your account" retry={handleGetMe}>Please check your connection.</ShopState>;
  if (!user) return <Navigate replace to="/login" state={{from:location.pathname + location.search}}/>;
  if (role && user.role !== role) return <Navigate replace to="/"/>;
  return children;
}
