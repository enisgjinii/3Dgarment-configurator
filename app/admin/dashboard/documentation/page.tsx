'use client';

import * as React from 'react';
import {
  Book,
  Settings,
  Shirt,
  Palette,
  FileText,
  Database,
  Lock,
  Zap,
  ChevronRight,
  Search,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import toast from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';

export default function DocumentationPage() {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [stats, setStats] = React.useState<{
    models: number;
    patterns: number;
    colors: number;
    generatedAt?: string;
  }>({ models: 0, patterns: 0, colors: 0 });
  const [docs, setDocs] = React.useState<any[]>([]);
  const [activeDoc, setActiveDoc] = React.useState<string | null>(null);
  const [docContent, setDocContent] = React.useState<string | null>(null);
  React.useEffect(() => {
    // Fetch stats from /api/models
    let mounted = true;
    fetch('/api/models')
      .then((r) => r.json())
      .then((data) => {
        if (!mounted) return;
        setStats({
          models: (data.models || []).length,
          patterns: (data.patterns || []).length,
          colors: (data.colors || []).length,
          generatedAt: data.metadata?.generatedAt,
        });
      })
      .catch((err) => {
        console.warn('Failed to fetch models', err);
      });

    fetch('/api/admin/docs')
      .then((r) => r.json())
      .then((d) => {
        if (!mounted) return;
        setDocs(d.docs || []);
      })
      .catch((err) => {
        console.warn('Failed to fetch docs', err);
      });

    return () => {
      mounted = false;
    };
  }, []);

  React.useEffect(() => {
    if (!activeDoc) return;
    fetch(`/api/admin/docs?file=${encodeURIComponent(activeDoc)}`)
      .then((r) => r.json())
      .then((d) => setDocContent(d.content || ''))
      .catch((err) => {
        console.warn('Failed to fetch doc content', err);
      });
  }, [activeDoc]);

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Documentation</h1>
        <p className="text-muted-foreground">
          Complete guide to using the 3D Garment Configurator Admin Panel
        </p>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search documentation..."
          className="pl-8"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5" />
              Quick Stats
            </CardTitle>
            <CardDescription>Live counts pulled from the API</CardDescription>
            <div className="ml-auto">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  fetch('/api/models')
                    .then((r) => r.json())
                    .then((data) => {
                      setStats({
                        models: (data.models || []).length,
                        patterns: (data.patterns || []).length,
                        colors: (data.colors || []).length,
                        generatedAt: data.metadata?.generatedAt,
                      });
                      toast.success('Stats refreshed');
                    });
                }}
              >
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted-foreground">Models</div>
                <div className="text-lg font-semibold">{stats.models}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Patterns</div>
                <div className="text-lg font-semibold">{stats.patterns}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Colors</div>
                <div className="text-lg font-semibold">{stats.colors}</div>
              </div>
            </div>
            <div className="text-xs text-muted-foreground">Updated: {stats.generatedAt || '—'}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Book className="h-5 w-5" />
              Documentation Files
            </CardTitle>
            <CardDescription>Quick links to Markdown docs</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-40">
              <div className="space-y-2">
                {(docs || []).map((d) => (
                  <div key={d.filename} className="flex items-center justify-between">
                    <div className="text-sm">{d.title}</div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => setActiveDoc(d.filename)}>
                        Open
                      </Button>
                      <a
                        href={`/docs/${d.filename}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm text-muted-foreground"
                      >
                        Raw
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              API Playground
            </CardTitle>
            <CardDescription>Try admin endpoints and copy examples</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <ApiExample endpoint="/api/admin/sync-models" method="POST" />
              <ApiExample endpoint="/api/models" method="GET" />
              <ApiExample endpoint="/api/admin/patterns" method="POST" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="getting-started" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-5">
          <TabsTrigger value="getting-started">Getting Started</TabsTrigger>
          <TabsTrigger value="models">Models</TabsTrigger>
          <TabsTrigger value="patterns">Patterns</TabsTrigger>
          <TabsTrigger value="configurations">Configurations</TabsTrigger>
          <TabsTrigger value="advanced">Advanced</TabsTrigger>
        </TabsList>

        {/* Doc preview modal */}
        {activeDoc ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="absolute inset-0 bg-black/40"
              onClick={() => {
                setActiveDoc(null);
                setDocContent(null);
              }}
            />
            <div className="relative w-[min(1100px,95%)] max-h-[90%] overflow-auto bg-background border rounded p-6">
              <div className="flex items-center justify-between">
                <div className="text-lg font-semibold">{activeDoc}</div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard.writeText(docContent || '');
                      toast.success('Copied doc content');
                    }}
                  >
                    Copy
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      setActiveDoc(null);
                      setDocContent(null);
                    }}
                  >
                    Close
                  </Button>
                </div>
              </div>
              <Separator className="my-3" />
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({ node, className, children, ...props }: any) {
                      const match = /language-(\w+)/.exec(className || '');
                      const language = match ? match[1] : '';
                      const inline = !match;

                      if (!inline) {
                        return (
                          <SyntaxHighlighter
                            style={oneDark}
                            language={language}
                            PreTag="div"
                            {...props}
                          >
                            {String(children).replace(/\n$/, '')}
                          </SyntaxHighlighter>
                        );
                      }

                      return (
                        <code className={className} {...props}>
                          {children}
                        </code>
                      );
                    },
                  }}
                >
                  {docContent || 'Loading...'}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        ) : null}

        {/* Getting Started */}
        <TabsContent value="getting-started" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Book className="h-5 w-5" />
                Welcome to the Admin Panel
              </CardTitle>
              <CardDescription>
                Learn how to use the 3D Garment Configurator Admin Panel
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Overview</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  The 3D Garment Configurator Admin Panel allows you to manage 3D models, design
                  patterns, and user configurations. This comprehensive system provides tools for
                  uploading, organizing, and controlling the garment customization experience.
                </p>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Quick Start Guide</h3>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="item-1">
                    <AccordionTrigger>1. Understanding the Dashboard</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-sm text-muted-foreground">
                      <p>The dashboard provides an overview of your system's activity including:</p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Total number of active models</li>
                        <li>Available design patterns</li>
                        <li>User configurations saved</li>
                        <li>Recent activity and trends</li>
                      </ul>
                      <p className="mt-2">
                        Use the dashboard to monitor system performance and user engagement at a
                        glance.
                      </p>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="item-2">
                    <AccordionTrigger>2. Navigation</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-sm text-muted-foreground">
                      <p>Navigate through the admin panel using:</p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>
                          <strong>Sidebar:</strong> Main navigation menu (collapsible on desktop)
                        </li>
                        <li>
                          <strong>Mobile Menu:</strong> Hamburger menu for mobile devices
                        </li>
                        <li>
                          <strong>Breadcrumbs:</strong> Track your current location
                        </li>
                        <li>
                          <strong>Search:</strong> Quickly find what you need
                        </li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="item-3">
                    <AccordionTrigger>3. User Account</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-sm text-muted-foreground">
                      <p>
                        Access your account settings through the user menu in the top-right corner:
                      </p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>View your profile information</li>
                        <li>Access settings and preferences</li>
                        <li>Logout securely</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>

              <Separator />

              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Zap className="h-4 w-4" />
                      Quick Actions
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span>Upload new model</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Add design pattern</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span>View configurations</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Lock className="h-4 w-4" />
                      Security
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm text-muted-foreground">
                    <p>
                      All data is secured using Supabase Row Level Security (RLS). Only
                      authenticated admins can access this panel.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        {/* fetch stats and docs */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(${function () {
              // This script is not actually executed on the server; instead using client-side useEffect.
            }})()`,
          }}
        />

        {/* Models */}
        <TabsContent value="models" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shirt className="h-5 w-5" />
                Managing 3D Models
              </CardTitle>
              <CardDescription>
                Upload, organize, and control your 3D garment models
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Model Categories</h3>
                <div className="grid gap-3 md:grid-cols-3">
                  <div className="rounded-lg border p-4 space-y-2">
                    <Badge>Tops</Badge>
                    <p className="text-sm text-muted-foreground">
                      T-shirts, hoodies, jackets, shirts
                    </p>
                  </div>
                  <div className="rounded-lg border p-4 space-y-2">
                    <Badge>Bottoms</Badge>
                    <p className="text-sm text-muted-foreground">Pants, shorts, skirts, jeans</p>
                  </div>
                  <div className="rounded-lg border p-4 space-y-2">
                    <Badge>Accessories</Badge>
                    <p className="text-sm text-muted-foreground">Hats, bags, shoes, jewelry</p>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Working with Models</h3>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="upload">
                    <AccordionTrigger>Uploading Models</AccordionTrigger>
                    <AccordionContent className="space-y-3 text-sm text-muted-foreground">
                      <p>To upload a new 3D model:</p>
                      <ol className="list-decimal list-inside space-y-2 ml-4">
                        <li>Navigate to the Models page</li>
                        <li>Click "Add New Model" button</li>
                        <li>Fill in model details (name, category)</li>
                        <li>Upload your .glb or .gltf file</li>
                        <li>Set model properties (enabled/disabled)</li>
                        <li>Save the model</li>
                      </ol>
                      <div className="bg-muted p-3 rounded-lg mt-3">
                        <p className="font-medium">Supported Formats:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>.glb (recommended)</li>
                          <li>.gltf with textures</li>
                        </ul>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="organize">
                    <AccordionTrigger>Organizing Models</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-sm text-muted-foreground">
                      <p>Keep your models organized:</p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Use descriptive names for easy identification</li>
                        <li>Assign appropriate categories</li>
                        <li>Enable/disable models based on availability</li>
                        <li>Use the search and filter features</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="edit">
                    <AccordionTrigger>Editing Models</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-sm text-muted-foreground">
                      <p>To edit an existing model:</p>
                      <ol className="list-decimal list-inside space-y-1 ml-4">
                        <li>Find the model in the list</li>
                        <li>Click the edit icon</li>
                        <li>Update model information</li>
                        <li>Save changes</li>
                      </ol>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="delete">
                    <AccordionTrigger>Deleting Models</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-sm text-muted-foreground">
                      <p className="text-destructive font-medium">
                        ⚠️ Warning: This action is permanent
                      </p>
                      <p>To delete a model:</p>
                      <ol className="list-decimal list-inside space-y-1 ml-4">
                        <li>Locate the model you want to remove</li>
                        <li>Click the delete icon</li>
                        <li>Confirm the deletion</li>
                      </ol>
                      <p className="mt-2">
                        Note: Deleted models cannot be recovered. Consider disabling models instead
                        of deleting them.
                      </p>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>

              <Separator />

              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Best Practices</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex gap-2">
                    <ChevronRight className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>Optimize models before uploading (recommended: &lt;5MB per file)</span>
                  </li>
                  <li className="flex gap-2">
                    <ChevronRight className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>Use consistent naming conventions across models</span>
                  </li>
                  <li className="flex gap-2">
                    <ChevronRight className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>Test models in the preview before making them public</span>
                  </li>
                  <li className="flex gap-2">
                    <ChevronRight className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>Regularly backup your model database</span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Patterns */}
        <TabsContent value="patterns" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Design Patterns & Textures
              </CardTitle>
              <CardDescription>
                Manage textures and patterns for garment customization
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Pattern Management</h3>
                <p className="text-sm text-muted-foreground">
                  Design patterns allow users to customize the appearance of garments with different
                  textures, colors, and visual styles.
                </p>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Working with Patterns</h3>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="add">
                    <AccordionTrigger>Adding New Patterns</AccordionTrigger>
                    <AccordionContent className="space-y-3 text-sm text-muted-foreground">
                      <p>Steps to add a new pattern:</p>
                      <ol className="list-decimal list-inside space-y-2 ml-4">
                        <li>Go to the Patterns page</li>
                        <li>Click "Add New Pattern"</li>
                        <li>Enter pattern details (name, category)</li>
                        <li>Upload texture image (PNG, JPG)</li>
                        <li>Upload thumbnail for preview</li>
                        <li>Set pattern as active/inactive</li>
                        <li>Save the pattern</li>
                      </ol>
                      <div className="bg-muted p-3 rounded-lg mt-3">
                        <p className="font-medium">Image Requirements:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>Texture: Seamless, 1024x1024px or 2048x2048px</li>
                          <li>Thumbnail: 256x256px</li>
                          <li>Formats: PNG, JPG</li>
                        </ul>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="categories">
                    <AccordionTrigger>Pattern Categories</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-sm text-muted-foreground">
                      <p>Organize patterns by category:</p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>
                          <strong>Solid Colors:</strong> Plain color textures
                        </li>
                        <li>
                          <strong>Patterns:</strong> Stripes, checks, geometric designs
                        </li>
                        <li>
                          <strong>Textures:</strong> Fabric textures (denim, leather, etc.)
                        </li>
                        <li>
                          <strong>Graphics:</strong> Prints and graphic designs
                        </li>
                        <li>
                          <strong>Custom:</strong> User-uploaded patterns
                        </li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="manage">
                    <AccordionTrigger>Managing Patterns</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-sm text-muted-foreground">
                      <p>Pattern management features:</p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Enable/disable patterns for user access</li>
                        <li>Edit pattern metadata and images</li>
                        <li>Organize by category and tags</li>
                        <li>Preview patterns before publishing</li>
                        <li>Delete unused patterns</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>

              <Separator />

              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Tips for Great Patterns</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex gap-2">
                    <ChevronRight className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>Create seamless textures to avoid visible edges</span>
                  </li>
                  <li className="flex gap-2">
                    <ChevronRight className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>Use high-resolution images for better quality</span>
                  </li>
                  <li className="flex gap-2">
                    <ChevronRight className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>Test patterns on different models</span>
                  </li>
                  <li className="flex gap-2">
                    <ChevronRight className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>Provide descriptive names and thumbnails</span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Configurations */}
        <TabsContent value="configurations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                User Configurations
              </CardTitle>
              <CardDescription>View and manage user-created garment configurations</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">About Configurations</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Configurations are saved garment customizations created by users. Each
                  configuration includes the selected model, colors, patterns, and other
                  customization options.
                </p>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Managing Configurations</h3>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="view">
                    <AccordionTrigger>Viewing Configurations</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-sm text-muted-foreground">
                      <p>The Configurations page displays:</p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>User email (if logged in)</li>
                        <li>Session ID (for anonymous users)</li>
                        <li>Selected model and configuration details</li>
                        <li>Screenshot preview</li>
                        <li>Creation date</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="filter">
                    <AccordionTrigger>Filtering & Search</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-sm text-muted-foreground">
                      <p>Filter configurations by:</p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>User email</li>
                        <li>Model type</li>
                        <li>Date range</li>
                        <li>Configuration status</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="export">
                    <AccordionTrigger>Exporting Data</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-sm text-muted-foreground">
                      <p>Export configuration data for:</p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Analytics and reporting</li>
                        <li>User behavior analysis</li>
                        <li>Backup purposes</li>
                        <li>Integration with other systems</li>
                      </ul>
                      <p className="mt-2">
                        Use the export button to download data in CSV or JSON format.
                      </p>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>

              <Separator />

              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Privacy & Data Management</h3>
                <p className="text-sm text-muted-foreground">
                  User configurations may contain personal preferences. Handle this data
                  responsibly:
                </p>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex gap-2">
                    <ChevronRight className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>Follow data privacy regulations (GDPR, CCPA)</span>
                  </li>
                  <li className="flex gap-2">
                    <ChevronRight className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>Delete configurations upon user request</span>
                  </li>
                  <li className="flex gap-2">
                    <ChevronRight className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>Regularly clean up old/unused configurations</span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Advanced */}
        <TabsContent value="advanced" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Advanced Features
              </CardTitle>
              <CardDescription>
                Database management, API access, and system configuration
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Database Management</h3>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="schema">
                    <AccordionTrigger>Database Schema</AccordionTrigger>
                    <AccordionContent className="space-y-3 text-sm text-muted-foreground">
                      <p>The system uses the following tables:</p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>
                          <strong>admin_users:</strong> Admin authentication and permissions
                        </li>
                        <li>
                          <strong>model_settings:</strong> 3D model metadata
                        </li>
                        <li>
                          <strong>design_patterns:</strong> Texture and pattern information
                        </li>
                        <li>
                          <strong>user_configurations:</strong> Saved user customizations
                        </li>
                      </ul>
                      <div className="bg-muted p-3 rounded-lg mt-3">
                        <p className="font-medium">Security:</p>
                        <p className="mt-1">
                          All tables use Row Level Security (RLS) policies for data protection.
                        </p>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="backup">
                    <AccordionTrigger>Backup & Recovery</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-sm text-muted-foreground">
                      <p>Regular backups are essential:</p>
                      <ol className="list-decimal list-inside space-y-1 ml-4">
                        <li>Use Supabase backup features</li>
                        <li>Export data regularly</li>
                        <li>Store backups in secure location</li>
                        <li>Test restore procedures</li>
                      </ol>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="performance">
                    <AccordionTrigger>Performance Optimization</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-sm text-muted-foreground">
                      <p>Optimize system performance:</p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Compress 3D models before upload</li>
                        <li>Optimize texture sizes</li>
                        <li>Use CDN for static assets</li>
                        <li>Enable caching where appropriate</li>
                        <li>Monitor database query performance</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Getting Started</h3>
                <div className="space-y-4 text-sm text-muted-foreground">
                  <div className="grid gap-4">
                    <div className="rounded-lg border p-4">
                      <h4 className="font-medium mb-2 flex items-center gap-2">
                        <Book className="w-4 h-4" />
                        1. Initial Setup
                      </h4>
                      <ol className="list-decimal list-inside space-y-1 ml-6">
                        <li>Ensure all environment variables are configured</li>
                        <li>Run database migrations using the provided scripts</li>
                        <li>Set up SMTP settings for email notifications</li>
                        <li>Create admin user account</li>
                        <li>Verify 3D model files are uploaded</li>
                      </ol>
                    </div>
                    <div className="rounded-lg border p-4">
                      <h4 className="font-medium mb-2 flex items-center gap-2">
                        <Shirt className="w-4 h-4" />
                        2. Adding Models
                      </h4>
                      <ol className="list-decimal list-inside space-y-1 ml-6">
                        <li>Prepare 3D models in .glb or .gltf format</li>
                        <li>Optimize models for web (target &lt;5MB)</li>
                        <li>Upload via Models page in admin panel</li>
                        <li>Configure model metadata and tags</li>
                        <li>Test model loading in configurator</li>
                      </ol>
                    </div>
                    <div className="rounded-lg border p-4">
                      <h4 className="font-medium mb-2 flex items-center gap-2">
                        <Palette className="w-4 h-4" />
                        3. Configuring Patterns
                      </h4>
                      <ol className="list-decimal list-inside space-y-1 ml-6">
                        <li>Design pattern files in compatible format</li>
                        <li>Upload pattern textures via Patterns page</li>
                        <li>Associate patterns with specific models</li>
                        <li>Set color palettes for each pattern</li>
                        <li>Test pattern application in preview</li>
                      </ol>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">User Management</h3>
                <div className="space-y-3 text-sm text-muted-foreground">
                  <p>Manage user access and permissions:</p>
                  <div className="grid gap-3">
                    <div className="rounded-lg border p-3">
                      <h4 className="font-medium mb-2">Admin Users</h4>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Full access to all admin features</li>
                        <li>Can manage other users</li>
                        <li>Access to system settings</li>
                        <li>Can view and manage all configurations</li>
                      </ul>
                    </div>
                    <div className="rounded-lg border p-3">
                      <h4 className="font-medium mb-2">Regular Users</h4>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Can create and edit own configurations</li>
                        <li>Access to public models and patterns</li>
                        <li>Cannot access admin panel</li>
                        <li>Limited to personal data view</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Email Configuration</h3>
                <div className="space-y-3 text-sm text-muted-foreground">
                  <p>Configure SMTP settings for email notifications:</p>
                  <div className="rounded-lg border p-4">
                    <h4 className="font-medium mb-2">Gmail Setup</h4>
                    <ol className="list-decimal list-inside space-y-2 ml-4">
                      <li>Enable 2-Factor Authentication on your Gmail account</li>
                      <li>Go to Google Account settings → Security</li>
                      <li>Select "App passwords" under "Signing in to Google"</li>
                      <li>Generate a new app password for this application</li>
                      <li>Use the app password as the SMTP password</li>
                      <li>Configure settings in Email Settings page</li>
                    </ol>
                    <div className="mt-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-md">
                      <p className="text-xs">
                        <strong>Note:</strong> Never use your regular Gmail password. Always use app
                        passwords for third-party applications.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">API Integration</h3>
                <p className="text-sm text-muted-foreground">
                  The admin panel provides API endpoints for programmatic access:
                </p>
                <div className="space-y-2">
                  <div className="rounded-lg border p-3">
                    <p className="font-mono text-sm">POST /api/admin/sync-models</p>
                    <p className="text-xs text-muted-foreground mt-1">Sync model database</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="font-mono text-sm">GET /api/admin/models</p>
                    <p className="text-xs text-muted-foreground mt-1">Retrieve model list</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="font-mono text-sm">POST /api/admin/patterns</p>
                    <p className="text-xs text-muted-foreground mt-1">Add new pattern</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="font-mono text-sm">GET /api/admin/users</p>
                    <p className="text-xs text-muted-foreground mt-1">List all users</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="font-mono text-sm">POST /api/admin/email-settings</p>
                    <p className="text-xs text-muted-foreground mt-1">Update SMTP configuration</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="font-mono text-sm">POST /api/admin/email-settings/test</p>
                    <p className="text-xs text-muted-foreground mt-1">Send test email</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="font-mono text-sm">GET /api/admin/configurations</p>
                    <p className="text-xs text-muted-foreground mt-1">Get user configurations</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="font-mono text-sm">DELETE /api/admin/configurations/:id</p>
                    <p className="text-xs text-muted-foreground mt-1">Delete configuration</p>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Best Practices</h3>
                <div className="space-y-3 text-sm text-muted-foreground">
                  <div className="grid gap-3">
                    <div className="rounded-lg border p-3">
                      <h4 className="font-medium mb-2">Development Workflow</h4>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Use feature branches for new functionality</li>
                        <li>Test changes in development environment first</li>
                        <li>Document API changes in the documentation</li>
                        <li>Keep dependencies updated regularly</li>
                        <li>Use semantic versioning for releases</li>
                      </ul>
                    </div>
                    <div className="rounded-lg border p-3">
                      <h4 className="font-medium mb-2">Code Quality</h4>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Follow TypeScript best practices</li>
                        <li>Write meaningful commit messages</li>
                        <li>Add comments for complex logic</li>
                        <li>Use ESLint and Prettier for consistency</li>
                        <li>Write unit tests for critical functions</li>
                      </ul>
                    </div>
                    <div className="rounded-lg border p-3">
                      <h4 className="font-medium mb-2">Security Practices</h4>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Validate all user inputs</li>
                        <li>Use parameterized queries</li>
                        <li>Implement proper authentication</li>
                        <li>Regular security audits</li>
                        <li>Keep dependencies secure</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">System Requirements</h3>
                <div className="space-y-3 text-sm text-muted-foreground">
                  <div className="grid gap-3">
                    <div className="rounded-lg border p-3">
                      <h4 className="font-medium mb-2">Server Requirements</h4>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Node.js 18.x or higher</li>
                        <li>npm 9.x or yarn 1.22+</li>
                        <li>Supabase account (PostgreSQL database)</li>
                        <li>Minimum 2GB RAM</li>
                        <li>10GB storage minimum</li>
                      </ul>
                    </div>
                    <div className="rounded-lg border p-3">
                      <h4 className="font-medium mb-2">Browser Requirements</h4>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Chrome 90+ (recommended)</li>
                        <li>Firefox 88+</li>
                        <li>Safari 14+</li>
                        <li>Edge 90+</li>
                        <li>WebGL 2.0 support required</li>
                      </ul>
                    </div>
                    <div className="rounded-lg border p-3">
                      <h4 className="font-medium mb-2">File Specifications</h4>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>3D Models: .glb or .gltf format</li>
                        <li>Maximum model size: 50MB</li>
                        <li>Textures: PNG, JPG, WebP formats</li>
                        <li>Maximum texture size: 4096x4096</li>
                        <li>Audio: MP3, WAV formats (optional)</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Release Notes</h3>
                <div className="space-y-3 text-sm text-muted-foreground">
                  <div className="rounded-lg border p-3">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">Version 1.0.0</h4>
                      <Badge variant="secondary">Current</Badge>
                    </div>
                    <ul className="list-disc list-inside space-y-1 ml-4">
                      <li>Initial release of 3D Garment Configurator</li>
                      <li>Admin panel with user management</li>
                      <li>3D model viewer with Babylon.js</li>
                      <li>Email configuration with SMTP support</li>
                      <li>Pattern and color management system</li>
                    </ul>
                  </div>
                  <div className="rounded-lg border p-3 bg-muted/30">
                    <h4 className="font-medium mb-2">Upcoming Features</h4>
                    <ul className="list-disc list-inside space-y-1 ml-4">
                      <li>Advanced material editor</li>
                      <li>Real-time collaboration</li>
                      <li>VR/AR support</li>
                      <li>Advanced analytics dashboard</li>
                      <li>Multi-language support</li>
                    </ul>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Troubleshooting</h3>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="issues">
                    <AccordionTrigger>Common Issues</AccordionTrigger>
                    <AccordionContent className="space-y-3 text-sm text-muted-foreground">
                      <div>
                        <p className="font-medium">Models not loading:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>Check file format (must be .glb or .gltf)</li>
                          <li>Verify file size limits</li>
                          <li>Ensure proper file permissions</li>
                          <li>Check browser console for WebGL errors</li>
                          <li>Verify Babylon.js is loading correctly</li>
                        </ul>
                      </div>
                      <div>
                        <p className="font-medium">Authentication errors:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>Run the database schema migration</li>
                          <li>Check RLS policies in Supabase</li>
                          <li>Verify user is in admin_users table</li>
                          <li>Check environment variables</li>
                          <li>Clear browser cache and cookies</li>
                        </ul>
                      </div>
                      <div>
                        <p className="font-medium">Performance issues:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>Optimize model and texture sizes</li>
                          <li>Clear browser cache</li>
                          <li>Check network connection</li>
                          <li>Monitor resource usage</li>
                          <li>Consider implementing lazy loading</li>
                        </ul>
                      </div>
                      <div>
                        <p className="font-medium">Email not sending:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>Verify SMTP credentials are correct</li>
                          <li>Check if app password is used for Gmail</li>
                          <li>Ensure 2FA is enabled on email account</li>
                          <li>Test with Email Settings test function</li>
                          <li>Check firewall and network restrictions</li>
                        </ul>
                      </div>
                      <div>
                        <p className="font-medium">Database connection issues:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>Verify Supabase connection string</li>
                          <li>Check service role key permissions</li>
                          <li>Ensure database is online</li>
                          <li>Review RLS policies</li>
                          <li>Check API rate limits</li>
                        </ul>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="models">
                    <AccordionTrigger>3D Model Issues</AccordionTrigger>
                    <AccordionContent className="space-y-3 text-sm text-muted-foreground">
                      <div>
                        <p className="font-medium">Model appears black or distorted:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>Check texture file paths in the model</li>
                          <li>Ensure materials are properly embedded</li>
                          <li>Verify UV mapping is correct</li>
                          <li>Check for missing texture files</li>
                        </ul>
                      </div>
                      <div>
                        <p className="font-medium">Model loads but doesn't move:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>Check if animations are included</li>
                          <li>Verify skeleton/bone structure</li>
                          <li>Check animation clip names</li>
                          <li>Ensure model is properly rigged</li>
                        </ul>
                      </div>
                      <div>
                        <p className="font-medium">Large file size warnings:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>Compress textures using appropriate formats</li>
                          <li>Reduce polygon count where possible</li>
                          <li>Use Draco compression for geometry</li>
                          <li>Optimize material complexity</li>
                        </ul>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="security">
                    <AccordionTrigger>Security & Permissions</AccordionTrigger>
                    <AccordionContent className="space-y-3 text-sm text-muted-foreground">
                      <div>
                        <p className="font-medium">RLS Policy Issues:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>Review all RLS policies in Supabase</li>
                          <li>Test policies with different user roles</li>
                          <li>Check for policy conflicts</li>
                          <li>Ensure service role bypasses RLS when needed</li>
                        </ul>
                      </div>
                      <div>
                        <p className="font-medium">CORS Errors:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>Configure CORS in Supabase settings</li>
                          <li>Add allowed origins list</li>
                          <li>Check preflight requests</li>
                          <li>Verify API endpoint URLs</li>
                        </ul>
                      </div>
                      <div>
                        <p className="font-medium">Environment Variables:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>Never commit .env files to git</li>
                          <li>Use different keys for dev/prod</li>
                          <li>Regularly rotate secret keys</li>
                          <li>Use Supabase vault for sensitive data</li>
                        </ul>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="deployment">
                    <AccordionTrigger>Deployment Issues</AccordionTrigger>
                    <AccordionContent className="space-y-3 text-sm text-muted-foreground">
                      <div>
                        <p className="font-medium">Build Failures:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>Check Node.js version compatibility</li>
                          <li>Verify all dependencies are installed</li>
                          <li>Check for TypeScript errors</li>
                          <li>Review build logs for specific errors</li>
                        </ul>
                      </div>
                      <div>
                        <p className="font-medium">Runtime Errors:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>Check environment variables in production</li>
                          <li>Verify database connection strings</li>
                          <li>Monitor error logs</li>
                          <li>Test API endpoints manually</li>
                        </ul>
                      </div>
                      <div>
                        <p className="font-medium">Performance in Production:</p>
                        <ul className="list-disc list-inside ml-4 mt-1">
                          <li>Enable production optimizations</li>
                          <li>Configure CDN for static assets</li>
                          <li>Monitor bundle size</li>
                          <li>Set up proper caching headers</li>
                        </ul>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ApiExample({ endpoint, method }: { endpoint: string; method: string }) {
  const [responseText, setResponseText] = React.useState<string | null>(null);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${method} ${endpoint}`);
      toast.success('Copied to clipboard');
    } catch (err) {
      console.warn('Clipboard error', err);
      toast.error('Copy failed');
    }
  };

  const onTest = async () => {
    setResponseText('...');
    try {
      const res = await fetch(endpoint, { method: method as any });
      const json = await res.text();
      setResponseText(json);
    } catch (err) {
      setResponseText(`Error: ${err}`);
    }
  };

  return (
    <div className="rounded-lg border p-3">
      <div className="flex items-center justify-between">
        <div className="font-mono text-sm">
          {method} {endpoint}
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={onCopy}>
            Copy
          </Button>
          <Button size="sm" variant="ghost" onClick={onTest}>
            Test
          </Button>
        </div>
      </div>
      {responseText ? (
        <pre className="mt-2 text-xs max-h-40 overflow-auto whitespace-pre-wrap">
          {responseText}
        </pre>
      ) : null}
    </div>
  );
}
