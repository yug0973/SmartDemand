"use client";

import { useState } from "react";
import DemandPredictor from "@/components/demand-predictor";

function RegionalCards({ regional }: any) {
  if (!regional) return null;

  return (
    <div className="grid md:grid-cols-3 gap-4">
      {Object.entries(regional).map(([region, products]: any) => {
        const total = Object.values(products).reduce(
          (sum: number, v: any) => sum + (v.quantity || 0),
          0
        );

        const avgConf = Math.round(
          Object.values(products).reduce((sum: number, p: any) => sum + (p.confidence || 0), 0) /
            Object.keys(products).length || 0
        );

        return (
          <div
            key={region}
            className="p-4 bg-card border border-border rounded-lg shadow-sm"
          >
            <h4 className="font-semibold text-card-foreground">{region}</h4>
            <p className="text-2xl font-bold text-card-foreground">
              {total.toLocaleString()}
            </p>
            <p className="text-muted-foreground text-sm">Confidence: {avgConf}%</p>
          </div>
        );
      })}
    </div>
  );
}

function ProductBars({ productDemand, total }: any) {
  if (!productDemand) return null;

  return (
    <div className="space-y-3">
      {productDemand.map((p: any) => {
        const pct = total > 0 ? Math.round((p.demand / total) * 100) : 0;

        return (
          <div key={p.name} className="flex items-center gap-4">
            <div className="w-32 text-sm font-medium text-card-foreground">{p.name}</div>

            <div className="flex-1 bg-muted h-3 rounded overflow-hidden">
              <div className="bg-primary h-full" style={{ width: `${pct}%` }} />
            </div>

            <div className="w-16 text-right text-sm text-card-foreground">{p.demand}</div>
          </div>
        );
      })}
    </div>
  );
}

