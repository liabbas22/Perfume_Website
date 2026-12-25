import { Navigate, useLocation } from "react-router-dom";
export default function VerifyCode() {
  const location = useLocation();
  return <Navigate to="/sign-in" replace state={location.state} />;
}
