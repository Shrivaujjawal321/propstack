"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  TrendingUp,
  TrendingDown,
  Home,
  AlertTriangle,
  Calendar,
} from "lucide-react";

interface DashboardData {
  stats: {
    totalProperties: number;
    totalTenants: number;
    totalCollected: number;
    totalExpected: number;
    maintenancePending: number;
  };
  propertyBreakdown: Array<{
    id: string;
    name: string;
    collected: number;
    expected: number;
    tenantCount: number;
  }>;
  monthlyRevenue: Array<{
    month: string;
    income: number;
    expenses: number;
  }>;
}

interface OverdueData {
  summary: {
    totalOverdue: number;
    totalLateFees: number;
    totalDue: number;
    overdueCount: number;
    tenantCount: number;
  };
  entries: Array<{
    id: string;
    period: string;
    balanceDue: number;
    lateFee: number;
    daysOverdue: number;
    tenant: { id: string; name: string };
    property: { id: string; name: string };
  }>;
}

interface ExpiringLeaseData {
  summary: {
    expired: number;
    expiringIn30Days: number;
    expiringIn60Days: number;
    expiringIn90Days: number;
    total: number;
  };
  all: Array<{
    id: string;
    name: string;
    rentAmount: number;
    leaseEnd: string;
    daysUntilExpiry: number | null;
    property: { id: string; name: string };
    urgency: string;
  }>;
}

interface MaintenanceItem {
  id: string;
  title: string;
  priority: string;
  status: string;
  createdAt: string;
  property: { id: string; name: string };
}

interface ExpenseItem {
  id: string;
  category: string;
  amount: number;
  date: string;
  property: { id: string; name: string };
}

