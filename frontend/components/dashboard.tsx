"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface DashboardProps {
  facilities: any[]
  products: any[]
  predictions: any
  productionPlans: any
}

export default function Dashboard({ facilities, products, predictions, productionPlans }: DashboardProps) {
  const totalCapacity = facilities.reduce((sum, f) => sum + f.capacity, 0)

  const utilizationRate = predictions
    ? Math.round(
        (Object.values(predictions.regionalDemand).reduce(
          (sum: number, d: any) => sum + d.demand,
          0,
        ) /
          totalCapacity) *
          100,
      )
    : 0

  const capacityData = facilities.map((f) => ({
    name: f.location,
    capacity: f.capacity,
  }))

  const regionDemandData = predictions
    ? Object.entries(predictions.regionalDemand).map(([region, demand]: [string, any]) => ({
        name: region,
        demand: demand.demand,
        confidence: demand.confidence,
      }))
    : []

  const productMixData = products.map((p) => {
    const totalDemand = Object.values(predictions?.regionalDemand || {}).reduce(
      (sum: number, d: any) => sum + d.demand,
      0,
    )
    return {
      name: p.name,
      value: Math.round(totalDemand / products.length),
    }
  })

  return (
    <div className="space-y-6 text-foreground">
      {/* KPIs */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-card border border-border shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Capacity</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{totalCapacity.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground mt-1">units/month</p>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Production Units</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{facilities.length}</p>
            <p className="text-xs text-muted-foreground mt-1">locations</p>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Predicted Demand</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {predictions
                ? Object.values(predictions.regionalDemand)
                    .reduce((sum: number, d: any) => sum + d.demand, 0)
                    .toLocaleString()
                : "—"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">units/month</p>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Utilization</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{utilizationRate}%</p>
            <p className="text-xs text-muted-foreground mt-1">capacity usage</p>
          </CardContent>
        </Card>
      </div>

      {/* Production Capacity */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-card border border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-foreground">Production Capacity by Location</CardTitle>
            <CardDescription className="text-muted-foreground">
              Monthly capacity across all facilities
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {capacityData.map((item) => {
                const max = Math.max(...capacityData.map((d) => d.capacity))
                const pct = (item.capacity / max) * 100
                return (
                  <div key={item.name}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-foreground font-medium">{item.name}</span>
                      <span className="text-muted-foreground">{item.capacity.toLocaleString()}</span>
                    </div>
                    <div className="w-full h-3 bg-muted rounded overflow-hidden">
                      <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Regional Demand */}
        <Card className="bg-card border border-border shadow-sm">
          <CardHeader>
            <CardTitle>Predicted Demand by Region</CardTitle>
            <CardDescription className="text-muted-foreground">
              Next month forecast with confidence scores
            </CardDescription>
          </CardHeader>

          <CardContent>
            <div className="space-y-4">
              {regionDemandData.map((item) => {
                const max = Math.max(...regionDemandData.map((d) => d.demand))
                const pct = (item.demand / max) * 100
                return (
                  <div key={item.name}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-foreground font-medium">{item.name}</span>
                      <span className="text-muted-foreground">{item.confidence}%</span>
                    </div>
                    <div className="w-full h-3 bg-muted rounded overflow-hidden">
                      <div className="h-full bg-primary/80 transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Product Mix + Assumptions */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-card border border-border shadow-sm">
          <CardHeader>
            <CardTitle>Product Mix</CardTitle>
            <CardDescription className="text-muted-foreground">
              Estimated demand distribution
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {productMixData.map((item) => {
                const total = productMixData.reduce((sum, p) => sum + p.value, 0)
                const pct = (item.value / total) * 100
                return (
                  <div key={item.name}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-foreground">{item.name}</span>
                      <span className="font-semibold text-card-foreground">
                        {item.value.toLocaleString()}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-muted rounded overflow-hidden">
                      <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border shadow-sm">
          <CardHeader>
            <CardTitle>Key Assumptions</CardTitle>
            <CardDescription className="text-muted-foreground">
              Platform prediction methodology
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3 text-sm">
            <div className="space-y-1">
              <p className="font-medium text-foreground">Logistic Regression Model</p>
              <ul className="text-muted-foreground space-y-0.5 ml-4">
                <li>• Historical sales trends</li>
                <li>• Regional population & demographics</li>
                <li>• Seasonal festivals & holidays</li>
                <li>• Climate patterns</li>
              </ul>
            </div>

            <div className="space-y-1">
              <p className="font-medium text-foreground">Optimization Goals</p>
              <ul className="text-muted-foreground space-y-0.5 ml-4">
                <li>• Minimize inventory costs</li>
                <li>• Maximize capacity utilization</li>
                <li>• Meet regional demand targets</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
