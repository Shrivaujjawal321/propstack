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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toaster";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  FileText,
  RefreshCw,
  Bell,
  AlertTriangle,
  Clock,
  CheckCircle2,
} from "lucide-react";

interface ExpiringLease {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  rentAmount: number;
  leaseStart: string;
  leaseEnd: string;
  daysUntilExpiry: number | null;
  property: { id: string; name: string };
  urgency: string;
}

interface ExpiringLeaseData {
  summary: {
    expired: number;
    expiringIn30Days: number;
    expiringIn60Days: number;
    expiringIn90Days: number;
    total: number;
  };
  categories: {
    expired: ExpiringLease[];
    within30Days: ExpiringLease[];
    within60Days: ExpiringLease[];
    within90Days: ExpiringLease[];
  };
  all: ExpiringLease[];
}

const urgencyColors: Record<string, string> = {
  expired: "bg-red-100 text-red-700",
  critical: "bg-orange-100 text-orange-700",
  warning: "bg-yellow-100 text-yellow-700",
  upcoming: "bg-blue-100 text-blue-700",
};

const urgencyIcons: Record<string, typeof AlertTriangle> = {
  expired: AlertTriangle,
  critical: AlertTriangle,
  warning: Clock,
  upcoming: CheckCircle2,
};

export default function LeasesPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [filterDays, setFilterDays] = useState("90");
  const [renewDialogOpen, setRenewDialogOpen] = useState(false);
  const [notifyDialogOpen, setNotifyDialogOpen] = useState(false);
  const [selectedLease, setSelectedLease] = useState<ExpiringLease | null>(null);
  const [newLeaseEnd, setNewLeaseEnd] = useState("");
  const [newRentAmount, setNewRentAmount] = useState("");

  const { data, isLoading } = useQuery<ExpiringLeaseData>({
    queryKey: ["expiring-leases", filterDays],
    queryFn: async () => {
      const res = await fetch(`/api/leases/expiring?days=${filterDays}`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const renewMutation = useMutation({
    mutationFn: async ({
      tenantId,
      newLeaseEnd,
      newRentAmount,
    }: {
      tenantId: string;
      newLeaseEnd: string;
      newRentAmount?: number;
    }) => {
      const res = await fetch(`/api/leases/${tenantId}/renew`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newLeaseEnd,
          newRentAmount: newRentAmount || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to renew lease");
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["expiring-leases"] });
      toast({
        title: "Lease renewed successfully",
        description: `${data.tenant.name}'s lease extended to ${formatDate(data.renewal.newLeaseEnd)}`,
        variant: "success",
      });
      setRenewDialogOpen(false);
      setSelectedLease(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to renew lease",
        description: error.message,
        variant: "error",
      });
    },
  });

  const notifyMutation = useMutation({
    mutationFn: async ({
      tenantId,
      proposedNewEnd,
      proposedRent,
    }: {
      tenantId: string;
      proposedNewEnd: string;
      proposedRent: number;
    }) => {
      const res = await fetch(`/api/tenants/${tenantId}/notify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "lease_renewal",
          proposedNewEnd,
          proposedRent,
        }),
      });
      if (!res.ok) throw new Error("Failed to send notification");
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Renewal notification sent",
        description: "Email and SMS notification sent to tenant",
        variant: "success",
      });
      setNotifyDialogOpen(false);
    },
  });

  const openRenewDialog = (lease: ExpiringLease) => {
    setSelectedLease(lease);
    // Default to 12 months from lease end or today
    const base = lease.leaseEnd ? new Date(lease.leaseEnd) : new Date();
    const defaultEnd = new Date(base);
    defaultEnd.setFullYear(defaultEnd.getFullYear() + 1);
    setNewLeaseEnd(defaultEnd.toISOString().split("T")[0]);
    setNewRentAmount(String(Math.round(lease.rentAmount * 1.1))); // 10% increase default
    setRenewDialogOpen(true);
  };

  const openNotifyDialog = (lease: ExpiringLease) => {
    setSelectedLease(lease);
    const base = lease.leaseEnd ? new Date(lease.leaseEnd) : new Date();
    const defaultEnd = new Date(base);
    defaultEnd.setFullYear(defaultEnd.getFullYear() + 1);
    setNewLeaseEnd(defaultEnd.toISOString().split("T")[0]);
    setNewRentAmount(String(Math.round(lease.rentAmount * 1.1)));
    setNotifyDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Lease Management</h1>
          <p className="text-muted-foreground">
            Track lease expirations and manage renewals
          </p>
        </div>
        <Select value={filterDays} onValueChange={setFilterDays}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="30">Next 30 Days</SelectItem>
            <SelectItem value="60">Next 60 Days</SelectItem>
            <SelectItem value="90">Next 90 Days</SelectItem>
            <SelectItem value="180">Next 6 Months</SelectItem>
            <SelectItem value="365">Next 12 Months</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Summary Cards */}
      {data?.summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className={data.summary.expired > 0 ? "border-red-300 bg-red-50/50" : ""}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Expired</p>
                  <p className="text-2xl font-bold text-red-600">
                    {data.summary.expired}
                  </p>
                </div>
                <div className="size-10 rounded-lg bg-red-500/10 flex items-center justify-center">
                  <AlertTriangle className="size-5 text-red-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className={data.summary.expiringIn30Days > 0 ? "border-orange-300 bg-orange-50/50" : ""}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Within 30 Days</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {data.summary.expiringIn30Days}
                  </p>
                </div>
                <div className="size-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
                  <Clock className="size-5 text-orange-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Within 60 Days</p>
                  <p className="text-2xl font-bold text-yellow-600">
                    {data.summary.expiringIn60Days}
                  </p>
                </div>
                <div className="size-10 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                  <Clock className="size-5 text-yellow-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Within 90 Days</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {data.summary.expiringIn90Days}
                  </p>
                </div>
                <div className="size-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <FileText className="size-5 text-blue-500" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Leases Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="size-5" />
            Expiring Leases
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !data?.all?.length ? (
            <div className="text-center py-12">
              <CheckCircle2 className="size-12 text-green-500 mx-auto mb-3" />
              <p className="text-lg font-medium">All Clear</p>
              <p className="text-muted-foreground">
                No leases expiring within the selected timeframe
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Property</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Rent</TableHead>
                  <TableHead>Lease Start</TableHead>
                  <TableHead>Lease End</TableHead>
                  <TableHead>Days Left</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.all.map((lease) => {
                  const Icon = urgencyIcons[lease.urgency] || Clock;
                  return (
                    <TableRow
                      key={lease.id}
                      className={
                        lease.urgency === "expired"
                          ? "bg-red-50/50"
                          : lease.urgency === "critical"
                          ? "bg-orange-50/50"
                          : ""
                      }
                    >
                      <TableCell className="font-medium">
                        {lease.name}
                      </TableCell>
                      <TableCell>{lease.property.name}</TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm">{lease.phone}</p>
                          {lease.email && (
                            <p className="text-xs text-muted-foreground">
                              {lease.email}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{formatCurrency(lease.rentAmount)}</TableCell>
                      <TableCell>{formatDate(lease.leaseStart)}</TableCell>
                      <TableCell>{formatDate(lease.leaseEnd)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Icon className="size-4" />
                          <span
                            className={`font-medium ${
                              lease.daysUntilExpiry !== null &&
                              lease.daysUntilExpiry < 0
                                ? "text-red-600"
                                : lease.daysUntilExpiry !== null &&
                                  lease.daysUntilExpiry <= 30
                                ? "text-orange-600"
                                : ""
                            }`}
                          >
                            {lease.daysUntilExpiry !== null
                              ? lease.daysUntilExpiry < 0
                                ? `${Math.abs(lease.daysUntilExpiry)}d overdue`
                                : `${lease.daysUntilExpiry}d`
                              : "N/A"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={urgencyColors[lease.urgency] || ""}>
                          {lease.urgency}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="xs"
                            onClick={() => openRenewDialog(lease)}
                          >
                            <RefreshCw className="size-3" />
                            Renew
                          </Button>
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => openNotifyDialog(lease)}
                          >
                            <Bell className="size-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Renew Dialog */}
      <Dialog open={renewDialogOpen} onOpenChange={setRenewDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Renew Lease - {selectedLease?.name}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!selectedLease) return;
              renewMutation.mutate({
                tenantId: selectedLease.id,
                newLeaseEnd,
                newRentAmount: newRentAmount
                  ? parseFloat(newRentAmount)
                  : undefined,
              });
            }}
            className="space-y-4"
          >
            <div className="bg-muted/50 rounded-lg p-3 space-y-1 text-sm">
              <p>
                <span className="text-muted-foreground">Property:</span>{" "}
                {selectedLease?.property.name}
              </p>
              <p>
                <span className="text-muted-foreground">Current Lease End:</span>{" "}
                {selectedLease?.leaseEnd
                  ? formatDate(selectedLease.leaseEnd)
                  : "N/A"}
              </p>
              <p>
                <span className="text-muted-foreground">Current Rent:</span>{" "}
                {selectedLease
                  ? formatCurrency(selectedLease.rentAmount)
                  : "N/A"}
              </p>
            </div>

            <div className="space-y-2">
              <Label>New Lease End Date</Label>
              <Input
                type="date"
                value={newLeaseEnd}
                onChange={(e) => setNewLeaseEnd(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>New Rent Amount (optional)</Label>
              <Input
                type="number"
                value={newRentAmount}
                onChange={(e) => setNewRentAmount(e.target.value)}
                placeholder={`Current: ${selectedLease?.rentAmount || ""}`}
              />
              {newRentAmount && selectedLease && parseFloat(newRentAmount) !== selectedLease.rentAmount && (
                <p className="text-xs text-muted-foreground">
                  {parseFloat(newRentAmount) > selectedLease.rentAmount
                    ? `+${(((parseFloat(newRentAmount) - selectedLease.rentAmount) / selectedLease.rentAmount) * 100).toFixed(1)}% increase`
                    : `${(((parseFloat(newRentAmount) - selectedLease.rentAmount) / selectedLease.rentAmount) * 100).toFixed(1)}% decrease`}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={renewMutation.isPending}
            >
              {renewMutation.isPending ? "Renewing..." : "Renew Lease"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Notify Dialog */}
      <Dialog open={notifyDialogOpen} onOpenChange={setNotifyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Send Renewal Notification - {selectedLease?.name}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!selectedLease) return;
              notifyMutation.mutate({
                tenantId: selectedLease.id,
                proposedNewEnd: newLeaseEnd,
                proposedRent: parseFloat(newRentAmount) || selectedLease.rentAmount,
              });
            }}
            className="space-y-4"
          >
            <div className="bg-muted/50 rounded-lg p-3 space-y-1 text-sm">
              <p>
                <span className="text-muted-foreground">Tenant:</span>{" "}
                {selectedLease?.name}
              </p>
              <p>
                <span className="text-muted-foreground">Phone:</span>{" "}
                {selectedLease?.phone}
              </p>
              <p>
                <span className="text-muted-foreground">Email:</span>{" "}
                {selectedLease?.email || "Not provided"}
              </p>
            </div>

            <div className="space-y-2">
              <Label>Proposed New End Date</Label>
              <Input
                type="date"
                value={newLeaseEnd}
                onChange={(e) => setNewLeaseEnd(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Proposed Rent</Label>
              <Input
                type="number"
                value={newRentAmount}
                onChange={(e) => setNewRentAmount(e.target.value)}
                required
              />
            </div>

            <p className="text-sm text-muted-foreground">
              This will send a lease renewal proposal via email and SMS to the
              tenant.
            </p>

            <Button
              type="submit"
              className="w-full"
              disabled={notifyMutation.isPending}
            >
              {notifyMutation.isPending
                ? "Sending..."
                : "Send Renewal Notification"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
