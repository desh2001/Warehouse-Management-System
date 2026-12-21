import React, { useEffect, useState } from "react";
import { api } from "../../lib/api-client";

interface Role {
  id: string;
  name: string;
  description?: string;
}

interface User {
  id: string;
  name: string;
  username: string;
  status: string;
  roles: { role: Role }[] | string[];
}

export function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const [usersRes, rolesRes] = await Promise.all([
        api<User[] | { items?: User[] }>("/users"),
        api<Role[] | { items?: Role[] }>("/roles")
      ]);
      const usersData = usersRes.data;
      const rolesData = rolesRes.data;
      const usersList = Array.isArray(usersData) ? usersData : (usersData?.items ?? []);
      const rolesList = Array.isArray(rolesData) ? rolesData : (rolesData?.items ?? []);
      setUsers(usersList);
      setRoles(rolesList);
      if (rolesList.length > 0 && !selectedRoleId) {
        setSelectedRoleId(rolesList[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api("/users", "POST", {
        name,
        username,
        password,
        roleIds: selectedRoleId ? [selectedRoleId] : []
      });
      setName("");
      setUsername("");
      setPassword("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create user");
    } finally {
      setSubmitting(false);
    }
  }

  function formatRoles(userRoles: User["roles"]): string {
    if (!Array.isArray(userRoles)) return "";
    return userRoles
      .map((r) => (typeof r === "string" ? r : r.role?.name))
      .filter(Boolean)
      .join(", ");
  }

  return (
    <div style={{ padding: "1.5rem", maxWidth: "960px", margin: "0 auto" }}>
      <h1 style={{ fontSize: "1.5rem", fontWeight: 600, marginBottom: "1rem" }}>
        Users &amp; Roles Management
      </h1>

      {error && (
        <div
          style={{
            padding: "0.75rem 1rem",
            marginBottom: "1rem",
            backgroundColor: "#fee2e2",
            color: "#991b1b",
            borderRadius: "6px"
          }}
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreateUser}
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "0.75rem",
          padding: "1rem",
          border: "1px solid #e5e7eb",
          borderRadius: "8px",
          marginBottom: "1.5rem"
        }}
      >
        <input
          type="text"
          placeholder="Full Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          style={{ padding: "0.5rem", border: "1px solid #d1d5db", borderRadius: "4px" }}
        />
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          style={{ padding: "0.5rem", border: "1px solid #d1d5db", borderRadius: "4px" }}
        />
        <input
          type="password"
          placeholder="Password (min 12 chars)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={12}
          style={{ padding: "0.5rem", border: "1px solid #d1d5db", borderRadius: "4px" }}
        />
        <select
          value={selectedRoleId}
          onChange={(e) => setSelectedRoleId(e.target.value)}
          required
          style={{ padding: "0.5rem", border: "1px solid #d1d5db", borderRadius: "4px" }}
        >
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={submitting}
          style={{
            padding: "0.5rem 1rem",
            backgroundColor: "#2563eb",
            color: "#ffffff",
            border: "none",
            borderRadius: "4px",
            cursor: submitting ? "not-allowed" : "pointer"
          }}
        >
          {submitting ? "Creating..." : "Create User"}
        </button>
      </form>

      {loading ? (
        <p>Loading users...</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #e5e7eb", textAlign: "left" }}>
              <th style={{ padding: "0.5rem" }}>Name</th>
              <th style={{ padding: "0.5rem" }}>Username</th>
              <th style={{ padding: "0.5rem" }}>Roles</th>
              <th style={{ padding: "0.5rem" }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} style={{ borderBottom: "1px solid #f3f4f6" }}>
                <td style={{ padding: "0.5rem" }}>{user.name}</td>
                <td style={{ padding: "0.5rem" }}>{user.username}</td>
                <td style={{ padding: "0.5rem" }}>{formatRoles(user.roles)}</td>
                <td style={{ padding: "0.5rem" }}>{user.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
