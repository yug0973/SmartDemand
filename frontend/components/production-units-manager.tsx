"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface Facility {
  id: string
  name: string
  location: string
  capacity: number
  products: string[]
  lat: number
  lng: number
}

interface ProductionUnitsManagerProps {
  facilities: Facility[]
  setFacilities: (facilities: Facility[]) => void
}

export default function ProductionUnitsManager({ facilities, setFacilities }: ProductionUnitsManagerProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState<Facility | null>(null)

  const startEdit = (facility: Facility) => {
    setEditingId(facility.id)
    setFormData({ ...facility })
  }

  const saveEdit = () => {
    if (formData && editingId) {
      setFacilities(facilities.map((f) => (f.id === editingId ? formData : f)))
      setEditingId(null)
      setFormData(null)
    }
  }

  const addFacility = () => {
    const newFacility: Facility = {
      id: Date.now().toString(),
      name: "New Facility",
      location: "Location",
      capacity: 5000,
      products: [],
      lat: 0,
      lng: 0,
    }
    setFacilities([...facilities, newFacility])
  }

  const deleteFacility = (id: string) => {
    setFacilities(facilities.filter((f) => f.id !== id))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Production Units</h2>
          <p className="text-muted-foreground">Manage your production facilities and capacity</p>
        </div>
        <Button onClick={addFacility} className="bg-primary hover:bg-primary/90">
          + Add Facility
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {facilities.map((facility) => (
          <Card key={facility.id} className="bg-card border-border">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-foreground">{facility.name}</CardTitle>
                  <CardDescription>{facility.location}</CardDescription>
                </div>
                <div className="flex gap-2">
                  {editingId !== facility.id ? (
                    <>
                      <Button size="sm" variant="outline" onClick={() => startEdit(facility)} className="text-xs">
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => deleteFacility(facility.id)}
                        className="text-xs"
                      >
                        Delete
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" onClick={saveEdit} className="text-xs bg-primary">
                      Save
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {editingId === facility.id && formData ? (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Name</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full mt-1 px-2 py-1 bg-background border border-border rounded text-foreground text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Location</label>
                    <input
                      type="text"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="w-full mt-1 px-2 py-1 bg-background border border-border rounded text-foreground text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Monthly Capacity</label>
                    <input
                      type="number"
                      value={formData.capacity}
                      onChange={(e) => setFormData({ ...formData, capacity: Number.parseInt(e.target.value) })}
                      className="w-full mt-1 px-2 py-1 bg-background border border-border rounded text-foreground text-sm"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Monthly Capacity</span>
                    <span className="font-semibold text-foreground">{facility.capacity.toLocaleString()} units</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Products</span>
                    <span className="text-sm text-accent">{facility.products.length} types</span>
                  </div>
                  <div className="flex gap-1 flex-wrap">
                    {facility.products.map((product) => (
                      <span key={product} className="px-2 py-1 bg-primary/10 text-primary text-xs rounded">
                        {product}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle>Capacity Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Total Capacity:</span>
              <span className="font-semibold text-foreground">
                {facilities.reduce((sum, f) => sum + f.capacity, 0).toLocaleString()} units/month
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Average per Facility:</span>
              <span className="font-semibold text-foreground">
                {Math.round(facilities.reduce((sum, f) => sum + f.capacity, 0) / facilities.length).toLocaleString()}{" "}
                units/month
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
