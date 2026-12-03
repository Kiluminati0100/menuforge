"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/client/auth-context";

export function SettingsSection() {
  const { user, logout } = useAuth();
  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Account settings</h1>
        <p className="text-sm text-stone-500 mt-1">Your MENUFORGE account.</p>
      </div>

      <Card className="bg-white">
        <CardContent className="p-5 space-y-3">
          <div>
            <div className="text-xs text-stone-500">Name</div>
            <div className="font-medium">{user?.name || "—"}</div>
          </div>
          <div>
            <div className="text-xs text-stone-500">Email</div>
            <div className="font-medium">{user?.email}</div>
          </div>
          <Button variant="outline" onClick={logout}>Sign out</Button>
        </CardContent>
      </Card>

      <Card className="bg-stone-50 border-stone-200">
        <CardContent className="p-5 text-sm text-stone-700">
          <h3 className="font-semibold mb-2">About MENUFORGE</h3>
          <p className="text-xs text-stone-600 leading-relaxed">
            MENUFORGE is a multi-tenant restaurant menu, QR ordering and kitchen management platform.
            Each restaurant has an independent workspace, unique public URL, branded digital menu,
            table-specific QR codes, a decimal-based billing engine and WhatsApp click-to-chat ordering.
            No mandatory paid APIs. The web kitchen dashboard is optional.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}