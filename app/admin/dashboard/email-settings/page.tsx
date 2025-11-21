'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Mail,
  Settings,
  TestTube,
  Save,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  Info,
  Edit,
} from 'lucide-react';

interface EmailSettings {
  smtp_host: string;
  smtp_port: string;
  smtp_user: string;
  smtp_pass: string;
  smtp_from: string;
  app_url: string;
}

export default function EmailSettingsPage() {
  const [settings, setSettings] = useState<EmailSettings>({
    smtp_host: '',
    smtp_port: '587',
    smtp_user: '',
    smtp_pass: '',
    smtp_from: '',
    app_url: 'http://localhost:3000',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [saveStatus, setSaveStatus] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    // Load current settings from environment or API
    const currentSettings: EmailSettings = {
      smtp_host: process.env.NEXT_PUBLIC_SMTP_HOST || '',
      smtp_port: process.env.NEXT_PUBLIC_SMTP_PORT || '587',
      smtp_user: process.env.NEXT_PUBLIC_SMTP_USER || '',
      smtp_pass: process.env.NEXT_PUBLIC_SMTP_PASS || '',
      smtp_from: process.env.NEXT_PUBLIC_SMTP_FROM || '',
      app_url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    };
    setSettings(currentSettings);
  }, []);

  const handleSave = async () => {
    setIsLoading(true);
    setSaveStatus(null);

    try {
      const response = await fetch('/api/admin/email-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        setSaveStatus({ success: true, message: 'Email settings saved successfully!' });
      } else {
        const error = await response.json();
        setSaveStatus({ success: false, message: error.message || 'Failed to save settings' });
      }
    } catch (error) {
      setSaveStatus({ success: false, message: 'Network error occurred' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestEmail = async () => {
    setIsTesting(true);
    setTestResult(null);

    try {
      const response = await fetch('/api/admin/email-settings/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      const result = await response.json();
      setTestResult(result);
    } catch (error) {
      setTestResult({ success: false, message: 'Failed to send test email' });
    } finally {
      setIsTesting(false);
    }
  };

  const loadPreset = (provider: string) => {
    const presets = {
      gmail: {
        smtp_host: 'smtp.gmail.com',
        smtp_port: '587',
        smtp_user: '',
        smtp_pass: '',
        smtp_from: '"Garment Configurator" <your-email@gmail.com>',
        app_url: settings.app_url,
      },
    };

    if (presets[provider as keyof typeof presets]) {
      setSettings(presets[provider as keyof typeof presets]);
      setSaveStatus({
        success: true,
        message: `${provider.charAt(0).toUpperCase() + provider.slice(1)} preset loaded`,
      });
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Email Settings</h1>
          <p className="text-muted-foreground">
            Configure SMTP settings for sending email notifications
          </p>
        </div>
        <Badge variant="outline" className="flex items-center gap-2">
          <Mail className="w-4 h-4" />
          Email Configuration
        </Badge>
      </div>

      <Tabs defaultValue="settings" className="space-y-6">
        <TabsList>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            SMTP Settings
          </TabsTrigger>
          <TabsTrigger value="test" className="flex items-center gap-2">
            <TestTube className="w-4 h-4" />
            Test Email
          </TabsTrigger>
          <TabsTrigger value="presets" className="flex items-center gap-2">
            <Info className="w-4 h-4" />
            Gmail Setup
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="space-y-6">
          {/* Current Configuration Display */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="w-5 h-5" />
                Current Configuration
              </CardTitle>
              <CardDescription>Read-only view of your current email settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">SMTP Host</Label>
                  <div className="p-2 bg-muted rounded-md font-mono text-sm">
                    {settings.smtp_host || 'Not configured'}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">SMTP Port</Label>
                  <div className="p-2 bg-muted rounded-md font-mono text-sm">
                    {settings.smtp_port || '587'}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">SMTP Username</Label>
                  <div className="p-2 bg-muted rounded-md font-mono text-sm">
                    {settings.smtp_user || 'Not configured'}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">From Address</Label>
                  <div className="p-2 bg-muted rounded-md font-mono text-sm">
                    {settings.smtp_from || 'Not configured'}
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium text-muted-foreground">Application URL</Label>
                <div className="p-2 bg-muted rounded-md font-mono text-sm">
                  {settings.app_url || 'http://localhost:3000'}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Edit Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Edit className="w-5 h-5" />
                Update Configuration
              </CardTitle>
              <CardDescription>Modify your SMTP email server settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtp_host">SMTP Host</Label>
                  <Input
                    id="smtp_host"
                    value={settings.smtp_host}
                    onChange={(e) => setSettings({ ...settings, smtp_host: e.target.value })}
                    placeholder="smtp.gmail.com"
                    className="font-mono"
                  />
                  <p className="text-xs text-muted-foreground">
                    Common: smtp.gmail.com, smtp.office365.com, smtp.mail.yahoo.com
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp_port">SMTP Port</Label>
                  <Select
                    value={settings.smtp_port}
                    onValueChange={(value) => setSettings({ ...settings, smtp_port: value })}
                  >
                    <SelectTrigger className="font-mono">
                      <SelectValue placeholder="Select port" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="587">587 (TLS)</SelectItem>
                      <SelectItem value="465">465 (SSL)</SelectItem>
                      <SelectItem value="25">25 (None)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    587 for TLS, 465 for SSL, 25 for unencrypted
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtp_user">SMTP Username</Label>
                  <Input
                    id="smtp_user"
                    value={settings.smtp_user}
                    onChange={(e) => setSettings({ ...settings, smtp_user: e.target.value })}
                    placeholder="your-email@gmail.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp_pass">SMTP Password</Label>
                  <div className="relative">
                    <Input
                      id="smtp_pass"
                      type={showPassword ? 'text' : 'password'}
                      value={settings.smtp_pass}
                      onChange={(e) => setSettings({ ...settings, smtp_pass: e.target.value })}
                      placeholder="your-app-password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="smtp_from">From Address</Label>
                <Input
                  id="smtp_from"
                  value={settings.smtp_from}
                  onChange={(e) => setSettings({ ...settings, smtp_from: e.target.value })}
                  placeholder='"Garment Configurator" &lt;noreply@yourdomain.com&gt;'
                  className="font-mono"
                />
                <p className="text-xs text-muted-foreground">
                  Format: &quot;Your Name&quot; &lt;email@domain.com&gt;
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="app_url">Application URL</Label>
                <Input
                  id="app_url"
                  value={settings.app_url}
                  onChange={(e) => setSettings({ ...settings, app_url: e.target.value })}
                  placeholder="http://localhost:3000"
                  className="font-mono"
                />
                <p className="text-xs text-muted-foreground">
                  Base URL for links in emails (e.g., http://localhost:3000)
                </p>
              </div>
            </CardContent>
          </Card>

          {saveStatus && (
            <Alert className={saveStatus.success ? 'border-green-500' : 'border-red-500'}>
              {saveStatus.success ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <AlertCircle className="h-4 w-4 text-red-500" />
              )}
              <AlertDescription>{saveStatus.message}</AlertDescription>
            </Alert>
          )}

          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={isLoading}>
              <Save className="w-4 h-4 mr-2" />
              {isLoading ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="test" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Test Email Configuration</CardTitle>
              <CardDescription>
                Send a test email to verify your SMTP settings are working
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="test_email">Test Email Address</Label>
                <Input
                  id="test_email"
                  type="email"
                  placeholder="test@example.com"
                  // Add state for test email if needed
                />
              </div>

              <Button onClick={handleTestEmail} disabled={isTesting}>
                <TestTube className="w-4 h-4 mr-2" />
                {isTesting ? 'Sending...' : 'Send Test Email'}
              </Button>

              {testResult && (
                <Alert className={testResult.success ? 'border-green-500' : 'border-red-500'}>
                  {testResult.success ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-500" />
                  )}
                  <AlertDescription>{testResult.message}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="presets" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Gmail Configuration</CardTitle>
              <CardDescription>Quick configuration for Gmail SMTP service</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <Card
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => loadPreset('gmail')}
                >
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg">Gmail</CardTitle>
                    <CardDescription>Google's Gmail service</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">Requires 2FA and App Password</p>
                  </CardContent>
                </Card>
              </div>

              <Separator />

              <div className="space-y-2">
                <h4 className="font-medium">Setup Instructions</h4>
                <div className="text-sm text-muted-foreground space-y-2">
                  <p>
                    <strong>Gmail:</strong> Enable 2FA → Generate App Password → Use as SMTP
                    password
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
