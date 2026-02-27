"use client";

import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/ui/toaster";
import { User, Bell, CreditCard, Shield } from "lucide-react";

const plans = [
  {
    name: "Free",
    value: "free",
    price: "Free",
    features: ["1 property", "Up to 3 tenants", "Basic reports"],
  },
  {
    name: "Landlord",
    value: "landlord",
    price: "Rs 499/mo",
    features: ["Up to 5 properties", "Unlimited tenants", "Full reports", "SMS reminders"],
  },
  {
    name: "Portfolio",
    value: "portfolio",
    price: "Rs 999/mo",
    features: ["Unlimited properties", "Unlimited tenants", "Advanced analytics", "Priority support", "Custom branding"],
  },
];

export default function SettingsPage() {
  const { data: session } = useSession();
  const { toast } = useToast();

  const currentPlan = session?.user?.plan || "free";

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account and preferences</p>
      </div>

      {/* Account */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <User className="size-5" />
            <CardTitle>Account Settings</CardTitle>
          </div>
          <CardDescription>Your profile information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={session?.user?.name || ""} readOnly />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={session?.user?.email || ""} readOnly />
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => toast({ title: "Profile update coming soon", variant: "info" })}
          >
            Update Profile
          </Button>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bell className="size-5" />
            <CardTitle>Notification Preferences</CardTitle>
          </div>
          <CardDescription>Choose how you want to be notified</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Rent Due Reminders</p>
              <p className="text-sm text-muted-foreground">Get notified when rent is due</p>
            </div>
            <Badge className="bg-green-100 text-green-700">Enabled</Badge>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Maintenance Updates</p>
              <p className="text-sm text-muted-foreground">Notifications for maintenance requests</p>
            </div>
            <Badge className="bg-green-100 text-green-700">Enabled</Badge>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Monthly Reports</p>
              <p className="text-sm text-muted-foreground">Automated monthly P&L reports</p>
            </div>
            <Badge variant="secondary">Disabled</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Billing Plan */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CreditCard className="size-5" />
            <CardTitle>Billing Plan</CardTitle>
          </div>
          <CardDescription>Your current subscription plan</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((plan) => (
              <Card key={plan.value} className={`relative ${currentPlan === plan.value ? "border-primary border-2" : ""}`}>
                {currentPlan === plan.value && (
                  <Badge className="absolute -top-2 left-4 bg-primary">Current Plan</Badge>
                )}
                <CardContent className="pt-8">
                  <h3 className="text-lg font-semibold">{plan.name}</h3>
                  <p className="text-2xl font-bold mt-1">{plan.price}</p>
                  <ul className="mt-4 space-y-2">
                    {plan.features.map((f) => (
                      <li key={f} className="text-sm text-muted-foreground flex items-center gap-2">
                        <Shield className="size-3 text-primary" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Button
                    className="w-full mt-4"
                    variant={currentPlan === plan.value ? "secondary" : "default"}
                    disabled={currentPlan === plan.value}
                    onClick={() => toast({ title: `Upgrade to ${plan.name} coming soon`, variant: "info" })}
                  >
                    {currentPlan === plan.value ? "Current Plan" : "Upgrade"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
