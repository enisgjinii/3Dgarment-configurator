'use client';

import * as React from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Trash2, Plus, RefreshCw } from 'lucide-react';

interface DesignColor {
  id: string;
  name: string;
  hex: string;
  category: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export default function ColorsPage() {
  const [colors, setColors] = React.useState<DesignColor[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [name, setName] = React.useState('');
  const [hex, setHex] = React.useState('#ffffff');
  const [price, setPrice] = React.useState(0);
  const [category, setCategory] = React.useState('palette');
  const supabase = createClient();

  React.useEffect(() => {
    fetchColors();
  }, []);

  async function fetchColors() {
    setLoading(true);
    const { data, error } = await supabase
      .from('design_colors')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) setColors(data as DesignColor[]);
    setLoading(false);
  }

  async function handleAddColor() {
    if (!name.trim() || !hex) return;
    const { data, error } = await supabase
      .from('design_colors')
      .insert({ name, hex, price, category })
      .select();
    if (!error && data) {
      setName('');
      setHex('#ffffff');
      setPrice(0);
      setColors((prev) => [data[0] as DesignColor, ...prev]);
      // Notify client pickers that colors changed so they can re-fetch
      window.dispatchEvent(new Event('colorsChanged'));
    }
  }

  async function handleToggleActive(id: string, active: boolean) {
    await supabase.from('design_colors').update({ is_active: !active }).eq('id', id);
    fetchColors();
    window.dispatchEvent(new Event('colorsChanged'));
  }

  async function handleDelete(id: string) {
    await supabase.from('design_colors').delete().eq('id', id);
    setColors((prev) => prev.filter((c) => c.id !== id));
    window.dispatchEvent(new Event('colorsChanged'));
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold">Colors</h2>
        <p className="text-muted-foreground">Manage palette colors for clients</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add Color</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-2 items-end">
          <div className="flex-1">
            <Label>Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Color name (e.g. Summer Red)"
            />
          </div>

          <div className="w-36">
            <Label className="text-sm">Hex</Label>
            <input
              type="color"
              value={hex}
              onChange={(e) => setHex(e.target.value)}
              className="w-12 h-8 rounded"
            />
          </div>

          <div className="w-28">
            <Label className="text-sm">Price ($)</Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={price}
              onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
              placeholder="0.00"
            />
          </div>

          <div>
            <Button onClick={handleAddColor} size="sm">
              <Plus className="mr-2 h-4 w-4" /> Add
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold">Colors ({colors.length})</h3>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={fetchColors}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {loading && <div>Loading...</div>}
          {!loading && colors.length === 0 && <div>No colors added yet</div>}
          {colors.map((c) => (
            <Card key={c.id} className="flex items-center gap-4 p-4">
              <div className="w-12 h-12 rounded border" style={{ backgroundColor: c.hex }} />
              <div className="flex-1">
                <div className="font-medium">{c.name}</div>
                <div className="text-sm text-muted-foreground">{c.hex.toUpperCase()}</div>
              </div>
              <div className="flex gap-2">
                <Badge variant={c.is_active ? 'default' : 'secondary'}>
                  {c.is_active ? 'Active' : 'Inactive'}
                </Badge>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleToggleActive(c.id, c.is_active)}
                >
                  {c.is_active ? 'Disable' : 'Enable'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => handleDelete(c.id)}>
                  <Trash2 />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
