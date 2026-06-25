"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface ScenarioSimulatorProps {
  facilities: any[]
  predictions: any
  productionPlans: any
}

export default function ScenarioSimulator({ facilities, predictions, productionPlans }: ScenarioSimulatorProps) {
  const [scenarios, setScenarios] = useState<any[]>([])
  const [selectedScenario, setSelectedScenario] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const totalCapacity = facilities.reduce((sum, f) => sum + f.capacity, 0)

  const generateScenarios = async () => {
    if (!predictions || !productionPlans) return

    setLoading(true)
    try {
      const baseDemand = productionPlans.monthly.demand

      const scenariosList = [
        {
          id: 1,
          name: "Base Case",
          demandChange: 0,
          description: "Current predicted demand trajectory",
          color: "oklch(0.65 0.25 259)",
          type: "base",
        },
        {
          id: 2,
          name: "Demand +20%",
          demandChange: 0.2,
          description: "Market surge due to new market entry",
          color: "oklch(0.70 0.18 80)",
          type: "increase_20",
        },
        {
          id: 3,
          name: "Demand -15%",
          demandChange: -0.15,
          description: "Economic slowdown impact",
          color: "oklch(0.577 0.245 27.325)",
          type: "decrease_15",
        },
        {
          id: 4,
          name: "Demand +50%",
          demandChange: 0.5,
          description: "Major viral/seasonal event",
          color: "oklch(0.60 0.20 160)",
          type: "increase_50",
        },
      ]

      const calculatedScenarios = []

      for (const scenario of scenariosList) {
        const newDemand = Math.round(baseDemand * (1 + scenario.demandChange))
        const capacityAvailable = totalCapacity
        const utilizationRate = (newDemand / capacityAvailable) * 100
        const feasible = utilizationRate <= 100

        const alerts = []
        if (utilizationRate > 90) {
          alerts.push("🔴 Critical: Nearing capacity limits")
        } else if (utilizationRate > 75) {
          alerts.push("🟡 Warning: High utilization")
        }
        if (!feasible) {
          alerts.push("❌ Scenario not feasible with current setup")
        }
        if (scenario.demandChange > 0.3) {
          alerts.push("⚠️ May require supply chain adjustments")
        }

        calculatedScenarios.push({
          ...scenario,
          demand: newDemand,
          capacity: capacityAvailable,
          utilization: Math.round(utilizationRate),
          feasible,
          alerts,
        })
      }

      setScenarios(calculatedScenarios)
      setSelectedScenario(calculatedScenarios[0])
    } catch (error) {
      console.error("Scenario simulation error:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Scenario Simulator</h2>
          <p className="text-muted-foreground">Test different demand scenarios and capacity constraints</p>
        </div>
        <Button
          onClick={generateScenarios}
          disabled={!predictions || !productionPlans || loading}
          className="bg-primary hover:bg-primary/90"
        >
          {loading ? "Simulating..." : "Run Simulations"}
        </Button>
      </div>

      {scenarios.length > 0 && (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            {scenarios.map((scenario) => (
              <Card
                key={scenario.id}
                className={`bg-card border-2 cursor-pointer transition-all ${
                  selectedScenario?.id === scenario.id ? "border-primary" : "border-border hover:border-border"
                }`}
                onClick={() => setSelectedScenario(scenario)}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-foreground">{scenario.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div>
                    <p className="text-xs text-muted-foreground">Demand</p>
                    <p className="text-lg font-bold text-foreground">{scenario.demand.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Utilization</p>
                    <p
                      className={`text-lg font-bold ${
                        scenario.utilization > 90
                          ? "text-red-400"
                          : scenario.utilization > 75
                            ? "text-yellow-400"
                            : "text-green-400"
                      }`}
                    >
                      {scenario.utilization}%
                    </p>
                  </div>
                  <div className="w-full h-2 bg-muted rounded overflow-hidden">
                    <div
                      className={`h-full ${
                        scenario.utilization > 90
                          ? "bg-red-500"
                          : scenario.utilization > 75
                            ? "bg-yellow-500"
                            : "bg-green-500"
                      }`}
                      style={{ width: `${Math.min(100, scenario.utilization)}%` }}
                    />
                  </div>
                  {!scenario.feasible && <p className="text-xs text-red-400 font-semibold">Not Feasible</p>}
                </CardContent>
              </Card>
            ))}
          </div>

          {selectedScenario && (
            <>
              <div className="grid gap-6 md:grid-cols-2">
                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle>Scenario Comparison</CardTitle>
                    <CardDescription>Demand vs Capacity across scenarios</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {scenarios.map((scenario) => (
                        <div key={scenario.id}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-foreground font-medium">{scenario.name}</span>
                            <span className="text-muted-foreground">
                              {scenario.demand.toLocaleString()} / {scenario.capacity.toLocaleString()}
                            </span>
                          </div>
                          <div className="w-full h-3 bg-muted rounded overflow-hidden">
                            <div
                              className={`h-full ${
                                scenario.utilization > 90
                                  ? "bg-red-500"
                                  : scenario.utilization > 75
                                    ? "bg-yellow-500"
                                    : "bg-green-500"
                              }`}
                              style={{ width: `${Math.min(100, scenario.utilization)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle>{selectedScenario.name}</CardTitle>
                    <CardDescription>{selectedScenario.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-muted-foreground">Predicted Demand</span>
                        <span className="font-semibold text-foreground">
                          {selectedScenario.demand.toLocaleString()} units
                        </span>
                      </div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-muted-foreground">Available Capacity</span>
                        <span className="font-semibold text-foreground">
                          {selectedScenario.capacity.toLocaleString()} units
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Utilization Rate</span>
                        <span
                          className={`font-semibold text-lg ${
                            selectedScenario.utilization > 90
                              ? "text-red-400"
                              : selectedScenario.utilization > 75
                                ? "text-yellow-400"
                                : "text-green-400"
                          }`}
                        >
                          {selectedScenario.utilization}%
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground">STATUS</p>
                      {selectedScenario.feasible ? (
                        <p className="text-sm text-green-400 font-medium">✓ Scenario is feasible</p>
                      ) : (
                        <p className="text-sm text-red-400 font-medium">✗ Scenario not feasible</p>
                      )}
                    </div>

                    {selectedScenario.alerts.length > 0 && (
                      <div className="space-y-1 bg-muted/30 p-3 rounded border border-border">
                        {selectedScenario.alerts.map((alert: string, idx: number) => (
                          <p key={idx} className="text-xs text-muted-foreground">
                            {alert}
                          </p>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle>Impact Analysis</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div>
                      <p className="text-muted-foreground mb-1">Demand Change</p>
                      <p
                        className={`font-semibold ${
                          selectedScenario.demandChange > 0
                            ? "text-green-400"
                            : selectedScenario.demandChange < 0
                              ? "text-red-400"
                              : "text-muted-foreground"
                        }`}
                      >
                        {selectedScenario.demandChange > 0 ? "+" : ""}
                        {(selectedScenario.demandChange * 100).toFixed(0)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground mb-1">Actual vs Base</p>
                      <p className="font-semibold text-foreground">
                        {(selectedScenario.demand - productionPlans.monthly.demand).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground mb-1">Spare Capacity</p>
                      <p className="font-semibold text-foreground">
                        {Math.max(0, selectedScenario.capacity - selectedScenario.demand).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground mb-1">Buffer</p>
                      <p className="font-semibold text-foreground">
                        {(100 - selectedScenario.utilization).toFixed(0)}%
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </>
      )}

      {scenarios.length === 0 && (
        <Card className="bg-card border-border">
          <CardContent className="pt-6 text-center text-muted-foreground">
            <p>Click "Run Simulations" to generate scenario analysis</p>
            <p className="text-sm mt-2">Test different demand scenarios and capacity constraints</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
