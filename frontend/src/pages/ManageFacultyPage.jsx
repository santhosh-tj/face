import { useState, useEffect } from "react";
import { Sidebar } from "../components/layout/Sidebar";
import { Header } from "../components/layout/Header";
import { Card } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { Input } from "../components/common/Input";
import { adminApi } from "../api/client";

export function ManageFacultyPage() {
  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");

  const load = () =>
    adminApi
      .listFaculty()
      .then(({ data }) => setFaculty(data.faculty || []))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await adminApi.createFaculty(form);
      setModal(null);
      setForm({ name: "", email: "", password: "" });
      load();
    } catch (err) {
      setError(err.response?.data?.error || "Failed");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this faculty?")) return;
    try {
      await adminApi.deleteFaculty(id);
      load();
    } catch (err) {
      setError(err.response?.data?.error || "Failed");
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 flex flex-col">
        <Header
          title="Manage Faculty"
          subtitle="Add, edit, or remove faculty accounts"
        />
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-800">
              Faculty List
            </h2>
            <Button onClick={() => setModal("create")}>Add Faculty</Button>
          </div>
          {error && <p className="text-red-600 text-sm mb-2">{error}</p>}
          <Card>
            {loading ? (
              <p className="text-gray-500">Loading...</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2">Name</th>
                      <th className="text-left py-2">Email</th>
                      <th className="text-left py-2">Face Registered</th>
                      <th className="text-right py-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {faculty.map((f) => (
                      <tr key={f.id} className="border-b border-gray-100">
                        <td className="py-2">{f.name}</td>
                        <td className="py-2">{f.email}</td>
                        <td className="py-2">
                          {f.faceRegistered ? "Yes" : "No"}
                        </td>
                        <td className="py-2 text-right">
                          <Button
                            variant="danger"
                            className="text-sm py-1 px-2"
                            onClick={() => handleDelete(f.id)}
                          >
                            Delete
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </main>

      {modal === "create" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md">
            <h3 className="font-semibold mb-4">Add Faculty</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <Input
                label="Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <Input
                label="Email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
              <Input
                label="Password"
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
              <div className="flex gap-2">
                <Button type="submit">Create</Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setModal(null)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
