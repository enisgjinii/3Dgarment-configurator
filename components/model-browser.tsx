'use client';

import { useState, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search } from 'lucide-react';
import modelsData from '@/public/models-data.json';
import type { CategorizedModel } from '@/lib/model-categorizer';

export function ModelBrowser() {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedNeck, setSelectedNeck] = useState<string>('all');
    const [selectedSleeve, setSelectedSleeve] = useState<string>('all');
    const [selectedSkirt, setSelectedSkirt] = useState<string>('all');
    const [selectedType, setSelectedType] = useState<string>('all');

    const models = modelsData.models as CategorizedModel[];
    const { necks, sleeves, skirts } = modelsData.metadata.categories;

    // Filter models based on criteria
    const filteredModels = useMemo(() => {
        return models.filter(model => {
            // Search filter
            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                const matchesSearch =
                    model.filename.toLowerCase().includes(query) ||
                    model.tags.some(tag => tag.toLowerCase().includes(query));
                if (!matchesSearch) return false;
            }

            // Category filters
            if (selectedNeck !== 'all' && model.category.neck !== selectedNeck) return false;
            if (selectedSleeve !== 'all' && model.category.sleeve !== selectedSleeve) return false;
            if (selectedSkirt !== 'all' && model.category.skirt !== selectedSkirt) return false;
            if (selectedType !== 'all' && model.category.type !== selectedType) return false;

            return true;
        });
    }, [models, searchQuery, selectedNeck, selectedSleeve, selectedSkirt, selectedType]);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold">3D Model Browser</h1>
                <p className="text-muted-foreground mt-2">
                    Browse and filter {modelsData.metadata.totalModels} garment models
                </p>
            </div>

            {/* Filters */}
            <Card>
                <CardHeader>
                    <CardTitle>Filters</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Search */}
                    <div className="space-y-2">
                        <Label htmlFor="search">Search</Label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                id="search"
                                placeholder="Search by name or tag..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </div>

                    {/* Category Filters */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-2">
                            <Label>Neck Type</Label>
                            <Select value={selectedNeck} onValueChange={setSelectedNeck}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All ({necks.length})</SelectItem>
                                    {necks.map(neck => (
                                        <SelectItem key={neck} value={neck}>
                                            {neck}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Sleeve Type</Label>
                            <Select value={selectedSleeve} onValueChange={setSelectedSleeve}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All ({sleeves.length})</SelectItem>
                                    {sleeves.map(sleeve => (
                                        <SelectItem key={sleeve} value={sleeve}>
                                            {sleeve}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Skirt Type</Label>
                            <Select value={selectedSkirt} onValueChange={setSelectedSkirt}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All ({skirts.length})</SelectItem>
                                    {skirts.map(skirt => (
                                        <SelectItem key={skirt} value={skirt}>
                                            {skirt}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Model Type</Label>
                            <Select value={selectedType} onValueChange={setSelectedType}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Types</SelectItem>
                                    <SelectItem value="top-only">Top Only</SelectItem>
                                    <SelectItem value="top-with-sleeve">Top with Sleeve</SelectItem>
                                    <SelectItem value="full-dress">Full Dress</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Results */}
            <div>
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold">
                        Results ({filteredModels.length})
                    </h2>
                    {filteredModels.length !== models.length && (
                        <button
                            onClick={() => {
                                setSearchQuery('');
                                setSelectedNeck('all');
                                setSelectedSleeve('all');
                                setSelectedSkirt('all');
                                setSelectedType('all');
                            }}
                            className="text-sm text-primary hover:underline"
                        >
                            Clear filters
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredModels.map(model => (
                        <Card key={model.filename} className="hover:shadow-lg transition-shadow">
                            <CardHeader>
                                <CardTitle className="text-sm font-mono truncate">
                                    {model.filename}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="space-y-1 text-sm">
                                    {model.category.neck && (
                                        <div className="flex items-center gap-2">
                                            <span className="text-muted-foreground w-16">Neck:</span>
                                            <Badge variant="secondary">{model.category.neck}</Badge>
                                        </div>
                                    )}
                                    {model.category.sleeve && (
                                        <div className="flex items-center gap-2">
                                            <span className="text-muted-foreground w-16">Sleeve:</span>
                                            <Badge variant="secondary">{model.category.sleeve}</Badge>
                                        </div>
                                    )}
                                    {model.category.skirt && (
                                        <div className="flex items-center gap-2">
                                            <span className="text-muted-foreground w-16">Skirt:</span>
                                            <Badge variant="secondary">{model.category.skirt}</Badge>
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <Badge variant="outline">{model.category.type}</Badge>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {filteredModels.length === 0 && (
                    <div className="text-center py-12 text-muted-foreground">
                        No models found matching your criteria
                    </div>
                )}
            </div>
        </div>
    );
}
