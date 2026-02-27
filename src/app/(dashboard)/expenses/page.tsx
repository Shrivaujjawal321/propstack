"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

interface ExpenseItem {
  id: string;
  category: string;
  description: string;
  amount: number;
  date: string;
  property: { id: string; name: string };
}

const categoryColors: Record<string, string> = {
  maintenance: "bg-orange-100 text-orange-700",
  tax: "bg-red-100 text-red-700",
  insurance: "bg-blue-100 text-blue-700",
  mortgage: "bg-purple-100 text-purple-700",
  utility: "bg-yellow-100 text-yellow-700",
  other: "bg-gray-100 text-gray-700",
};

export default function ExpensesPage() {
  const [filterCategory, setFilterCategory] = useState("all");

  const queryParams = new URLSearchParams();
  if (filterCategory !== "all") queryParams.set("category", filterCategory);

  const { data: expenses, isLoading } = useQuery<ExpenseItem[]>({
    queryKey: ["expenses", filterCategory],
    queryFn: async () => {
      const res = await fetch(`/api/expenses?${queryParams.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const totalAmount = expenses?.reduce((s, e) => s + e.amount, 0) || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Expenses</h1>
          <p className="text-muted-foreground">Track property expenses</p>
        </div>
        <Button asChild>
          <Link href="/expenses/new">
            <Plus className="size-4" />
            Add Expense
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="maintenance">Maintenance</SelectItem>
            <SelectItem value="tax">Tax</SelectItem>
            <SelectItem value="insurance">Insurance</SelectItem>
            <SelectItem value="mortgage">Mortgage</SelectItem>
            <SelectItem value="utility">Utility</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
        {expenses && expenses.length > 0 && (
          <div className="ml-auto text-sm text-muted-foreground">
            Total: <span className="font-semibold text-foreground">{formatCurrency(totalAmount)}</span> ({expenses.length} entries)
          </div>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Expense Records</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !expenses?.length ? (
            <p className="text-muted-foreground text-center py-8">No expenses found</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Property</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell>{formatDate(expense.date)}</TableCell>
                    <TableCell>{expense.property.name}</TableCell>
                    <TableCell>
                      <Badge className={categoryColors[expense.category] || ""}>
                        {expense.category}
                      </Badge>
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
    </div>
  );
}