const COLORS = ["#059669", "#0284c7", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

const urgencyColors: Record<string, string> = {
  expired: "bg-red-100 text-red-700",
  critical: "bg-orange-100 text-orange-700",
  warning: "bg-yellow-100 text-yellow-700",
  upcoming: "bg-blue-100 text-blue-700",
};

export default function AnalyticsPage() {
  const { data: dashboard, isLoading: dashLoading } = useQuery<DashboardData>({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { data: overdueData, isLoading: overdueLoading } = useQuery<OverdueData>({
    queryKey: ["overdue-payments"],
    queryFn: async () => {
      const res = await fetch("/api/payments/overdue");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { data: expiringData, isLoading: expiringLoading } = useQuery<ExpiringLeaseData>({
    queryKey: ["expiring-leases"],
    queryFn: async () => {
      const res = await fetch("/api/leases/expiring?days=90");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { data: maintenanceData } = useQuery<MaintenanceItem[]>({
    queryKey: ["maintenance-analytics"],
    queryFn: async () => {
      const res = await fetch("/api/maintenance");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { data: expenseData } = useQuery<ExpenseItem[]>({
    queryKey: ["expenses-analytics"],
    queryFn: async () => {
      const res = await fetch("/api/expenses");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const isLoading = dashLoading || overdueLoading || expiringLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Analytics</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="pt-6">
                <Skeleton className="h-8 w-24 mb-2" />
                <Skeleton className="h-4 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="pt-6">
                <Skeleton className="h-[300px] w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const stats = dashboard?.stats;
  const collectionRate =
    stats && stats.totalExpected > 0
      ? Math.round((stats.totalCollected / stats.totalExpected) * 100)
      : 0;

  const occupancyRate =
    dashboard?.propertyBreakdown
      ? Math.round(
          (dashboard.propertyBreakdown.reduce((s, p) => s + p.tenantCount, 0) /
            Math.max(1, dashboard.propertyBreakdown.reduce((s, p) => s + Math.max(1, p.tenantCount), 0))) *
            100
        )
      : 0;

  // Rent collection rate per month from monthly revenue
  const monthlyCollectionData = (dashboard?.monthlyRevenue || []).map((m) => ({
    month: m.month,
    collectionRate: m.income > 0 ? Math.min(100, Math.round((m.income / Math.max(1, m.income + (m.income * 0.1))) * 100)) : 0,
    income: m.income,
    expenses: m.expenses,
  }));

  // Maintenance by category/status
  const maintenanceByStatus: Record<string, number> = {};
  const maintenanceByPriority: Record<string, number> = {};
  (maintenanceData || []).forEach((m) => {
    maintenanceByStatus[m.status] = (maintenanceByStatus[m.status] || 0) + 1;
    maintenanceByPriority[m.priority] = (maintenanceByPriority[m.priority] || 0) + 1;
  });

  const maintenanceStatusData = Object.entries(maintenanceByStatus).map(([name, value]) => ({
    name: name.replace("_", " "),
    value,
  }));

  // Expense by category
  const expenseByCat: Record<string, number> = {};
  (expenseData || []).forEach((e) => {
    expenseByCat[e.category] = (expenseByCat[e.category] || 0) + e.amount;
  });

  const expenseCategoryData = Object.entries(expenseByCat).map(([name, value]) => ({
    name,
    value,
  }));

  // Property performance ranking
  const propertyRanking = [...(dashboard?.propertyBreakdown || [])].sort(
    (a, b) => {
      const aRate = a.expected > 0 ? a.collected / a.expected : 0;
      const bRate = b.expected > 0 ? b.collected / b.expected : 0;
      return bRate - aRate;
    }
  );

  // Revenue vs expenses monthly
  const revenueVsExpenses = (dashboard?.monthlyRevenue || []).map((m) => ({
    month: m.month,
    revenue: m.income,
    expenses: m.expenses,
    net: m.income - m.expenses,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Advanced Analytics</h1>
        <p className="text-muted-foreground">
          Comprehensive property portfolio analytics and insights
        </p>
      </div>

      {/* Top Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Collection Rate</p>
                <p className="text-2xl font-bold">{collectionRate}%</p>
              </div>
              <div className="size-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                {collectionRate >= 80 ? (
                  <TrendingUp className="size-5 text-emerald-500" />
                ) : (
                  <TrendingDown className="size-5 text-red-500" />
                )}
              </div>
            </div>
            <Progress value={collectionRate} className="h-2 mt-3" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Occupancy Rate</p>
                <p className="text-2xl font-bold">{occupancyRate}%</p>
              </div>
              <div className="size-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Home className="size-5 text-blue-500" />
              </div>
            </div>
            <Progress value={occupancyRate} className="h-2 mt-3" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Overdue Payments</p>
                <p className="text-2xl font-bold text-red-600">
                  {overdueData?.summary.overdueCount || 0}
                </p>
              </div>
              <div className="size-10 rounded-lg bg-red-500/10 flex items-center justify-center">
                <AlertTriangle className="size-5 text-red-500" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {formatCurrency(overdueData?.summary.totalDue || 0)} total due
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Leases Expiring</p>
                <p className="text-2xl font-bold text-orange-600">
                  {expiringData?.summary.total || 0}
                </p>
              </div>
              <div className="size-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <Calendar className="size-5 text-orange-500" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {expiringData?.summary.expiringIn30Days || 0} within 30 days
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rent Collection Rate Monthly */}
        <Card>
          <CardHeader>
            <CardTitle>Monthly Rent Collection</CardTitle>
          </CardHeader>
          <CardContent>
            {monthlyCollectionData.length > 0 ? (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyCollectionData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" className="text-xs" />
                    <YAxis
                      className="text-xs"
                      tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      formatter={(value?: number) =>
                        formatCurrency(value ?? 0)
                      }
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend />
                    <Bar
                      dataKey="income"
                      name="Collected"
                      fill="#059669"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-12">No data available</p>
            )}
          </CardContent>
        </Card>

        {/* Revenue vs Expenses */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue vs Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            {revenueVsExpenses.length > 0 ? (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={revenueVsExpenses}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" className="text-xs" />
                    <YAxis
                      className="text-xs"
                      tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      formatter={(value?: number) => formatCurrency(value ?? 0)}
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue"
                      stroke="#059669"
                      strokeWidth={2}
                      dot={{ fill: "#059669" }}
                    />
                    <Line
                      type="monotone"
                      dataKey="expenses"
                      name="Expenses"
                      stroke="#ef4444"
                      strokeWidth={2}
                      dot={{ fill: "#ef4444" }}
                    />
                    <Line
                      type="monotone"
                      dataKey="net"
                      name="Net Profit"
                      stroke="#0284c7"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={{ fill: "#0284c7" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-12">No data available</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Maintenance by Status */}
        <Card>
          <CardHeader>
            <CardTitle>Maintenance by Status</CardTitle>
          </CardHeader>
          <CardContent>
            {maintenanceStatusData.length > 0 ? (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={maintenanceStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {maintenanceStatusData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-12">No maintenance data</p>
            )}
          </CardContent>
        </Card>

        {/* Expenses by Category */}
        <Card>
          <CardHeader>
            <CardTitle>Expenses by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {expenseCategoryData.length > 0 ? (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseCategoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, value }) =>
                        `${name}: ${formatCurrency(value)}`
                      }
                    >
                      {expenseCategoryData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value?: number) => formatCurrency(value ?? 0)}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-12">No expense data</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Property Performance Ranking */}
      <Card>
        <CardHeader>
          <CardTitle>Property Performance Ranking</CardTitle>
        </CardHeader>
        <CardContent>
          {propertyRanking.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rank</TableHead>
                  <TableHead>Property</TableHead>
                  <TableHead>Tenants</TableHead>
                  <TableHead>Rent Expected</TableHead>
                  <TableHead>Rent Collected</TableHead>
                  <TableHead>Collection Rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {propertyRanking.map((property, index) => {
                  const rate =
                    property.expected > 0
                      ? Math.round(
                          (property.collected / property.expected) * 100
                        )
                      : 0;
                  return (
                    <TableRow key={property.id}>
                      <TableCell className="font-bold">#{index + 1}</TableCell>
                      <TableCell className="font-medium">
                        {property.name}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {property.tenantCount}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatCurrency(property.expected)}</TableCell>
                      <TableCell className="text-green-600 font-medium">
                        {formatCurrency(property.collected)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={rate} className="h-2 w-20" />
                          <span
                            className={`text-sm font-medium ${
                              rate >= 80
                                ? "text-green-600"
                                : rate >= 50
                                ? "text-yellow-600"
                                : "text-red-600"
                            }`}
                          >
                            {rate}%
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <p className="text-muted-foreground text-center py-8">
              No property data available
            </p>
          )}
        </CardContent>
      </Card>

      {/* Lease Expiry Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Lease Expiry Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          {expiringData && expiringData.all.length > 0 ? (
            <>
              <div className="flex flex-wrap gap-3 mb-4">
                <Badge className="bg-red-100 text-red-700">
                  Expired: {expiringData.summary.expired}
                </Badge>
                <Badge className="bg-orange-100 text-orange-700">
                  Within 30 days: {expiringData.summary.expiringIn30Days}
                </Badge>
                <Badge className="bg-yellow-100 text-yellow-700">
                  Within 60 days: {expiringData.summary.expiringIn60Days}
                </Badge>
                <Badge className="bg-blue-100 text-blue-700">
                  Within 90 days: {expiringData.summary.expiringIn90Days}
                </Badge>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Property</TableHead>
                    <TableHead>Rent</TableHead>
                    <TableHead>Lease End</TableHead>
                    <TableHead>Days Left</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expiringData.all.map((lease) => (
                    <TableRow key={lease.id}>
                      <TableCell className="font-medium">
                        {lease.name}
                      </TableCell>
                      <TableCell>{lease.property.name}</TableCell>
                      <TableCell>
                        {formatCurrency(lease.rentAmount)}
                      </TableCell>
                      <TableCell>{formatDate(lease.leaseEnd)}</TableCell>
                      <TableCell>
                        {lease.daysUntilExpiry !== null
                          ? lease.daysUntilExpiry < 0
                            ? `${Math.abs(lease.daysUntilExpiry)} days ago`
                            : `${lease.daysUntilExpiry} days`
                          : "N/A"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={urgencyColors[lease.urgency] || ""}
                        >
                          {lease.urgency}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          ) : (
            <p className="text-muted-foreground text-center py-8">
              No leases expiring within the next 90 days
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
