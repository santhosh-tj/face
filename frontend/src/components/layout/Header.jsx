import { useAuth } from "../../contexts/AuthContext";

export function Header({ title, subtitle }) {
  const { user } = useAuth();
  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <h1 className="text-xl font-display font-semibold text-gray-900">
        {title}
      </h1>
      {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      <p className="text-xs text-gray-400 mt-1">
        Logged in as {user?.name || user?.email}
      </p>
    </header>
  );
}
