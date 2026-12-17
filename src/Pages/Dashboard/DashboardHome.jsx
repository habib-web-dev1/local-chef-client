import { useAuth } from "../../Providers/AuthProvider";
import CustomerOverview from "./User/CustomerOverview";
import ChefOverview from "./Chef/ChefOverview";
import AdminOverview from "./Admin/AdminOverview";

export default function DashboardHome() {
  const { dbUser } = useAuth();
  switch (dbUser?.role?.toLowerCase()) {
    case "admin": return <AdminOverview />;
    case "chef": return <ChefOverview />;
    default: return <CustomerOverview />;
  }
}
