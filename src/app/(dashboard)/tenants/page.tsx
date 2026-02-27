"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

interface TenantItem {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  rentAmount: number;
  dueDay: number;
  leaseStart: string;
  leaseEnd: string | null;
  status: string;
  property: { id: string; name: string };
}

const statusColors: Record<string, string> = {
  active: "bg-green-100 text-green-700",
  moved_out: "bg-gray-100 text-gray-700",
  evicted: "bg-red-100 text-red-700",
};

export default function TenantsPage() {
  const { data: tenants, isLoading } = useQuery<TenantItem[]>({
    queryKey: ["tenants"],
    queryFn: async () => {
      const res = await fetch("/api/tenants");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tenants</h1>
          <p className="text-muted-foreground">Manage all your tenants</p>
        </div>
        <Button asChild>
          <Link href="/tenants/new">
            <Plus className="size-4" />
            Add Tenant
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Tenants</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !tenants?.length ? (
            <p className="text-muted-foreground text-center py-8">No tenants found</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Property</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Rent</TableHead>
                  <TableHead>Due Day</TableHead>
                  <TableHead>Lease Start</TableHead>
                  <TableHead>Lease End</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenants.map((tenant) => (
                  <TableRow key={tenant.id}>
                    <TableCell>
                      <Link href={`/tenants/${tenant.id}`} className="text-primary hover:underline font-medium">
                        {tenant.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Link href={`/properties/${tenant.property.id}`} className="hover:underline">
                        {tenant.property.name}
                      </Link>
                    </TableCell>
                    <TableCell>{tenant.phone}</TableCell>
                    <TableCell>{formatCurrency(tenant.rentAmount)}</TableCell>
                    <TableCell>{tenant.dueDay}</TableCell>
                    <TableCell>{formatDate(tenant.leaseStart)}</TableCell>
                    <TableCell>{tenant.leaseEnd ? formatDate(tenant.leaseEnd) : "Ongoing"}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[tenant.status] || ""}>
                        {tenant.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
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
