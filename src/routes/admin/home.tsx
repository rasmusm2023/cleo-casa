import { AdminShell } from "../../components/admin/AdminShell";
import { CalendarAdmin } from "../../components/admin/CalendarAdmin";

export default function AdminHome() {
  return (
    <AdminShell>
      <CalendarAdmin />
    </AdminShell>
  );
}
