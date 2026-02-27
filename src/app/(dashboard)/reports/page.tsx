"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Download } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface PnLData {
  periods: string[];
  properties: Array<{
    propertyId: string;
    propertyName: string;
    periods: Array<{
      period: string;
      income: number;
      expense: number;
      net: number;
    }>;
    totalIncome: number;
    totalExpense: number;
    totalNet: number;
  }>;
}

interface TaxSummary {
  year: string;
  totalIncome: number;
  totalExpenses: number;
  deductibleExpenses: number;
  netTaxable: number;
  expenseByCategory: Record<string, number>;
}

export default function ReportsPage() {
  const currentYear = new Date().getFullYear();
  const [startDate, setStartDate] = useState(`${currentYear}-01-01`);
  const [endDate, setEndDate] = useState(`${currentYear}-12-31`);
  const [taxYear, setTaxYear] = useState(String(currentYear));

  const { data: pnlData, isLoading: pnlLoading } = useQuery<PnLData>({
    queryKey: ["pnl", startDate, endDate],
    queryFn: async () => {
      const res = await fetch(`/api/reports/pnl?startDate=${startDate}&endDate=${endDate}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { data: taxData, isLoading: taxLoading } = useQuery<TaxSummary>({
    queryKey: ["tax-summary", taxYear],
    queryFn: async () => {
      const res = await fetch(`/api/reports/tax-summary?year=${taxYear}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const exportCSV = () => {
    if (!pnlData) return;

    const headers = ["Property", "Period", "Income", "Expenses", "Net"];
    const rows: string[][] = [];

    pnlData.properties.forEach((prop) => {
      prop.periods.forEach((p) => {
        rows.push([prop.propertyName, p.period, String(p.income), String(p.expense), String(p.net)]);
      });
      rows.push([prop.propertyName, "TOTAL", String(prop.totalIncome), String(prop.totalExpense), String(prop.totalNet)]);
    });

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pnl-report-${startDate}-to-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const grandTotalIncome = pnlData?.properties.reduce((s, p) => s + p.totalIncome, 0) || 0;
  const grandTotalExpense = pnlData?.properties.reduce((s, p) => s + p.totalExpense, 0) || 0;
  const grandTotalNet = grandTotalIncome - grandTotalExpense;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Financial Reports</h1>
        <p className="text-muted-foreground">P&L statements and tax summaries</p>
      </div>

      <Tabs defaultValue="pnl">
        <TabsList>
          <TabsTrigger value="pnl">Profit & Loss</TabsTrigger>
          <TabsTrigger value="tax">Tax Summary</TabsTrigger>
        </TabsList>

        <TabsContent value="pnl">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Profit & Loss Statement</CardTitle>
              <Button variant="outline" size="sm" onClick={exportCSV}>
                <Download className="size-4" />
                Export CSV
              </Button>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-4 mb-6">
                <div className="space-y-1">
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>

              {pnlLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : (
                <>
                  {pnlData?.properties.map((prop) => (
                    <div key={prop.propertyId} className="mb-6">
                      <h3 className="font-semibold text-lg mb-2">{prop.propertyName}</h3>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Period</TableHead>
                            <TableHead className="text-right">Income</TableHead>
                            <TableHead className="text-right">Expenses</TableHead>
                            <TableHead className="text-right">Net</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {prop.periods.map((p) => (
                            <TableRow key={p.period}>
                              <TableCell>{p.period}</TableCell>
                              <TableCell className="text-right text-green-600">{formatCurrency(p.income)}</TableCell>
                              <TableCell className="text-right text-red-600">{formatCurrency(p.expense)}</TableCell>
                              <TableCell className={`text-right font-medium ${p.net >= 0 ? "text-green-600" : "text-red-600"}`}>
                                {formatCurrency(p.net)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                        <TableFooter>
                          <TableRow>
                            <TableCell className="font-semibold">Total</TableCell>
                            <TableCell className="text-right font-semibold text-green-600">{formatCurrency(prop.totalIncome)}</TableCell>
                            <TableCell className="text-right font-semibold text-red-600">{formatCurrency(prop.totalExpense)}</TableCell>
                            <TableCell className={`text-right font-semibold ${prop.totalNet >= 0 ? "text-green-600" : "text-red-600"}`}>
                              {formatCurrency(prop.totalNet)}
                            </TableCell>
                          </TableRow>
                        </TableFooter>
                      </Table>
                    </div>
                  ))}

                  {/* Grand Total */}
                  <Card className="bg-muted/50">
                    <CardContent className="pt-6">
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div>
                          <p className="text-sm text-muted-foreground">Total Income</p>
                          <p className="text-xl font-bold text-green-600">{formatCurrency(grandTotalIncome)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Total Expenses</p>
                          <p className="text-xl font-bold text-red-600">{formatCurrency(grandTotalExpense)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Net Profit</p>
                          <p className={`text-xl font-bold ${grandTotalNet >= 0 ? "text-green-600" : "text-red-600"}`}>
                            {formatCurrency(grandTotalNet)}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tax">
          <Card>
            <CardHeader>
              <CardTitle>Tax Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-4 mb-6">
                <div className="space-y-1">
                  <Label>Year</Label>
                  <Input
                    type="number"
                    value={taxYear}
                    onChange={(e) => setTaxYear(e.target.value)}
                    className="w-[120px]"
                  />
                </div>
              </div>

              {taxLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : taxData ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card>
                      <CardContent className="pt-6 text-center">
                        <p className="text-sm text-muted-foreground">Annual Income</p>
                        <p className="text-xl font-bold text-green-600">{formatCurrency(taxData.totalIncome)}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-6 text-center">
                        <p className="text-sm text-muted-foreground">Total Expenses</p>
                        <p className="text-xl font-bold text-red-600">{formatCurrency(taxData.totalExpenses)}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-6 text-center">
                        <p className="text-sm text-muted-foreground">Deductible Expenses</p>
                        <p className="text-xl font-bold text-blue-600">{formatCurrency(taxData.deductibleExpenses)}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-6 text-center">
                        <p className="text-sm text-muted-foreground">Net Taxable</p>
                        <p className="text-xl font-bold">{formatCurrency(taxData.netTaxable)}</p>
                      </CardContent>
                    </Card>
                  </div>

                  <div>
                    <h3 className="font-semibold mb-3">Expense Breakdown by Category</h3>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Category</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                          <TableHead>Deductible</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {Object.entries(taxData.expenseByCategory).map(([cat, amt]) => (
                          <TableRow key={cat}>
                            <TableCell className="capitalize">{cat}</TableCell>
                            <TableCell className="text-right font-medium">{formatCurrency(amt)}</TableCell>
                            <TableCell>
                              {["maintenance", "tax", "insurance", "mortgage", "utility"].includes(cat) ? (
                                <Badge className="bg-green-100 text-green-700">Yes</Badge>
                              ) : (
                                <Badge variant="secondary">No</Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