export default function Page() {
  const [result, setResult] = useState<any>(null);

  // helper to combine multiple plants into single view
  const makeCombinedPlant = (productionPlan: any) => {
    if (!productionPlan || typeof productionPlan !== "object") return null;

    const plantEntries = Object.values<any>(productionPlan);
    // combine allocations per product
    const combinedAllocations: Record<string, number> = {};
    let combinedTotalAllocated = 0;
    // compute weighted utilization (utilization * allocated) to get realistic combined utilization
    let weightedUtil = 0;

    plantEntries.forEach((p: any) => {
      const allocs = p.allocations || {};
      for (const [prod, qty] of Object.entries(allocs)) {
        const n = Number(qty || 0);
        combinedAllocations[prod] = (combinedAllocations[prod] || 0) + n;
      }
      const t = Number(p.total_allocated || 0);
      combinedTotalAllocated += t;
      weightedUtil += (Number(p.utilization || 0) * t);
    });

    const combinedUtilization =
      combinedTotalAllocated > 0 ? Math.round(weightedUtil / combinedTotalAllocated) : 0;

    return {
      name: "Main Factory (Combined)",
      allocations: combinedAllocations,
      total_allocated: combinedTotalAllocated,
      utilization: combinedUtilization,
    };
  };

  // compute multi-month projection from baseline allocated units
  const makeMultiMonth = (baselineAllocated: number) => {
    const oneM = Math.round(baselineAllocated);
    const twoM = Math.round(oneM * 1.08);
    const sixM = Math.round(oneM * 1.25);
    return { oneM, twoM, sixM };
  };

  // helper to compute scenario totals
  const scenarioTotal = (scenarioObj: any) => {
    if (!scenarioObj) return 0;
    let tot = 0;
    for (const region of Object.values<any>(scenarioObj)) {
      for (const product of Object.values<any>(region)) {
        tot += Number(product.quantity || 0);
      }
    }
    return tot;
  };

  return (
    <main className="min-h-screen bg-background p-6 text-foreground">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Demand Analysis Platform</h1>
          <p className="text-muted-foreground">CSV-powered hybrid forecasting</p>
        </div>

        {/* Upload area */}
        <DemandPredictor onResults={setResult} />

        {/* Placeholder */}
        {!result && (
          <div className="p-6 bg-card border border-border rounded-lg shadow-sm text-center text-muted-foreground">
            Upload a CSV to generate predictions.
          </div>
        )}

        {/* Dashboard */}
        {result && (
          <>
            {/* KPI Cards */}
            <div className="grid md:grid-cols-3 gap-4">
              <div className="p-4 bg-card border border-border rounded-lg shadow-sm">
                <p className="text-sm text-muted-foreground">Total Demand</p>
                <p className="text-3xl font-bold text-card-foreground">
                  {Number(result.totalDemand || 0).toLocaleString()}
                </p>
              </div>

              <div className="p-4 bg-card border border-border rounded-lg shadow-sm">
                <p className="text-sm text-muted-foreground">Regions</p>
                <p className="text-3xl font-bold text-card-foreground">
                  {Object.keys(result.regionalDemand || {}).length}
                </p>
              </div>

              <div className="p-4 bg-card border border-border rounded-lg shadow-sm">
                <p className="text-sm text-muted-foreground">Products</p>
                <p className="text-3xl font-bold text-card-foreground">
                  {result.productDemand?.length || 0}
                </p>
              </div>
            </div>

            {/* Regional Demand */}
            <div className="p-4 bg-card border border-border rounded-lg shadow-sm">
              <h3 className="font-semibold text-card-foreground mb-4">Regional Demand</h3>
              <RegionalCards regional={result.regionalDemand} />
            </div>

            {/* Product Breakdown */}
            <div className="p-4 bg-card border border-border rounded-lg shadow-sm">
              <h3 className="font-semibold text-card-foreground mb-4">Product Demand Breakdown</h3>
              <ProductBars productDemand={result.productDemand} total={result.totalDemand || 0} />
            </div>

            {/* Production Plan (Combined Single Factory) */}
            <div className="p-4 bg-card border border-border rounded-lg shadow-sm">
              <h3 className="font-semibold text-card-foreground mb-4">Multi-Month Production Plan</h3>

              {(() => {
                const combined = makeCombinedPlant(result.productionPlan || {});
                if (!combined) {
                  return <p className="text-muted-foreground">No production plan available.</p>;
                }

                const multi = makeMultiMonth(combined.total_allocated || 0);

                // display small KPI row for 1/2/6 months and bars
                const mm = [
                  { label: "1 Month", value: multi.oneM, subtitle: "monthly" },
                  { label: "2 Months", value: multi.twoM, subtitle: "bi-monthly" },
                  { label: "6 Months", value: multi.sixM, subtitle: "6-month" },
                ];

                return (
                  <div className="space-y-4">
                    {/* Combined factory summary */}
                    <div className="p-4 border border-border rounded bg-background">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="text-lg font-semibold text-foreground">{combined.name}</h4>
                          <p className="text-sm text-muted-foreground mt-1">
                            Total Allocated: <span className="font-semibold text-foreground">{combined.total_allocated}</span>
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Utilization: <span className="font-semibold text-foreground">{combined.utilization}%</span>
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">Baseline demand</p>
                          <p className="text-2xl font-bold text-card-foreground">{(result.totalDemand || 0).toLocaleString()}</p>
                        </div>
                      </div>
                    </div>

                    {/* Multi-month cards */}
                    <div className="grid md:grid-cols-3 gap-3">
                      {mm.map((m) => {
                        const pct = combined.total_allocated > 0 ? Math.round((m.value / combined.total_allocated) * 100) : 0;
                        return (
                          <div key={m.label} className="p-3 border border-border rounded bg-background">
                            <p className="text-sm text-muted-foreground">{m.label}</p>
                            <p className="text-xl font-bold text-foreground">{m.value.toLocaleString()}</p>
                            <div className="mt-2">
                              <div className="w-full h-2 bg-muted rounded overflow-hidden">
                                <div className="h-full bg-primary" style={{ width: `${Math.min(100, pct)}%` }} />
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">{pct}% of current baseline allocation</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Product allocations (combined) */}
                    <div className="p-4 border border-border rounded bg-background">
                      <h4 className="font-semibold text-foreground mb-2">Product Allocations (Combined)</h4>
                      {Object.entries(combined.allocations).map(([product, qty]) => {
                        const q = Number(qty || 0);
                        const pct = combined.total_allocated > 0 ? Math.round((q / combined.total_allocated) * 100) : 0;
                        return (
                          <div key={product} className="mb-3">
                            <div className="flex justify-between text-sm mb-1 text-foreground">
                              <span>{product}</span>
                              <span>{q.toLocaleString()}</span>
                            </div>

                            <div className="w-full h-2 bg-muted rounded overflow-hidden">
                              <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Scenario Simulation */}
            <div className="p-4 bg-card border border-border rounded-lg shadow-sm">
              <h3 className="font-semibold text-card-foreground mb-4">Scenario Simulation</h3>

              <div className="grid md:grid-cols-3 gap-4">
                {["increase_20", "decrease_15", "increase_50"].map((sc) => {
                  const scenario = result.scenarios?.[sc];
                  const total = scenario ? scenarioTotal(scenario) : 0;
                  const baseline = result.totalDemand || 0;
                  const diff = baseline > 0 ? Math.round(((total - baseline) / baseline) * 100) : 0;
                  return (
                    <div key={sc} className="p-4 border border-border rounded-lg bg-muted/30">
                      <h4 className="font-semibold text-card-foreground">{sc.replace("_", " ").toUpperCase()}</h4>
                      <p className="text-muted-foreground mt-2">Total demand: <strong className="text-foreground">{total.toLocaleString()}</strong></p>
                      <p className="text-sm mt-1 text-muted-foreground">
                        Change vs baseline: <strong className={diff >= 0 ? "text-green-400" : "text-red-400"}>{diff >= 0 ? `+${diff}%` : `${diff}%`}</strong>
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
