"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toaster";
import { IndianRupee, Bell, RefreshCw } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface RentDashboardData {
  period: string;
  properties: Array<{
    id: string;
    name: string;
    tenants: Array<{
      id: string;
      name: string;
      phone: string;
      rentAmount: number;
      dueDay: number;
      expectedAmount: number;
      paidAmount: number;
      status: string;
      paymentMode: string | null;
    }>;
  }>;
}

const statusColors: Record<string, string> = {
  paid: "bg-green-100 text-green-700",
  partial: "bg-yellow-100 text-yellow-700",
  overdue: "bg-red-100 text-red-700",
  pending: "bg-gray-100 text-gray-700",
  no_entry: "bg-gray-50 text-gray-500",
};

const rowBgColors: Record<string, string> = {
  paid: "bg-green-50/50",
  partial: "bg-yellow-50/50",
  overdue: "bg-red-50/50",
  pending: "",
  no_entry: "",
};

export default function RentPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const now = new Date();
  const defaultPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [period, setPeriod] = useState(defaultPeriod);

  const [payDialogOpen, setPayDialogOpen] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState<{ id: string; name: string; rentAmount: number } | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState("upi");

  const { data, isLoading } = useQuery<RentDashboardData>({
    queryKey: ["rent-dashboard", period],
    queryFn: async () => {
      const res = await fetch(`/api/rent/dashboard?period=${period}`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const payMutation = useMutation({
    mutationFn: async (data: { tenantId: string; period: string; amount: number; paymentMode: string }) => {
      const res = await fetch("/api/rent/record", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rent-dashboard"] });
      toast({ title: "Payment recorded", variant: "success" });
      setPayDialogOpen(false);
    },
  });

  const remindMutation = useMutation({
    mutationFn: async (tenantId: string) => {
      const res = await fetch(`/api/rent/remind/${tenantId}`, { method: "POST" });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: data.message, variant: "info", description: "SMS and email reminder sent (mock)" });
    },
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/rent/generate-monthly", { method: "POST" });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["rent-dashboard"] });
      toast({ title: data.message, variant: "success" });
    },
  });

  // Generate month options
  const months: string[] = [];
  for (let i = -6; i <= 2; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Rent Tracker</h1>
          <p className="text-muted-foreground">Track rent collection across all properties</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map((m) => (
                <SelectItem key={m} value={m}>{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => generateMutation.mutate()} disabled={generateMutation.isPending}>
            <RefreshCw className="size-4" />
            Generate
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className="pt-6">
                <Skeleton className="h-40 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        data?.properties?.map((property) => (
          <Card key={property.id}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {property.name}
                <Badge variant="secondary">{property.tenants.length} tenants</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Due Day</TableHead>
                    <TableHead>Amount Due</TableHead>
                    <TableHead>Paid</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {property.tenants.map((tenant) => (
                    <TableRow key={tenant.id} className={rowBgColors[tenant.status] || ""}>
                      <TableCell className="font-medium">{tenant.name}</TableCell>
                      <TableCell>{tenant.dueDay}</TableCell>
                      <TableCell>{formatCurrency(tenant.expectedAmount)}</TableCell>
                      <TableCell>{formatCurrency(tenant.paidAmount)}</TableCell>
                      <TableCell>
                        <Badge className={statusColors[tenant.status] || ""}>
                          {tenant.status === "no_entry" ? "no entry" : tenant.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {tenant.status !== "paid" && (
                            <Button
                              size="xs"
                              onClick={() => {
                                setSelectedTenant(tenant);
                                setPayAmount(String(tenant.expectedAmount - tenant.paidAmount));
                                setPayDialogOpen(true);
                              }}
                            >
                              <IndianRupee className="size-3" />
                              Pay
                            </Button>
                          )}
                          {(tenant.status === "pending" || tenant.status === "overdue" || tenant.status === "partial") && (
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => remindMutation.mutate(tenant.id)}
                              disabled={remindMutation.isPending}
                            >
                              <Bell className="size-3" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ))
      )}

      {/* Pay Dialog */}
      <Dialog open={payDialogOpen} onOpenChange={setPayDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment - {selectedTenant?.name}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!selectedTenant) return;
              payMutation.mutate({
                tenantId: selectedTenant.id,
                period,
                amount: parseFloat(payAmount),
                paymentMode: payMode,
              });
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label>Amount</Label>
              <Input
                type="number"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Payment Mode</Label>
              <Select value={payMode} onValueChange={setPayMode}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="upi">UPI</SelectItem>
                  <SelectItem value="bank">Bank Transfer</SelectItem>
                  <SelectItem value="razorpay">Razorpay</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full" disabled={payMutation.isPending}>
              {payMutation.isPending ? "Recording..." : "Record Payment"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
