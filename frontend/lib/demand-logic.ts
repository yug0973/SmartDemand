export function calculateSeasonalFactor(month: string): number {
  const seasonalFactors: Record<string, number> = {
    Jan: 0.9,
    Feb: 0.85,
    Mar: 1.1,
    Apr: 1.2,
    May: 1.0,
    Jun: 1.15,
    Jul: 1.25,
    Aug: 1.2,
    Sep: 1.1,
    Oct: 0.95,
    Nov: 1.3,
    Dec: 1.4,
  }
  return seasonalFactors[month] || 1.0
}

export function calculateClimateFactor(climate: string): number {
  const climateFactors: Record<string, number> = {
    dry: 1.05,
    humid: 1.1,
    cold: 1.15,
    mild: 1.0,
  }
  return climateFactors[climate] || 1.0
}

// Sigmoid function - core of logistic regression
export function sigmoid(x: number): number {
  try {
    return 1 / (1 + Math.exp(-x))
  } catch {
    return 0.5
  }
}

// Helper: map month_number (1-12) directly to seasonal factor
const seasonalMapByNumber: Record<number, number> = {
  1: 0.9,
  2: 0.85,
  3: 1.1,
  4: 1.2,
  5: 1.0,
  6: 1.15,
  7: 1.25,
  8: 1.2,
  9: 1.1,
  10: 0.95,
  11: 1.3,
  12: 1.4,
}

// Logistic regression for demand prediction
export function predictDemand(data: any): Record<string, any> {
  const predictions: Record<string, any> = {}

  // csvRows is expected to be an array of uploaded CSV rows (objects)
  // with columns: population, month_number, region_type, past_sales, festival, product
  const csvRows = Array.isArray(data.csvRows) ? data.csvRows : []

  for (const region of data.regions) {
    const regionId = region.id
    predictions[regionId] = {}

    for (const product of data.products) {
      const productId = product.id

      // Find historical baseline from sales data
      const matchingSales = data.historicalSales.filter((s: any) => s.region === regionId && s.product === productId)

      let baseline = 4000 // Default baseline
      if (matchingSales.length > 0) {
        baseline = matchingSales.reduce((sum: number, s: any) => sum + s.quantity, 0) / matchingSales.length
      }

      // ===== DYNAMIC seasonal factor from CSV month_number (direct mapping) =====
      // We try to find CSV rows that correspond to this region and product.
      // CSV sample uses "region_type" (like 'Urban','Rural') — some region definitions may use different ids.
      // We'll match CSV rows by:
      //  - r.region_type === region.id OR
      //  - r.region_type === region.region_type (if region has that property)
      //  - r.product exactly equals product.id or product.name (try both)
      let seasonal = 1.0
      try {
        const matchingRows = csvRows.filter((r: any) => {
          if (!r) return false
          const regionMatch =
            (r.region_type && (r.region_type === regionId || r.region_type === region.region_type)) ||
            (r.region && r.region === regionId)
          const productMatch =
            (r.product && (r.product === productId || r.product === product.name))
          return regionMatch && productMatch
        })

        if (matchingRows.length > 0) {
          // average month_number across matched rows
          const avgMonth =
            matchingRows.reduce((s: number, r: any) => s + Number(r.month_number || 1), 0) / matchingRows.length
          const monthNum = Math.max(1, Math.min(12, Math.round(avgMonth)))
          seasonal = seasonalMapByNumber[monthNum] || 1.0
        } else {
          // If no matching CSV rows, fallback to previous behaviour:
          // use a default month mapping if region has a defaultMonth property, or keep 1.0
          if (region.defaultMonth && typeof region.defaultMonth === "number") {
            const m = Math.max(1, Math.min(12, Math.round(region.defaultMonth)))
            seasonal = seasonalMapByNumber[m] || 1.0
          } else {
            seasonal = 1.0
          }
        }
      } catch (err) {
        seasonal = 1.0
      }
      // =====================================================================

      const climate = calculateClimateFactor(region.climate)
      const popFactor = Math.min(1.5, region.population / 50000000) // Normalized 0-1.5
      const trend = region.historicalTrend // 1.05-1.15 range

      // Weights based on importance: seasonal (0.25), climate (0.20), population (0.30), trend (0.25)
      const features = [
        (seasonal - 1) * 0.25, // Seasonal deviation from 1.0, weighted 0.25
        (climate - 1) * 0.2, // Climate deviation, weighted 0.20
        (popFactor - 0.75) * 0.3, // Population centered around 0.75, weighted 0.30
        (trend - 1.1) * 0.25, // Trend centered around 1.1, weighted 0.25
      ]

      const weightedScore = features.reduce((sum, f) => sum + f, 0)

      // Apply sigmoid function - converts weighted score to probability [0, 1]
      const demandProbability = sigmoid(weightedScore * 2.5) // Scale factor for better separation

      // Confidence increases when probability is extreme (clearer decision)
      let confidence = 0.75 + Math.abs(demandProbability - 0.5) * 0.4
      confidence = Math.min(0.95, Math.max(0.75, confidence))

      let demandLevel = "low"
      let multiplier = 0.8
      if (demandProbability > 0.7) {
        demandLevel = "high"
        multiplier = 1.25
      } else if (demandProbability > 0.4) {
        demandLevel = "medium"
        multiplier = 1.0
      }

      const predictedQuantity = baseline * multiplier

      predictions[regionId][productId] = {
        quantity: Math.round(predictedQuantity),
        demand_level: demandLevel,
        confidence: Math.round(confidence * 100),
        factors: {
          seasonal: Math.round(seasonal * 100) / 100,
          climate: Math.round(climate * 100) / 100,
          population: Math.round(popFactor * 100) / 100,
          trend: Math.round(trend * 100) / 100,
        },
        probability: Math.round(demandProbability * 100) / 100,
      }
    }
  }

  return predictions
}

