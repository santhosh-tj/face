import { useState, useEffect } from "react";
import { Sidebar } from "../components/layout/Sidebar";
import { Header } from "../components/layout/Header";
import { Card } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { adminApi } from "../api/client";

export function SettingsPage() {
  const [mobileGpsEnabled, setMobileGpsEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi
      .getSettings()
      .then(({ data }) => setMobileGpsEnabled(data.mobileGpsEnabled ?? false))
      .finally(() => setLoading(false));
  }, []);

  const handleToggle = async () => {
    setSaving(true);
    try {
      const { data } = await adminApi.updateSettings({
        mobileGpsEnabled: !mobileGpsEnabled,
      });
      setMobileGpsEnabled(data.mobileGpsEnabled);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 flex flex-col">
        <Header
          title="Settings"
          subtitle="Toggle Mobile + GPS mode and defaults"
        />
        <div className="p-6">
          <Card className="max-w-lg">
            <h3 className="font-semibold text-gray-800 mb-2">
              Mobile + GPS Mode
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              When enabled, faculty can create attendance sessions in Mobile +
              GPS mode for outdoor/lab use.
            </p>
            {loading ? (
              <p className="text-gray-500">Loading...</p>
            ) : (
              <div className="flex items-center gap-4">
                <span
                  className={`font-medium ${
                    mobileGpsEnabled ? "text-green-600" : "text-amber-600"
                  }`}
                >
                  {mobileGpsEnabled ? "ON" : "OFF"}
                </span>
                <Button onClick={handleToggle} disabled={saving}>
                  {saving
                    ? "Saving..."
                    : mobileGpsEnabled
                    ? "Disable"
                    : "Enable"}
                </Button>
              </div>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}
