"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import Link from "next/link";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toaster";
import { ArrowLeft, IndianRupee, Phone, Mail, Building2, Calendar } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

interface TenantDetail {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  rentAmount: number;
  dueDay: number;
  leaseStart: string;
  leaseEnd: string | null;
  securityDeposit: number | null;
  status: string;
  property: { id: string; name: string };
  rentLedger: Array<{
    id: string;
    period: string;
    expectedAmount: number;
    paidAmount: number;
    status: string;
    paidAt: string | null;
    paymentMode: string | null;
    notes: string | null;
  }>;
}

const statusColors: Record<string, string> = {
  paid: "bg-green-100 text-green-700",
  partial: "bg-yellow-100 text-yellow-700",
  overdue: "bg-red-100 text-red-700",
  pending: "bg-gray-100 text-gray-700",
};

export default function TenantDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [payDialogOpen, setPayDialogOpen] = useState(false);
  const [payPeriod, setPayPeriod] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState("upi");

  const { data: tenant, isLoading } = useQuery<TenantDetail>({
    queryKey: ["tenant", id],
    queryFn: async () => {
      const res = await fetch(`/api/tenants/${id}`);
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
      queryClient.invalidateQueries({ queryKey: ["tenant", id] });
      toast({ title: "Payment recorded", variant: "success" });
      setPayDialogOpen(false);
      setPayAmount("");
      setPayPeriod("");
    },
    onError: () => {
      toast({ title: "Failed to record payment", variant: "error" });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!tenant) return <div>Tenant not found</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/tenants">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{tenant.name}</h1>
          <p className="text-muted-foreground">
            <Link href={`/properties/${tenant.property.id}`} className="hover:underline">
              {tenant.property.name}
            </Link>
          </p>
        </div>
        <Badge className={`ml-auto capitalize ${tenant.status === "active" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}`}>
          {tenant.status}
        </Badge>
      </div>

      {/* Info Card */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <IndianRupee className="size-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Monthly Rent</p>
                <p className="font-semibold">{formatCurrency(tenant.rentAmount)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Phone className="size-5 text-blue-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Phone</p>
                <p className="font-semibold">{tenant.phone}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <Mail className="size-5 text-purple-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="font-semibold">{tenant.email || "N/A"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <Calendar className="size-5 text-orange-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Due Day</p>
                <p className="font-semibold">{tenant.dueDay}th of every month</p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-xs text-muted-foreground">Property</p>
              <p className="text-sm font-medium flex items-center gap-1">
                <Building2 className="size-3" /> {tenant.property.name}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Lease Start</p>
              <p className="text-sm font-medium">{formatDate(tenant.leaseStart)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Lease End</p>
              <p className="text-sm font-medium">{tenant.leaseEnd ? formatDate(tenant.leaseEnd) : "Ongoing"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Security Deposit</p>
              <p className="text-sm font-medium">{tenant.securityDeposit ? formatCurrency(tenant.securityDeposit) : "N/A"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment History */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Payment History</CardTitle>
          <Dialog open={payDialogOpen} onOpenChange={setPayDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <IndianRupee className="size-4" />
                Record Payment
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Record Payment</DialogTitle>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  payMutation.mutate({
                    tenantId: tenant.id,
                    period: payPeriod,
                    amount: parseFloat(payAmount),
                    paymentMode: payMode,
                  });
                }}
                className="space-y-4"
              >
                <div className="space-y-2">
                  <Label>Period (YYYY-MM)</Label>
                  <Input
                    value={payPeriod}
                    onChange={(e) => setPayPeriod(e.target.value)}
                    placeholder="2024-12"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Amount</Label>
                  <Input
                    type="number"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    placeholder={String(tenant.rentAmount)}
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
        </CardHeader>
        <CardContent>
          {tenant.rentLedger.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No payment records</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead>Expected</TableHead>
                  <TableHead>Paid</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Paid At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenant.rentLedger.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-medium">{entry.period}</TableCell>
                    <TableCell>{formatCurrency(entry.expectedAmount)}</TableCell>
                    <TableCell>{formatCurrency(entry.paidAmount)}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[entry.status] || ""}>
                        {entry.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="capitalize">{entry.paymentMode || "-"}</TableCell>
                    <TableCell>{entry.paidAt ? formatDate(entry.paidAt) : "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
