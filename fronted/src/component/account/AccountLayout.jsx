import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
export default function AccountLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  return (
    <main className="commerce">
      <header className="commerce-heading">
        <p className="commerce-eyebrow">Your account</p>
        <h1>Welcome, {user.name}</h1>
      </header>
      <nav className="commerce-tabs" aria-label="Account navigation">
        <NavLink to="/account/orders">Orders</NavLink>
        <NavLink to="/account/profile">Profile</NavLink>
        <NavLink to="/account/addresses">Addresses</NavLink>
        <button
          onClick={() => {
            signOut();
            navigate("/", { replace: true });
          }}
        >
          Sign out
        </button>
      </nav>
      <Outlet />
    </main>
  );
}
