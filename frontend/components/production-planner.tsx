"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface ProductionPlannerProps {
  predictions?: any;
  productionPlan?: any; // backend returns { "plantID": {...} }
  setProductionPlans?: (plans: any) => void;
}

export default function ProductionPlanner({
  predictions,
  productionPlan,
  setProductionPlans,
}: ProductionPlannerProps) {
  const [plan, setPlan] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const generatePlans = async () => {
    if (!predictions) return;
    setLoading(true);

    try {
      const response = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "plan", horizon: 1 }),
      });

      const json = await response.json();

      if (!json.success) {
        setLoading(false);
        return;
      }

      const p = json.result;

      // extract the ONLY plant
      const plantId = Object.keys(p)[0];
      const plantData = p[plantId];

      setPlan(plantData);
      setProductionPlans?.(plantData);
    } catch (e) {
      console.error("Plan generation error:", e);
    } finally {
      setLoading(false);
    }
  };

  // auto load backend plan
  useEffect(() => {
    if (productionPlan) {
      const id = Object.keys(productionPlan)[0];
      setPlan(productionPlan[id]);
    }
  }, [productionPlan]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Production Planner</h2>
          <p className="text-gray-400 text-sm">
            Optimize monthly production for the main factory
          </p>
        </div>

        <Button
          onClick={generatePlans}
          disabled={!predictions || loading}
          className="bg-blue-600 hover:bg-blue-700"
        >
          {loading ? "Generating..." : "Generate Production Plan"}
        </Button>
      </div>

      {/* empty state */}
      {!plan && (
        <Card className="bg-black border border-gray-800">
          <CardContent className="py-6 text-center text-gray-400">
            Upload CSV & run predictions to generate the plan.
          </CardContent>
        </Card>
      )}

      {/* PLAN DISPLAY */}
      {plan && (
        <>
          {/* SUMMARY */}
          <Card className="bg-black border border-gray-800">
            <CardHeader>
              <CardTitle>Main Factory – Monthly Output</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              <p className="text-4xl font-bold">
                {plan.total_allocated?.toLocaleString()} units
              </p>

              <div>
                <p className="text-sm text-gray-400 mb-1">Utilization</p>
                <div className="w-full h-2 bg-gray-800 rounded overflow-hidden">
                  <div
                    className="h-full bg-blue-600"
                    style={{ width: `${plan.utilization}%` }}
                  />
                </div>
                <p className="text-gray-300 text-sm mt-1">
                  {plan.utilization}% used
                </p>
              </div>
            </CardContent>
          </Card>

          {/* PRODUCT BREAKDOWN */}
          <Card className="bg-black border border-gray-800">
            <CardHeader>
              <CardTitle>Production Breakdown</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              {Object.entries(plan.allocations || {}).map(([product, qty]) => {
                const q = Number(qty);
                const pct =
                  plan.total_allocated > 0
                    ? (q / Number(plan.total_allocated)) * 100
                    : 0;

                return (
                  <div key={product}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-300">{product}</span>
                      <span className="font-semibold">{q.toLocaleString()}</span>
                    </div>

                    <div className="w-full h-2 bg-gray-800 rounded overflow-hidden">
                      <div
                        className="h-full bg-purple-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* RECOMMENDATIONS */}
          <Card className="bg-black border border-gray-800">
            <CardHeader>
              <CardTitle>Recommendations</CardTitle>
            </CardHeader>

            <CardContent className="space-y-2 text-sm">
              <p className="text-gray-300">
                • Increase output of high-demand items first.
              </p>
              <p className="text-gray-300">
                • Maintain utilization between 60% – 85%.
              </p>
              <p className="text-gray-300">
                • Avoid overloading a single production batch.
              </p>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