// Generate production plans for different time horizons (SINGLE PLANT)
export function generateProductionPlan(predictions: any, facilities: any, horizonMonths: number): Record<string, any> {
  // Use only the first facility (single plant mode)
  const facility = Array.isArray(facilities) && facilities.length > 0 ? facilities[0] : null

  const plan: Record<string, any> = {}

  // Aggregate demand across all regions for each product
  const totalDemand: Record<string, number> = {}
  for (const regionId in predictions) {
    const products = predictions[regionId]
    for (const productId in products) {
      const pred = products[productId]
      if (!totalDemand[productId]) {
        totalDemand[productId] = 0
      }
      totalDemand[productId] += pred.quantity
    }
  }

  // Growth factor: 5% monthly growth assumption
  const growthFactor = 1.0 + (horizonMonths - 1) * 0.05

  // If no facility provided, still return aggregated totals in a default structure
  const total = Object.values(totalDemand).reduce((s, v) => s + v, 0)
  const finalTotal = Math.round(total * growthFactor)

  if (!facility) {
    // Return a virtual single-facility plan
    plan["main"] = {
      name: "Main Factory",
      allocations: Object.keys(totalDemand).reduce((acc: any, pid: string) => {
        const share = total > 0 ? totalDemand[pid] / total : 0
        acc[pid] = Math.round(finalTotal * share)
        return acc
      }, {}),
      total_allocated: finalTotal,
      utilization: 0,
      horizon_months: horizonMonths,
    }
    return plan
  }

  // Allocate everything to the single facility proportionally
  const allocations: Record<string, number> = {}
  for (const pid in totalDemand) {
    const share = total > 0 ? totalDemand[pid] / total : 0
    allocations[pid] = Math.round(finalTotal * share)
  }

  const utilization = facility.capacity
    ? Math.min(100, Math.round((finalTotal / facility.capacity) * 100))
    : 100

  plan[facility.id] = {
    name: facility.name || "Main Factory",
    allocations,
    total_allocated: finalTotal,
    utilization,
    horizon_months: horizonMonths,
  }

  return plan
}

// Simulate different demand scenarios
export function simulateScenario(predictions: any, facilities: any, scenarioType: string): Record<string, any> {
  const multipliers: Record<string, number> = {
    increase_20: 1.2,
    decrease_15: 0.85,
    increase_50: 1.5,
  }

  const multiplier = multipliers[scenarioType] || 1.0

  const simulated: Record<string, any> = {}
  for (const regionId in predictions) {
    simulated[regionId] = {}
    const products = predictions[regionId]
    for (const productId in products) {
      const pred = products[productId]
      simulated[regionId][productId] = {
        ...pred,
        quantity: Math.round(pred.quantity * multiplier),
        original_quantity: pred.quantity,
      }
    }
  }

  return simulated
}
