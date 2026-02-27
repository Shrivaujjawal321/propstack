"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Building2, Home, Store, HelpCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface PropertyItem {
  id: string;
  name: string;
  address: string;
  type: string;
  units: number;
  tenantCount: number;
  rentCollected: number;
  rentExpected: number;
  collectionPct: number;
}

const typeIcons: Record<string, React.ReactNode> = {
  apartment: <Building2 className="size-5" />,
  house: <Home className="size-5" />,
  commercial: <Store className="size-5" />,
  other: <HelpCircle className="size-5" />,
};

const typeColors: Record<string, string> = {
  apartment: "bg-blue-100 text-blue-700",
  house: "bg-green-100 text-green-700",
  commercial: "bg-purple-100 text-purple-700",
  other: "bg-gray-100 text-gray-700",
};

export default function PropertiesPage() {
  const { data: properties, isLoading } = useQuery<PropertyItem[]>({
    queryKey: ["properties"],
    queryFn: async () => {
      const res = await fetch("/api/properties");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Properties</h1>
          <p className="text-muted-foreground">Manage your property portfolio</p>
        </div>
        <Button asChild>
          <Link href="/properties/new">
            <Plus className="size-4" />
            Add Property
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className="pt-6">
                <Skeleton className="h-6 w-40 mb-2" />
                <Skeleton className="h-4 w-60 mb-4" />
                <Skeleton className="h-2 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {properties?.map((property) => (
            <Link href={`/properties/${property.id}`} key={property.id}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`size-10 rounded-lg flex items-center justify-center ${typeColors[property.type] || typeColors.other}`}>
                        {typeIcons[property.type] || typeIcons.other}
                      </div>
                      <div>
                        <h3 className="font-semibold">{property.name}</h3>
                        <p className="text-xs text-muted-foreground">{property.address}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <Badge variant="outline" className="capitalize">{property.type}</Badge>
                    <Badge variant="secondary">{property.units} unit{property.units > 1 ? "s" : ""}</Badge>
                    <Badge variant="secondary">{property.tenantCount} tenant{property.tenantCount !== 1 ? "s" : ""}</Badge>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-muted-foreground">Rent Collection</span>
                      <span className="font-medium">{property.collectionPct}%</span>
                    </div>
                    <Progress value={property.collectionPct} className="h-2" />
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatCurrency(property.rentCollected)} / {formatCurrency(property.rentExpected)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
