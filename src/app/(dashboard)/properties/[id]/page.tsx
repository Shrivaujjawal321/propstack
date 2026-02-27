"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Building2, Home, Store, Users, Wrench, Receipt } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

const typeIcons: Record<string, React.ReactNode> = {
  apartment: <Building2 className="size-5" />,
  house: <Home className="size-5" />,
  commercial: <Store className="size-5" />,
};

const statusColors: Record<string, string> = {
  paid: "bg-green-100 text-green-700",
  partial: "bg-yellow-100 text-yellow-700",
  overdue: "bg-red-100 text-red-700",
  pending: "bg-gray-100 text-gray-700",
};

const maintenancePriorityColors: Record<string, string> = {
  low: "bg-gray-100 text-gray-700",
  medium: "bg-blue-100 text-blue-700",
  high: "bg-orange-100 text-orange-700",
  urgent: "bg-red-100 text-red-700",
};

const maintenanceStatusColors: Record<string, string> = {
  open: "bg-red-100 text-red-700",
  in_progress: "bg-yellow-100 text-yellow-700",
  resolved: "bg-green-100 text-green-700",
  closed: "bg-gray-100 text-gray-700",
};

interface PropertyDetail {
  id: string;
  name: string;
  address: string;
  type: string;
  units: number;
  tenants: Array<{
    id: string;
    name: string;
    phone: string;
    rentAmount: number;
    status: string;
    rentLedger: Array<{ status: string; paidAmount: number; expectedAmount: number }>;
  }>;
  maintenance: Array<{
    id: string;
    title: string;
    description: string;
    priority: string;
    status: string;
    createdAt: string;
    tenant: { name: string };
  }>;
  expenses: Array<{
    id: string;
    category: string;
    description: string;
    amount: number;
    date: string;
  }>;
}

export default function PropertyDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const { data: property, isLoading } = useQuery<PropertyDetail>({
    queryKey: ["property", id],
    queryFn: async () => {
      const res = await fetch(`/api/properties/${id}`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!property) {
    return <div>Property not found</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/properties">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            {typeIcons[property.type] || <Building2 className="size-5" />}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{property.name}</h1>
            <p className="text-muted-foreground">{property.address}</p>
          </div>
          <Badge variant="outline" className="capitalize ml-2">{property.type}</Badge>
          <Badge variant="secondary">{property.units} unit{property.units > 1 ? "s" : ""}</Badge>
        </div>
      </div>

      <Tabs defaultValue="tenants">
        <TabsList>
          <TabsTrigger value="tenants">
            <Users className="size-4 mr-1" /> Tenants ({property.tenants.length})
          </TabsTrigger>
          <TabsTrigger value="maintenance">
            <Wrench className="size-4 mr-1" /> Maintenance ({property.maintenance.length})
          </TabsTrigger>
          <TabsTrigger value="expenses">
            <Receipt className="size-4 mr-1" /> Expenses ({property.expenses.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tenants">
          <Card>
            <CardHeader>
              <CardTitle>Tenants</CardTitle>
            </CardHeader>
            <CardContent>
              {property.tenants.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No tenants yet</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Rent</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Rent Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {property.tenants.map((tenant) => {
                      const latestRent = tenant.rentLedger?.[0];
                      return (
                        <TableRow key={tenant.id}>
                          <TableCell>
                            <Link href={`/tenants/${tenant.id}`} className="text-primary hover:underline font-medium">
                              {tenant.name}
                            </Link>
                          </TableCell>
                          <TableCell>{tenant.phone}</TableCell>
                          <TableCell>{formatCurrency(tenant.rentAmount)}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize">{tenant.status}</Badge>
                          </TableCell>
                          <TableCell>
                            {latestRent ? (
                              <Badge className={statusColors[latestRent.status] || ""}>
                                {latestRent.status}
                              </Badge>
                            ) : (
                              <Badge variant="secondary">N/A</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="maintenance">
          <Card>
            <CardHeader>
              <CardTitle>Maintenance Requests</CardTitle>
            </CardHeader>
            <CardContent>
              {property.maintenance.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No maintenance requests</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Tenant</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {property.maintenance.map((req) => (
                      <TableRow key={req.id}>
                        <TableCell className="font-medium">{req.title}</TableCell>
                        <TableCell>{req.tenant.name}</TableCell>
                        <TableCell>
                          <Badge className={maintenancePriorityColors[req.priority] || ""}>
                            {req.priority}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={maintenanceStatusColors[req.status] || ""}>
                            {req.status.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatDate(req.createdAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expenses">
          <Card>
            <CardHeader>
              <CardTitle>Expenses</CardTitle>
            </CardHeader>
            <CardContent>
              {property.expenses.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No expenses recorded</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {property.expenses.map((expense) => (
                      <TableRow key={expense.id}>
                        <TableCell>{formatDate(expense.date)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">{expense.category}</Badge>
                        </TableCell>
                        <TableCell>{expense.description}</TableCell>
                        <TableCell className="text-right font-medium">{formatCurrency(expense.amount)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
